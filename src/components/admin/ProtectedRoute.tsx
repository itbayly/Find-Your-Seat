import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks'
import { FullPageSpinner } from '@/components/shared'

interface ProtectedRouteProps {
  children: React.ReactNode
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, loading, initialized } = useAuth()
  const location = useLocation()

  if (!initialized || loading) {
    return <FullPageSpinner />
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <>{children}</>
}
