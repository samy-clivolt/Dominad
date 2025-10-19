'use client'

import { useEffect, useState } from 'react'
import { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'

interface AuthState {
  user: User | null
  loading: boolean
  error: Error | null
}

/**
 * Hook for client-side authentication state management
 * Provides access to current user and authentication status
 */
export function useAuth() {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null,
  })

  useEffect(() => {
    const supabase = createClient()

    // Check current session
    const checkSession = async () => {
      try {
        const { data: { user }, error } = await supabase.auth.getUser()

        if (error) {
          // Don't treat "no user" as an error
          if (error.message !== 'Auth session missing!') {
            console.error('Auth error:', error)
            setAuthState({ user: null, loading: false, error })
          } else {
            setAuthState({ user: null, loading: false, error: null })
          }
        } else {
          setAuthState({ user, loading: false, error: null })
        }
      } catch (error) {
        console.error('Failed to check session:', error)
        setAuthState({
          user: null,
          loading: false,
          error: error instanceof Error ? error : new Error('Unknown error')
        })
      }
    }

    checkSession()

    // Subscribe to auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthState({
        user: session?.user ?? null,
        loading: false,
        error: null,
      })
    })

    return () => subscription.unsubscribe()
  }, [])

  return {
    user: authState.user,
    isAuthenticated: !!authState.user,
    isLoading: authState.loading,
    error: authState.error,
  }
}

/**
 * Get the current user synchronously (may be stale)
 * For fresh data, use useAuth hook instead
 */
export async function getCurrentUser() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user
}