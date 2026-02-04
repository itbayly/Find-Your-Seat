import { useState, useMemo } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useRef } from 'react'
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch'
import { useEvent, useEventData, useAutoSave } from '@/hooks'
import { useEventStore } from '@/stores'
import { assignGuestToSeat, unassignGuest as unassignGuestService } from '@/services/guests'
import { AdminLayout, MobileBlocker } from '@/components/admin'
import { Table } from '@/components/canvas'
import { Button, Spinner } from '@/components/shared'
import { Guest } from '@/types'
import { autoAssignGuests } from '@/utils'
import {
  Search,
  Wand2,
  UserMinus,
  MapPin,
  ZoomIn,
  ZoomOut,
  Maximize,
} from 'lucide-react'

export default function Assignment() {
  const { eventId } = useParams<{ eventId: string }>()
  const navigate = useNavigate()
  const { event, loading, error } = useEvent(eventId)
  const { tables, guests, getTableGuests, getAvailableSeats } = useEventData()
  const { assignGuestToSeat: assignGuest, unassignGuest: unassignGuestStore } = useEventStore()
  useAutoSave(eventId)

  const [searchQuery, setSearchQuery] = useState('')
  const [filterMode, setFilterMode] = useState<'all' | 'assigned' | 'unassigned'>('all')
  const [showGroups, setShowGroups] = useState(true)
  const [selectedGuest, setSelectedGuest] = useState<Guest | null>(null)
  const [autoAssigning, setAutoAssigning] = useState(false)

  const listRef = useRef<HTMLDivElement>(null)

  // Filter and sort guests
  const filteredGuests = useMemo(() => {
    let result = [...guests]

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(
        (g) =>
          g.fullName.toLowerCase().includes(query) ||
          g.groupName?.toLowerCase().includes(query)
      )
    }

    // Assignment filter
    if (filterMode === 'assigned') {
      result = result.filter((g) => g.tableId)
    } else if (filterMode === 'unassigned') {
      result = result.filter((g) => !g.tableId)
    }

    // Sort by group, then by name
    if (showGroups) {
      result.sort((a, b) => {
        const groupA = a.groupName || 'ZZZ'
        const groupB = b.groupName || 'ZZZ'
        if (groupA !== groupB) return groupA.localeCompare(groupB)
        return a.fullName.localeCompare(b.fullName)
      })
    } else {
      result.sort((a, b) => a.fullName.localeCompare(b.fullName))
    }

    return result
  }, [guests, searchQuery, filterMode, showGroups])

  // Virtual list
  const virtualizer = useVirtualizer({
    count: filteredGuests.length,
    getScrollElement: () => listRef.current,
    estimateSize: () => 56,
    overscan: 5,
  })

  const assignedCount = guests.filter((g) => g.tableId).length

  const handleAssignToSeat = async (tableId: string, seatNumber?: number) => {
    if (!selectedGuest || !eventId) return

    await assignGuestToSeat(eventId, selectedGuest.id, tableId, seatNumber)
    assignGuest(selectedGuest.id, tableId, seatNumber)
    setSelectedGuest(null)
  }

  const handleUnassign = async (guest: Guest) => {
    if (!eventId) return
    await unassignGuestService(eventId, guest.id)
    unassignGuestStore(guest.id)
  }

  const handleAutoAssign = async () => {
    if (!eventId || !event) return

    setAutoAssigning(true)
    try {
      const assignedMap = new Map<string, string>()
      guests.forEach((g) => {
        if (g.tableId) assignedMap.set(g.id, g.tableId)
      })

      const { assignments } = autoAssignGuests(
        guests,
        tables,
        assignedMap,
        event.seatAssignmentMode
      )

      for (const [guestId, { tableId, seatNumber }] of assignments) {
        await assignGuestToSeat(eventId, guestId, tableId, seatNumber)
        assignGuest(guestId, tableId, seatNumber)
      }
    } finally {
      setAutoAssigning(false)
    }
  }

  const getGuestTable = (guest: Guest) => {
    if (!guest.tableId) return null
    return tables.find((t) => t.id === guest.tableId)
  }

  if (loading) {
    return (
      <MobileBlocker>
        <AdminLayout>
          <div className="flex items-center justify-center h-96">
            <Spinner size="lg" />
          </div>
        </AdminLayout>
      </MobileBlocker>
    )
  }

  if (error || !event) {
    return (
      <MobileBlocker>
        <AdminLayout>
          <div className="text-center py-12">
            <p className="text-red-600">{error || 'Event not found'}</p>
            <Button className="mt-4" onClick={() => navigate('/dashboard')}>
              Back to Dashboard
            </Button>
          </div>
        </AdminLayout>
      </MobileBlocker>
    )
  }

  return (
    <MobileBlocker>
      <AdminLayout
        title={`${event.name} - Assign Guests`}
        showBack
        backTo={`/event/${eventId}/design`}
        actions={
          <Link to={`/event/${eventId}/share`}>
            <Button>Share Event</Button>
          </Link>
        }
      >
        <div className="flex gap-4 h-[calc(100vh-12rem)]">
          {/* Guest Sidebar */}
          <div className="w-80 bg-white rounded-xl border border-gray-200 flex flex-col">
            {/* Header */}
            <div className="p-4 border-b space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">Guests</h3>
                <div className="text-sm text-gray-600">
                  {assignedCount}/{guests.length} assigned
                </div>
              </div>

              {/* Progress */}
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary-600 transition-all"
                  style={{ width: `${(assignedCount / guests.length) * 100}%` }}
                />
              </div>

              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search guests..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              {/* Filters */}
              <div className="flex items-center gap-2">
                <select
                  value={filterMode}
                  onChange={(e) => setFilterMode(e.target.value as typeof filterMode)}
                  className="text-sm border border-gray-300 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="all">All</option>
                  <option value="unassigned">Unassigned</option>
                  <option value="assigned">Assigned</option>
                </select>
                <label className="flex items-center gap-1 text-sm">
                  <input
                    type="checkbox"
                    checked={showGroups}
                    onChange={(e) => setShowGroups(e.target.checked)}
                    className="rounded text-primary-600"
                  />
                  Group
                </label>
              </div>

              {/* Auto-assign */}
              <Button
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={handleAutoAssign}
                loading={autoAssigning}
                icon={<Wand2 className="w-4 h-4" />}
              >
                Auto-Assign Remaining
              </Button>
            </div>

            {/* Guest List */}
            <div ref={listRef} className="flex-1 overflow-auto">
              <div
                style={{
                  height: `${virtualizer.getTotalSize()}px`,
                  width: '100%',
                  position: 'relative',
                }}
              >
                {virtualizer.getVirtualItems().map((virtualRow) => {
                  const guest = filteredGuests[virtualRow.index]
                  const prevGuest = filteredGuests[virtualRow.index - 1]
                  const showGroupHeader =
                    showGroups &&
                    guest.groupName &&
                    guest.groupName !== prevGuest?.groupName
                  const table = getGuestTable(guest)

                  return (
                    <div
                      key={guest.id}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: `${virtualRow.size}px`,
                        transform: `translateY(${virtualRow.start}px)`,
                      }}
                    >
                      {showGroupHeader && (
                        <div className="px-4 py-1 bg-gray-100 text-xs font-medium text-gray-600">
                          {guest.groupName}
                        </div>
                      )}
                      <div
                        className={`
                          flex items-center gap-3 px-4 py-2 cursor-pointer
                          ${selectedGuest?.id === guest.id ? 'bg-primary-50' : 'hover:bg-gray-50'}
                          ${guest.tableId ? 'border-l-4 border-green-500' : ''}
                        `}
                        onClick={() => setSelectedGuest(selectedGuest?.id === guest.id ? null : guest)}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-gray-900 truncate">
                            {guest.fullName}
                          </div>
                          {table && (
                            <div className="text-xs text-gray-500 flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              Table {table.name}
                              {guest.seatNumber && ` - Seat ${guest.seatNumber}`}
                            </div>
                          )}
                        </div>
                        {guest.tableId ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleUnassign(guest)
                            }}
                            className="p-1 text-gray-400 hover:text-red-600"
                          >
                            <UserMinus className="w-4 h-4" />
                          </button>
                        ) : (
                          <div className="w-2 h-2 bg-yellow-400 rounded-full" />
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Canvas */}
          <div className="flex-1 bg-white rounded-xl border border-gray-200 overflow-hidden">
            {selectedGuest && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 bg-primary-600 text-white px-4 py-2 rounded-lg shadow-lg">
                Click a table to assign{' '}
                <span className="font-semibold">{selectedGuest.fullName}</span>
              </div>
            )}

            <TransformWrapper
              initialScale={0.8}
              minScale={0.25}
              maxScale={3}
              wheel={{ step: 0.1 }}
            >
              {({ zoomIn, zoomOut, resetTransform }) => (
                <>
                  <div className="absolute top-4 right-4 z-10 flex gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => zoomIn()}
                      icon={<ZoomIn className="w-4 h-4" />}
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => zoomOut()}
                      icon={<ZoomOut className="w-4 h-4" />}
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => resetTransform()}
                      icon={<Maximize className="w-4 h-4" />}
                    />
                  </div>
                  <TransformComponent
                    wrapperStyle={{ width: '100%', height: '100%' }}
                    contentStyle={{ width: '2000px', height: '2000px' }}
                  >
                    <svg width="2000" height="2000" className="bg-gray-50">
                      {tables.map((table) => {
                        const tableGuests = getTableGuests(table.id)
                        const availableSeats = getAvailableSeats(table.id)
                        const canAssign = !!selectedGuest && availableSeats > 0

                        return (
                          <g
                            key={table.id}
                            onClick={() => {
                              if (canAssign) {
                                const nextSeat =
                                  event.seatAssignmentMode === 'exact'
                                    ? tableGuests.length + 1
                                    : undefined
                                handleAssignToSeat(table.id, nextSeat)
                              }
                            }}
                            className={canAssign ? 'cursor-pointer' : ''}
                          >
                            <Table
                              table={table}
                              guests={tableGuests}
                              showNames={true}
                              isSelected={canAssign}
                            />
                            {/* Available seats indicator */}
                            <text
                              x={table.position.x}
                              y={table.position.y + 80}
                              textAnchor="middle"
                              className="text-xs"
                              fill={availableSeats > 0 ? '#059669' : '#dc2626'}
                            >
                              {availableSeats} seats available
                            </text>
                          </g>
                        )
                      })}
                    </svg>
                  </TransformComponent>
                </>
              )}
            </TransformWrapper>
          </div>
        </div>
      </AdminLayout>
    </MobileBlocker>
  )
}
