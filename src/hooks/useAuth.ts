import { useEffect } from 'react'
import { useAuthStore } from '@/stores'

export function useAuth() {
  const { user, loading, initialized } = useAuthStore()

  return {
    user,
    loading,
    initialized,
    isAuthenticated: !!user,
  }
}

export function useRequireAuth() {
  const { user, initialized, loading } = useAuth()

  useEffect(() => {
    if (initialized && !loading && !user) {
      window.location.href = '/login'
    }
  }, [user, initialized, loading])

  return { user, loading: !initialized || loading }
}
