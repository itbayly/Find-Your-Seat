import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getEvent } from '@/services/events'
import { getGuests } from '@/services/guests'
import { getTables } from '@/services/tables'
import { GuestLayout } from '@/components/guest'
import { Button, Spinner } from '@/components/shared'
import { Event, Guest, Table, GuestSearchResult } from '@/types'
import { searchGuests, formatDateLong } from '@/utils'
import { Search, MapPin, Phone, Mail, PartyPopper } from 'lucide-react'

export default function GuestSearch() {
  const { eventId } = useParams<{ eventId: string }>()
  const navigate = useNavigate()

  const [event, setEvent] = useState<Event | null>(null)
  const [guests, setGuests] = useState<Guest[]>([])
  const [tables, setTables] = useState<Table[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [showWelcome, setShowWelcome] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<GuestSearchResult[]>([])
  const [hasSearched, setHasSearched] = useState(false)

  useEffect(() => {
    loadEvent()
  }, [eventId])

  const loadEvent = async () => {
    if (!eventId) return

    setLoading(true)
    try {
      const [eventData, guestsData, tablesData] = await Promise.all([
        getEvent(eventId),
        getGuests(eventId),
        getTables(eventId),
      ])

      if (!eventData) {
        setError('Event not found')
        return
      }

      setEvent(eventData)
      setGuests(guestsData)
      setTables(tablesData)
      setShowWelcome(eventData.settings.showWelcomePage)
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
    setSearchResults(results)
    setHasSearched(true)
  }

  const handleSelectGuest = (guest: Guest) => {
    if (guest.tableId) {
      navigate(`/e/${eventId}/map`, {
        state: { guestId: guest.id },
      })
    }
  }

  const getGuestTable = (guest: Guest): Table | undefined => {
    return tables.find((t) => t.id === guest.tableId)
  }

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

  // Welcome screen
  if (showWelcome && event.settings.showWelcomePage) {
    return (
      <GuestLayout eventName={event.name}>
        <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center">
          <PartyPopper className="w-16 h-16 text-primary-600 mb-6" />
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {event.name}
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            {formatDateLong(event.date.toDate())}
          </p>
          <Button size="lg" onClick={() => setShowWelcome(false)}>
            Find My Seat
          </Button>
        </div>
      </GuestLayout>
    )
  }

  return (
    <GuestLayout eventName={event.name}>
      <div className="max-w-lg mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Find Your Seat
          </h1>
          <p className="text-gray-600">Enter your name to find your table</p>
        </div>

        {/* Search Form */}
        <form onSubmit={handleSearch} className="mb-8">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Enter your name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg text-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                autoFocus
              />
            </div>
            <Button type="submit" size="lg">
              Search
            </Button>
          </div>
        </form>

        {/* Results */}
        {hasSearched && (
          <div className="space-y-4">
            {searchResults.length > 0 ? (
              <>
                {searchResults.length > 1 && (
                  <p className="text-sm text-gray-600">
                    Found {searchResults.length} matching names. Select yours:
                  </p>
                )}
                <div className="space-y-2">
                  {searchResults.map((result) => {
                    const table = getGuestTable(result.guest)
                    const hasAssignment = !!table

                    return (
                      <button
                        key={result.guest.id}
                        onClick={() => handleSelectGuest(result.guest)}
                        disabled={!hasAssignment}
                        className={`
                          w-full p-4 text-left rounded-lg border-2 transition-all
                          ${
                            hasAssignment
                              ? 'border-primary-200 bg-primary-50 hover:border-primary-400 cursor-pointer'
                              : 'border-gray-200 bg-gray-50 cursor-not-allowed'
                          }
                        `}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-semibold text-gray-900">
                              {result.guest.fullName}
                            </div>
                            {hasAssignment ? (
                              <div className="flex items-center gap-1 text-primary-600">
                                <MapPin className="w-4 h-4" />
                                <span>
                                  Table {table.name}
                                  {result.guest.seatNumber &&
                                    ` - Seat ${result.guest.seatNumber}`}
                                </span>
                              </div>
                            ) : (
                              <div className="text-gray-500">
                                Seat not yet assigned
                              </div>
                            )}
                          </div>
                          {hasAssignment && (
                            <div className="text-primary-600">View Map →</div>
                          )}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-600 mb-4">
                  We couldn't find your name. Please check the spelling or try a
                  different name.
                </p>
                <p className="text-sm text-gray-500 mb-4">
                  Tip: Try searching with just your last name
                </p>
              </div>
            )}
          </div>
        )}

        {/* Contact Info */}
        {hasSearched && searchResults.length === 0 && event.contactInfo && (
          <div className="mt-8 p-4 bg-gray-100 rounded-lg">
            <p className="font-medium text-gray-900 mb-2">
              Need help finding your seat?
            </p>
            <p className="text-gray-600 mb-3">
              Please contact {event.contactInfo.name}:
            </p>
            <div className="space-y-2">
              <a
                href={`tel:${event.contactInfo.phone}`}
                className="flex items-center gap-2 text-primary-600"
              >
                <Phone className="w-4 h-4" />
                {event.contactInfo.phone}
              </a>
              {event.contactInfo.email && (
                <a
                  href={`mailto:${event.contactInfo.email}`}
                  className="flex items-center gap-2 text-primary-600"
                >
                  <Mail className="w-4 h-4" />
                  {event.contactInfo.email}
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </GuestLayout>
  )
}
