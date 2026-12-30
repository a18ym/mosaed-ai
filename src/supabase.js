import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://qrxawzrtxqojscxizpwb.supabase.co/rest/v1/';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_SAj8zoZImIXYNN5idKtcsw_GYx-1NDr';

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);
