const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

function required(name) {
  const value = process.env[name];
  if (!value || !String(value).trim()) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

function oneOf(names) {
  for (const name of names) {
    const value = process.env[name];
    if (value && String(value).trim()) return value;
  }
  throw new Error(`Missing required env var. Provide one of: ${names.join(', ')}`);
}

const config = {
  port: Number(process.env.PORT || 4001),
  env: process.env.NODE_ENV || 'development',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  adminUnlockCode: process.env.ADMIN_UNLOCK_CODE || '275246',
  supabaseUrl: required('SUPABASE_URL'),
  supabaseServiceRoleKey: oneOf(['SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_ANON_KEY']),
  bucketAvatars: process.env.SB_BUCKET_AVATARS || 'avatars',
  bucketVideos: process.env.SB_BUCKET_VIDEOS || 'videos',
  tableProfiles: process.env.SB_TABLE_PROFILES || 'profiles',
  tableClubNeeds: process.env.SB_TABLE_CLUB_NEEDS || 'club_needs',
  tableMandateProposals: process.env.SB_TABLE_MANDATE_PROPOSALS || 'mandate_proposals',
};

module.exports = { config };
