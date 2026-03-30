const express = require('express');
const cors = require('cors');
const fs = require('fs');
const pathLib = require('path');
const { config } = require('./config');
const { supabase } = require('./supabase');

const app = express();

const isVerifyMode = process.argv.includes('--verify');

app.use(
  cors({
    origin: config.corsOrigin === '*' ? true : config.corsOrigin,
    credentials: true,
  })
);

app.use(express.json({ limit: '2mb' }));

const uploadRoot = pathLib.resolve(process.cwd(), 'uploads');
const avatarRoot = pathLib.join(uploadRoot, 'avatars');
const videoRoot = pathLib.join(uploadRoot, 'videos');
fs.mkdirSync(avatarRoot, { recursive: true });
fs.mkdirSync(videoRoot, { recursive: true });
app.use('/uploads', express.static(uploadRoot));

const localClubNeeds = new Map();
const localProfiles = new Map();

function nowIso() {
  return new Date().toISOString();
}

function normalizeTraits(input) {
  if (Array.isArray(input)) return input.map(String).map((v) => v.trim()).filter(Boolean);
  if (typeof input === 'string') return input.split(',').map((v) => v.trim()).filter(Boolean);
  return [];
}

function mapNeedForDb(payload) {
  const ageMin = Number(payload.ageMin ?? payload.age_min ?? 0) || 0;
  const ageMax = Number(payload.ageMax ?? payload.age_max ?? 0) || 0;
  return {
    id: payload.id || `cn_${Date.now()}`,
    club_name: payload.club || payload.club_name || 'Club',
    position: payload.position || payload.pos || 'A preciser',
    age_min: ageMin,
    age_max: ageMax,
    required_traits: normalizeTraits(payload.required_traits || payload.criteria).join(', '),
    style_of_play: payload.style_of_play || '',
    source: payload.source || 'manual',
    urgency: payload.urgency || 'normal',
    budget: payload.budget || '',
    league: payload.league || '',
    country: payload.country || '',
    desc: payload.desc || payload.raw_text || '',
    logo: payload.logo || '🏴',
    created_at: payload.created_at || nowIso(),
  };
}

function assertAdmin(req, res, next) {
  const code = req.headers['x-admin-code'];
  if (!code || String(code) !== String(config.adminUnlockCode)) {
    return res.status(403).json({ ok: false, error: 'Invalid admin code' });
  }
  return next();
}

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'football2-backend', time: nowIso() });
});

app.post('/api/football/admin/unlock', (req, res) => {
  const code = req.body?.code;
  if (String(code || '') !== String(config.adminUnlockCode)) {
    return res.status(403).json({ ok: false, error: 'Invalid admin code' });
  }
  return res.json({ ok: true });
});

app.get('/api/football/club-needs', async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from(config.tableClubNeeds)
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return res.json({ ok: true, needs: data || [] });
  } catch (_e) {
    return res.status(503).json({ ok: false, error: 'Database unavailable for club needs' });
  }
});

app.post('/api/football/admin/club-needs', assertAdmin, async (req, res) => {
  const row = mapNeedForDb(req.body || {});
  try {
    const { data, error } = await supabase.from(config.tableClubNeeds).upsert(row).select().single();
    if (error) throw error;
    return res.json({ ok: true, need: data });
  } catch (_e) {
    return res.status(503).json({ ok: false, error: 'Database unavailable for club need create' });
  }
});

app.patch('/api/football/admin/club-needs/:id', assertAdmin, async (req, res) => {
  const id = req.params.id;
  const row = mapNeedForDb({ ...req.body, id });
  try {
    const { data, error } = await supabase
      .from(config.tableClubNeeds)
      .update(row)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return res.json({ ok: true, need: data });
  } catch (_e) {
    return res.status(503).json({ ok: false, error: 'Database unavailable for club need update' });
  }
});

app.delete('/api/football/admin/club-needs/:id', assertAdmin, async (req, res) => {
  const id = req.params.id;
  try {
    const { error } = await supabase.from(config.tableClubNeeds).delete().eq('id', id);
    if (error) throw error;
    return res.json({ ok: true });
  } catch (_e) {
    return res.status(503).json({ ok: false, error: 'Database unavailable for club need delete' });
  }
});

app.post('/api/football/profiles/upsert', async (req, res) => {
  const profile = req.body || {};
  if (!profile.id) return res.status(400).json({ ok: false, error: 'Missing profile id' });
  try {
    const { data, error } = await supabase.from(config.tableProfiles).upsert(profile).select().single();
    if (!error) return res.json({ ok: true, profile: data });
    throw error;
  } catch (e) {
    const hint =
      config.env !== 'production' && e && (e.message || e.details || e.hint)
        ? { message: e.message, details: e.details, hint: e.hint, code: e.code }
        : undefined;
    return res.status(503).json({
      ok: false,
      error: 'Database unavailable for profile upsert',
      ...(hint && { supabase: hint }),
    });
  }
});

app.get('/api/football/profiles', async (req, res) => {
  const role = String(req.query?.role || '').trim();
  const limitRaw = Number(req.query?.limit || 100);
  const limit = Number.isFinite(limitRaw) ? Math.max(1, Math.min(500, Math.floor(limitRaw))) : 100;
  try {
    let query = supabase
      .from(config.tableProfiles)
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (role) query = query.eq('role', role);
    const { data, error } = await query;
    if (error) throw error;
    return res.json({ ok: true, profiles: data || [] });
  } catch (_e) {
    return res.status(503).json({ ok: false, error: 'Database unavailable for profiles list' });
  }
});

