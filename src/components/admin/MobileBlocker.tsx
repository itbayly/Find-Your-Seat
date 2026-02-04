import { useEffect, useState } from 'react'
import { Monitor, Smartphone } from 'lucide-react'

interface MobileBlockerProps {
  children: React.ReactNode
}

export function MobileBlocker({ children }: MobileBlockerProps) {
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.matchMedia('(max-width: 1023px)').matches)
    }

    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  if (isMobile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="max-w-md text-center">
          <div className="flex justify-center gap-4 mb-6">
            <Smartphone className="w-12 h-12 text-gray-400" />
            <Monitor className="w-12 h-12 text-primary-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            Desktop Required
          </h1>
          <p className="text-gray-600 mb-6">
            The admin dashboard and seating chart designer are optimized for
            desktop use. Please access this page from a computer with a larger
            screen.
          </p>
          <p className="text-sm text-gray-500">
            Guests can still view their seating assignments on mobile devices.
          </p>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
