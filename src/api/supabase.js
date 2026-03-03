import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://wiqlkblxwzugetycuwyb.supabase.co';
const supabaseAnonKey = 'sb_publishable_e47sLo9_xnd45j0O2ApW5g_WufRbXiL';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);