/** Public lead form: "Proposition de mandat" (intermédiaire login flow). */
app.post('/api/football/mandate-proposals', async (req, res) => {
  const b = req.body || {};
  const agent_name = String(b.agent_name || b.agentName || '').trim();
  const email = String(b.email || '').trim();
  const player_concerned = String(b.player_concerned || b.playerConcerned || b.joueur || '').trim();
  const mandate_type = String(b.mandate_type || b.mandateType || b.type || '').trim();
  const message = b.message != null ? String(b.message).trim() : '';
  const photo_url = b.photo_url != null && String(b.photo_url).trim() ? String(b.photo_url).trim() : null;
  if (!agent_name || !email || !player_concerned || !mandate_type) {
    return res.status(400).json({ ok: false, error: 'Missing required fields' });
  }
  const row = {
    id: b.id && String(b.id).trim() ? String(b.id).trim() : `mp_${Date.now()}`,
    agent_name,
    email,
    player_concerned,
    mandate_type,
    message: message || null,
    photo_url,
    created_at: b.created_at || nowIso(),
  };
  try {
    const { data, error } = await supabase.from(config.tableMandateProposals).insert(row).select().single();
    if (error) throw error;
    return res.json({ ok: true, proposal: data });
  } catch (_e) {
    return res.status(503).json({ ok: false, error: 'Database unavailable for mandate proposal' });
  }
});

app.post(
  '/api/football/media/avatar',
  express.raw({ type: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/*'], limit: '10mb' }),
  async (req, res) => {
    try {
      if (!req.body || !req.body.length) {
        return res.status(400).json({ ok: false, error: 'Missing avatar file body' });
      }
      const roleId = String(req.headers['x-role-id'] || 'user');
      const userId = String(req.headers['x-user-id'] || 'anon');
      const safeRole = roleId.replace(/[^a-zA-Z0-9_-]/g, '');
      const safeUser = userId.replace(/[^a-zA-Z0-9_-]/g, '');
      const objectPath = `${safeRole}/${safeUser}_${Date.now()}.jpg`;
      try {
        const { error } = await supabase.storage
          .from(config.bucketAvatars)
          .upload(objectPath, req.body, { contentType: 'image/jpeg', upsert: true });
        if (!error) {
          const { data } = supabase.storage.from(config.bucketAvatars).getPublicUrl(objectPath);
          return res.json({ ok: true, path: objectPath, url: data.publicUrl });
        }
      } catch (_e) {
        // fallback below
      }
      const localName = `${safeRole}_${safeUser}_${Date.now()}.jpg`;
      const localPath = pathModuleJoin('avatars', localName);
      fs.writeFileSync(pathLib.join(uploadRoot, localPath), Buffer.from(req.body));
      return res.json({ ok: true, path: localPath, url: buildLocalUrl(req, localPath), mode: 'local-fallback' });
    } catch (e) {
      return res.status(500).json({ ok: false, error: e.message });
    }
  }
);

app.post(
  '/api/football/media/video',
  express.raw({ type: ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/*'], limit: '120mb' }),
  async (req, res) => {
    try {
      if (!req.body || !req.body.length) {
        return res.status(400).json({ ok: false, error: 'Missing video file body' });
      }
      const userId = String(req.headers['x-user-id'] || 'anon').replace(/[^a-zA-Z0-9_-]/g, '');
      const slotRaw = String(req.headers['x-video-slot'] || '').trim();
      const slotNum = /^[012]$/.test(slotRaw) ? slotRaw : '';
      const slotPart = slotNum ? `_v${slotNum}` : '';
      const fileName = String(req.headers['x-file-name'] || 'video.mp4');
      const ext = (fileName.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4';
      const objectPath = `joueurs/${userId}${slotPart}_${Date.now()}.${ext}`;
      const contentType = String(req.headers['content-type'] || 'video/mp4');
      try {
        const { error } = await supabase.storage
          .from(config.bucketVideos)
          .upload(objectPath, req.body, { contentType, upsert: true });
        if (!error) {
          const { data } = supabase.storage.from(config.bucketVideos).getPublicUrl(objectPath);
          return res.json({ ok: true, path: objectPath, url: data.publicUrl });
        }
      } catch (_e) {
        // fallback below
      }
      const localName = `${userId}_${Date.now()}.${ext}`;
      const localPath = pathModuleJoin('videos', localName);
      fs.writeFileSync(pathLib.join(uploadRoot, localPath), Buffer.from(req.body));
      return res.json({ ok: true, path: localPath, url: buildLocalUrl(req, localPath), mode: 'local-fallback' });
    } catch (e) {
      return res.status(500).json({ ok: false, error: e.message });
    }
  }
);

function pathModuleJoin(folder, file) {
  return `${folder}/${file}`;
}

function buildLocalUrl(req, relativePath) {
  const host = req.get('host') || `localhost:${config.port}`;
  const proto = req.protocol || 'http';
  return `${proto}://${host}/uploads/${relativePath}`;
}

app.use((err, _req, res, _next) => {
  return res.status(500).json({ ok: false, error: err?.message || 'Internal error' });
});

if (isVerifyMode) {
  console.log('[verify] Config loaded successfully');
  console.log('[verify] SUPABASE_URL:', config.supabaseUrl);
  process.exit(0);
}

// Export the Express app for Vercel serverless entry.
module.exports = app;
module.exports.app = app;

// Local dev: only start a listener when this file is executed directly.
if (require.main === module) {
  app.listen(config.port, () => {
    console.log(`[backend] Football2 API running on http://localhost:${config.port}`);
  });
}
