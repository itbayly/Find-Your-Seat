import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks'
import { signOut } from '@/services/auth'
import { Button } from '@/components/shared'
import { LayoutDashboard, LogOut, ChevronLeft } from 'lucide-react'

interface AdminLayoutProps {
  children: React.ReactNode
  title?: string
  showBack?: boolean
  backTo?: string
  actions?: React.ReactNode
}

export function AdminLayout({
  children,
  title,
  showBack = false,
  backTo,
  actions,
}: AdminLayoutProps) {
  const { user } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  const handleBack = () => {
    if (backTo) {
      navigate(backTo)
    } else {
      navigate(-1)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Left side */}
            <div className="flex items-center gap-4">
              {showBack && (
                <button
                  onClick={handleBack}
                  className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}
              <Link to="/dashboard" className="flex items-center gap-2">
                <LayoutDashboard className="w-6 h-6 text-primary-600" />
                <span className="text-lg font-semibold text-gray-900">
                  Find Your Seat
                </span>
              </Link>
              {title && (
                <>
                  <span className="text-gray-300">/</span>
                  <span className="text-gray-600 font-medium">{title}</span>
                </>
              )}
            </div>

            {/* Right side */}
            <div className="flex items-center gap-4">
              {actions}
              <span className="text-sm text-gray-600">
                {user?.displayName || user?.email}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                icon={<LogOut className="w-4 h-4" />}
              >
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  )
}
