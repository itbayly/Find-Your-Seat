import { useEffect, useCallback } from 'react'
import { useEventStore } from '@/stores'
import {
  getEvent,
  getTables,
  getGuests,
  getLandmarks,
} from '@/services'
import { Guest } from '@/types'

export function useEvent(eventId: string | undefined) {
  const {
    event,
    tables,
    guests,
    landmarks,
    loading,
    error,
    setEvent,
    setTables,
    setGuests,
    setLandmarks,
    setLoading,
    setError,
    reset,
  } = useEventStore()

  const loadEvent = useCallback(async () => {
    if (!eventId) return

    setLoading(true)
    setError(null)

    try {
      const [eventData, tablesData, guestsData, landmarksData] =
        await Promise.all([
          getEvent(eventId),
          getTables(eventId),
          getGuests(eventId),
          getLandmarks(eventId),
        ])

      if (!eventData) {
        setError('Event not found')
        return
      }

      setEvent(eventData)
      setTables(tablesData)
      setGuests(guestsData)
      setLandmarks(landmarksData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load event')
    } finally {
      setLoading(false)
    }
  }, [eventId, setEvent, setTables, setGuests, setLandmarks, setLoading, setError])

  useEffect(() => {
    loadEvent()
    return () => reset()
  }, [loadEvent, reset])

  return {
    event,
    tables,
    guests,
    landmarks,
    loading,
    error,
    refresh: loadEvent,
  }
}

export function useEventData() {
  const { event, tables, guests, landmarks } = useEventStore()

  const assignedGuests = guests.filter((g) => g.tableId)
  const unassignedGuests = guests.filter((g) => !g.tableId)

  const getTableGuests = (tableId: string): Guest[] => {
    return guests.filter((g) => g.tableId === tableId)
  }

  const getAvailableSeats = (tableId: string): number => {
    const table = tables.find((t) => t.id === tableId)
    if (!table) return 0
    const assigned = getTableGuests(tableId).length
    return table.seatCount - assigned
  }

  const getTotalSeats = (): number => {
    return tables.reduce((sum, t) => sum + t.seatCount, 0)
  }

  return {
    event,
    tables,
    guests,
    landmarks,
    assignedGuests,
    unassignedGuests,
    getTableGuests,
    getAvailableSeats,
    getTotalSeats,
  }
}
