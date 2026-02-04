import { MapPin } from 'lucide-react'

interface GuestLayoutProps {
  children: React.ReactNode
  eventName?: string
}

export function GuestLayout({ children, eventName }: GuestLayoutProps) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-primary-50 to-white">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200">
        <div className="max-w-lg mx-auto px-4 py-4">
          <div className="flex items-center justify-center gap-2">
            <MapPin className="w-5 h-5 text-primary-600" />
            <span className="font-semibold text-gray-900">
              {eventName || 'Find Your Seat'}
            </span>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main>{children}</main>
    </div>
  )
}
