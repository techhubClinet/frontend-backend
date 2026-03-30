# Football2 Backend

Node.js backend for:
- Supabase integration (profiles + club_needs)
- Media uploads to Supabase Storage (avatars + videos)
- Admin access control via secure code (`275246` by default)

## 1) Setup

```bash
cd backend
cp .env.example .env
```

Fill `.env`:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- optional bucket/table names if different

If your Supabase project is new/incomplete, run:
- `backend/supabase/setup.sql` in Supabase SQL Editor

## 2) Install & Run

```bash
npm install
npm run dev
```

Health check:
- `GET http://localhost:4001/health`

Notes:
- In secure production mode, prefer `SUPABASE_SERVICE_ROLE_KEY`.
- For local testing only, anon key + open RLS policies from `setup.sql` will work.

## 3) Frontend Integration

The frontend HTML uses `window.FOOTBALL_API_BASE` if present.

For local file testing, set in console before actions:
```js
window.FOOTBALL_API_BASE = 'http://localhost:4001';
```

If served on the same origin as backend, no change is needed.
