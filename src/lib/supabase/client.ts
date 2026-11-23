import { createBrowserClient } from '@supabase/ssr'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { createDemoClient } from './demo'

export function createClient() {
  if (typeof document !== 'undefined' && document.cookie.includes('sps_demo_session=super_admin')) {
    return createDemoClient()
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || ''
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    ''

  // @supabase/ssr < 0.13 rejects the new `sb_publishable_...` key format.
  // Fall back to the standard supabase-js client which accepts both formats.
  if (key.startsWith('sb_publishable_')) {
    return createSupabaseClient(url, key)
  }

  return createBrowserClient(url, key)
}
