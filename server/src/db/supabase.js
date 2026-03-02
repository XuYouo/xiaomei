import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: 'server/.env' });

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.warn('[warn] SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing. API calls will fail until configured.');
}

export const supabase = createClient(
  supabaseUrl || 'http://127.0.0.1:54321',
  serviceRoleKey || 'supabase-service-role-key',
  {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
},
);

export const storageBucket = process.env.SUPABASE_STORAGE_BUCKET || 'conversation-screenshots';
