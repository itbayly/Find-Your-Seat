import { useState, useEffect, useRef } from 'react'
import { useParams, useLocation, useNavigate } from 'react-router-dom'
import {
  TransformWrapper,
  TransformComponent,
  ReactZoomPanPinchRef,
} from 'react-zoom-pan-pinch'
import { getEvent } from '@/services/events'
import { getGuests } from '@/services/guests'
import { getTables } from '@/services/tables'
import { getLandmarks } from '@/services/landmarks'
import { GuestLayout } from '@/components/guest'
import { Table, Landmark } from '@/components/canvas'
import { Button, Spinner } from '@/components/shared'
import { Event, Guest, Table as TableType, Landmark as LandmarkType } from '@/types'
import { searchGuests } from '@/utils'
import { Search, Home, MapPin } from 'lucide-react'

export default function GuestMap() {
  const { eventId } = useParams<{ eventId: string }>()
  const location = useLocation()
  const navigate = useNavigate()

  const initialGuestId = (location.state as { guestId?: string })?.guestId

  const [event, setEvent] = useState<Event | null>(null)
  const [guests, setGuests] = useState<Guest[]>([])
  const [tables, setTables] = useState<TableType[]>([])
  const [landmarks, setLandmarks] = useState<LandmarkType[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [highlightedGuestId, setHighlightedGuestId] = useState<string | null>(
    initialGuestId || null
  )
  const [searchQuery, setSearchQuery] = useState('')
  const [showSearch, setShowSearch] = useState(false)
  const [searchResults, setSearchResults] = useState<Guest[]>([])

  const transformRef = useRef<ReactZoomPanPinchRef>(null)
  const hasZoomed = useRef(false)

  useEffect(() => {
    loadData()
  }, [eventId])

  // Zoom to highlighted guest's seat
  useEffect(() => {
    if (
      highlightedGuestId &&
      !hasZoomed.current &&
      tables.length > 0 &&
      transformRef.current
    ) {
      const guest = guests.find((g) => g.id === highlightedGuestId)
      if (guest?.tableId) {
        const table = tables.find((t) => t.id === guest.tableId)
        if (table) {
          // Delay to ensure component is mounted
          setTimeout(() => {
            if (transformRef.current) {
              const viewportWidth = window.innerWidth
              const viewportHeight = window.innerHeight
              const zoomLevel = 2.5

              const targetX =
                -table.position.x * zoomLevel + viewportWidth / 2
              const targetY =
                -table.position.y * zoomLevel + viewportHeight / 2 - 100

              transformRef.current.setTransform(
                targetX,
                targetY,
                zoomLevel,
                1500,
                'easeInOutCubic'
              )
              hasZoomed.current = true
            }
          }, 500)
        }
      }
    }
  }, [highlightedGuestId, tables, guests])

  const loadData = async () => {
    if (!eventId) return

    setLoading(true)
    try {
      const [eventData, guestsData, tablesData, landmarksData] =
        await Promise.all([
          getEvent(eventId),
          getGuests(eventId),
          getTables(eventId),
          getLandmarks(eventId),
        ])

      if (!eventData) {
        setError('Event not found')
        return
      }

      setEvent(eventData)
      setGuests(guestsData)
      setTables(tablesData)
      setLandmarks(landmarksData)
    } catch (err) {
      setError('Failed to load event')
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchQuery.trim()) return

    const results = searchGuests(guests, searchQuery)
    setSearchResults(results.map((r) => r.guest))
  }

  const handleSelectGuest = (guest: Guest) => {
    if (!guest.tableId) return

    setHighlightedGuestId(guest.id)
    setShowSearch(false)
    setSearchQuery('')
    setSearchResults([])
    hasZoomed.current = false

    // Trigger zoom
    const table = tables.find((t) => t.id === guest.tableId)
    if (table && transformRef.current) {
      const viewportWidth = window.innerWidth
      const viewportHeight = window.innerHeight
      const zoomLevel = 2.5

      const targetX = -table.position.x * zoomLevel + viewportWidth / 2
      const targetY = -table.position.y * zoomLevel + viewportHeight / 2 - 100

      transformRef.current.setTransform(
        targetX,
        targetY,
        zoomLevel,
        1500,
        'easeInOutCubic'
      )
    }
  }

  const handleResetView = () => {
    if (transformRef.current) {
      transformRef.current.resetTransform(500)
    }
  }

  const getTableGuests = (tableId: string): Guest[] => {
    return guests.filter((g) => g.tableId === tableId)
  }

  const highlightedGuest = guests.find((g) => g.id === highlightedGuestId)
  const highlightedTable = highlightedGuest?.tableId
    ? tables.find((t) => t.id === highlightedGuest.tableId)
    : null

  if (loading) {
    return (
      <GuestLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Spinner size="lg" />
        </div>
      </GuestLayout>
    )
  }

  if (error || !event) {
    return (
      <GuestLayout>
        <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center">
          <p className="text-red-600 mb-4">{error || 'Event not found'}</p>
        </div>
      </GuestLayout>
    )
  }

  return (
    <GuestLayout eventName={event.name}>
      <div className="relative h-[calc(100vh-64px)]">
        {/* Info Bar */}
        {highlightedGuest && highlightedTable && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 bg-white/95 backdrop-blur-sm px-6 py-3 rounded-full shadow-lg border border-gray-200">
            <div className="flex items-center gap-3">
              <MapPin className="w-5 h-5 text-primary-600" />
              <div>
                <span className="font-medium">{highlightedGuest.fullName}</span>
                <span className="text-gray-600">
                  {' '}
                  - Table {highlightedTable.name}
                  {highlightedGuest.seatNumber &&
                    `, Seat ${highlightedGuest.seatNumber}`}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="absolute bottom-4 right-4 z-20 flex flex-col gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowSearch(!showSearch)}
            icon={<Search className="w-4 h-4" />}
            className="shadow-lg"
          >
            Search
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleResetView}
            icon={<Home className="w-4 h-4" />}
            className="shadow-lg"
          >
            Reset View
          </Button>
        </div>

        {/* Search Panel */}
        {showSearch && (
          <div className="absolute top-4 left-4 z-20 w-72 bg-white rounded-xl shadow-lg border border-gray-200 p-4">
            <form onSubmit={handleSearch} className="mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search for a guest..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                  autoFocus
                />
              </div>
            </form>

            {searchResults.length > 0 && (
              <div className="max-h-48 overflow-y-auto">
                {searchResults.map((guest) => {
                  const table = tables.find((t) => t.id === guest.tableId)
                  return (
                    <button
                      key={guest.id}
                      onClick={() => handleSelectGuest(guest)}
                      disabled={!table}
                      className={`
                        w-full p-2 text-left rounded-lg mb-1 text-sm
                        ${
                          table
                            ? 'hover:bg-primary-50 cursor-pointer'
                            : 'text-gray-400 cursor-not-allowed'
                        }
                      `}
                    >
                      <div className="font-medium">{guest.fullName}</div>
                      {table && (
                        <div className="text-xs text-gray-500">
                          Table {table.name}
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* Map */}
        <TransformWrapper
          ref={transformRef}
          initialScale={0.5}
          minScale={0.25}
          maxScale={4}
          wheel={{ step: 0.1 }}
          pinch={{ step: 5 }}
        >
          <TransformComponent
            wrapperStyle={{
              width: '100%',
              height: '100%',
            }}
            contentStyle={{
              width: '2000px',
              height: '2000px',
            }}
          >
            <svg
              width="2000"
              height="2000"
              style={{ backgroundColor: event.settings.backgroundColor }}
            >
              {/* Landmarks */}
              {landmarks.map((landmark) => (
                <Landmark key={landmark.id} landmark={landmark} />
              ))}

              {/* Tables */}
              {tables.map((table) => (
                <Table
                  key={table.id}
                  table={table}
                  guests={getTableGuests(table.id)}
                  highlightedGuestId={highlightedGuestId || undefined}
                  showNames={true}
                />
              ))}
            </svg>
          </TransformComponent>
        </TransformWrapper>

        {/* Back to search */}
        <div className="absolute bottom-4 left-4 z-20">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate(`/e/${eventId}`)}
            className="shadow-lg"
          >
            ← Back to Search
          </Button>
        </div>
      </div>
    </GuestLayout>
  )
}
