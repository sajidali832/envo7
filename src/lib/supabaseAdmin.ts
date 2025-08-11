import 'server-only'
import { createClient } from '@supabase/supabase-js'

// Use non-public environment variables for server-side code for security.
const supabaseUrl = process.env.SUPABASE_URL!
// This key has admin privileges and should ONLY be used on the server.
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!supabaseUrl || !supabaseServiceRoleKey) {
  throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for the admin client.')
}

// Note: this client bypasses Row Level Security.
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey)
