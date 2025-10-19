import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import type { User } from '@supabase/supabase-js'

/**
 * Gets the current authenticated user session
 * Returns the user if authenticated, null otherwise
 */
export async function getSession(): Promise<User | null> {
  const supabase = await createClient()

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    return null
  }

  return user
}

/**
 * Requires authentication and redirects to login if not authenticated
 * Returns the authenticated user or redirects
 */
export async function requireAuth(): Promise<User> {
  const user = await getSession()

  if (!user) {
    redirect('/login')
  }

  return user
}

/**
 * Gets the current user ID if authenticated
 */
export async function getUserId(): Promise<string | null> {
  const user = await getSession()
  return user?.id ?? null
}
