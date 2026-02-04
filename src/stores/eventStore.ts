import { create } from 'zustand'
import { temporal } from 'zundo'
import { Event, Table, Guest, Landmark } from '@/types'

interface EventState {
  event: Event | null
  tables: Table[]
  guests: Guest[]
  landmarks: Landmark[]
  loading: boolean
  error: string | null

  // Setters
  setEvent: (event: Event | null) => void
  setTables: (tables: Table[]) => void
  setGuests: (guests: Guest[]) => void
  setLandmarks: (landmarks: Landmark[]) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void

  // Table operations
  addTable: (table: Table) => void
  updateTable: (tableId: string, updates: Partial<Table>) => void
  removeTable: (tableId: string) => void

  // Guest operations
  addGuest: (guest: Guest) => void
  updateGuest: (guestId: string, updates: Partial<Guest>) => void
  removeGuest: (guestId: string) => void
  assignGuestToSeat: (
    guestId: string,
    tableId: string,
    seatNumber?: number
  ) => void
  unassignGuest: (guestId: string) => void

  // Landmark operations
  addLandmark: (landmark: Landmark) => void
  updateLandmark: (landmarkId: string, updates: Partial<Landmark>) => void
  removeLandmark: (landmarkId: string) => void

  // Reset
  reset: () => void
}

const initialState = {
  event: null,
  tables: [],
  guests: [],
  landmarks: [],
  loading: false,
  error: null,
}

export const useEventStore = create<EventState>()(
  temporal(
    (set) => ({
      ...initialState,

      // Setters
      setEvent: (event) => set({ event }),
      setTables: (tables) => set({ tables }),
      setGuests: (guests) => set({ guests }),
      setLandmarks: (landmarks) => set({ landmarks }),
      setLoading: (loading) => set({ loading }),
      setError: (error) => set({ error }),

      // Table operations
      addTable: (table) =>
        set((state) => ({ tables: [...state.tables, table] })),
      updateTable: (tableId, updates) =>
        set((state) => ({
          tables: state.tables.map((t) =>
            t.id === tableId ? { ...t, ...updates } : t
          ),
        })),
      removeTable: (tableId) =>
        set((state) => ({
          tables: state.tables.filter((t) => t.id !== tableId),
          guests: state.guests.map((g) =>
            g.tableId === tableId
              ? { ...g, tableId: undefined, seatNumber: undefined }
              : g
          ),
        })),

      // Guest operations
      addGuest: (guest) =>
        set((state) => ({ guests: [...state.guests, guest] })),
      updateGuest: (guestId, updates) =>
        set((state) => ({
          guests: state.guests.map((g) =>
            g.id === guestId ? { ...g, ...updates } : g
          ),
        })),
      removeGuest: (guestId) =>
        set((state) => ({
          guests: state.guests.filter((g) => g.id !== guestId),
        })),
      assignGuestToSeat: (guestId, tableId, seatNumber) =>
        set((state) => ({
          guests: state.guests.map((g) =>
            g.id === guestId ? { ...g, tableId, seatNumber } : g
          ),
        })),
      unassignGuest: (guestId) =>
        set((state) => ({
          guests: state.guests.map((g) =>
            g.id === guestId
              ? { ...g, tableId: undefined, seatNumber: undefined }
              : g
          ),
        })),

      // Landmark operations
      addLandmark: (landmark) =>
        set((state) => ({ landmarks: [...state.landmarks, landmark] })),
      updateLandmark: (landmarkId, updates) =>
        set((state) => ({
          landmarks: state.landmarks.map((l) =>
            l.id === landmarkId ? { ...l, ...updates } : l
          ),
        })),
      removeLandmark: (landmarkId) =>
        set((state) => ({
          landmarks: state.landmarks.filter((l) => l.id !== landmarkId),
        })),

      // Reset
      reset: () => set(initialState),
    }),
    {
      partialize: (state) => ({
        tables: state.tables,
        guests: state.guests,
        landmarks: state.landmarks,
      }),
      limit: 50,
    }
  )
)

// Undo/Redo helper
export const useEventHistory = () => {
  const { undo, redo, pastStates, futureStates } =
    useEventStore.temporal.getState()

  return {
    undo,
    redo,
    canUndo: pastStates.length > 0,
    canRedo: futureStates.length > 0,
  }
}
