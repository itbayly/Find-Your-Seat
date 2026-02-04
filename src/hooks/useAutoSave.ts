import { useEffect, useRef, useCallback } from 'react'
import { useEventStore } from '@/stores'
import * as tablesService from '@/services/tables'
import * as guestsService from '@/services/guests'
import * as landmarksService from '@/services/landmarks'

const DEBOUNCE_MS = 500

export function useAutoSave(eventId: string | undefined) {
  const { event, tables, guests, landmarks } = useEventStore()
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)
  const previousRef = useRef<{
    tables: typeof tables
    guests: typeof guests
    landmarks: typeof landmarks
  } | null>(null)

  const save = useCallback(async () => {
    if (!eventId || !event) return

    const previous = previousRef.current
    if (!previous) {
      previousRef.current = { tables, guests, landmarks }
      return
    }

    try {
      // Compare and save tables
      for (const table of tables) {
        const prevTable = previous.tables.find((t) => t.id === table.id)
        if (!prevTable) {
          await tablesService.createTable(eventId, table)
        } else if (JSON.stringify(table) !== JSON.stringify(prevTable)) {
          await tablesService.updateTable(eventId, table.id, table)
        }
      }
      for (const prevTable of previous.tables) {
        if (!tables.find((t) => t.id === prevTable.id)) {
          await tablesService.deleteTable(eventId, prevTable.id)
        }
      }

      // Compare and save guests
      for (const guest of guests) {
        const prevGuest = previous.guests.find((g) => g.id === guest.id)
        if (!prevGuest) {
          await guestsService.createGuest(eventId, guest)
        } else if (JSON.stringify(guest) !== JSON.stringify(prevGuest)) {
          await guestsService.updateGuest(eventId, guest.id, guest)
        }
      }
      for (const prevGuest of previous.guests) {
        if (!guests.find((g) => g.id === prevGuest.id)) {
          await guestsService.deleteGuest(eventId, prevGuest.id)
        }
      }

      // Compare and save landmarks
      for (const landmark of landmarks) {
        const prevLandmark = previous.landmarks.find((l) => l.id === landmark.id)
        if (!prevLandmark) {
          await landmarksService.createLandmark(eventId, landmark)
        } else if (JSON.stringify(landmark) !== JSON.stringify(prevLandmark)) {
          await landmarksService.updateLandmark(eventId, landmark.id, landmark)
        }
      }
      for (const prevLandmark of previous.landmarks) {
        if (!landmarks.find((l) => l.id === prevLandmark.id)) {
          await landmarksService.deleteLandmark(eventId, prevLandmark.id)
        }
      }

      previousRef.current = { tables, guests, landmarks }
    } catch (error) {
      console.error('Auto-save failed:', error)
    }
  }, [eventId, event, tables, guests, landmarks])

  useEffect(() => {
    if (!eventId) return

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    timeoutRef.current = setTimeout(save, DEBOUNCE_MS)

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [eventId, tables, guests, landmarks, save])

  return { save }
}
