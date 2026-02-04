import { Guest, Table } from '@/types'

interface AssignmentResult {
  assignments: Map<string, { tableId: string; seatNumber?: number }>
  unassigned: Guest[]
}

export function autoAssignGuests(
  guests: Guest[],
  tables: Table[],
  assignedGuests: Map<string, string>, // guestId -> tableId
  seatAssignmentMode: 'exact' | 'table-only'
): AssignmentResult {
  const assignments = new Map<string, { tableId: string; seatNumber?: number }>()
  const unassigned: Guest[] = []

  // Get unassigned guests
  const unassignedGuests = guests.filter((g) => !assignedGuests.has(g.id))

  // Group guests by group name
  const groups = new Map<string, Guest[]>()
  const ungrouped: Guest[] = []

  for (const guest of unassignedGuests) {
    if (guest.groupName) {
      const group = groups.get(guest.groupName) || []
      group.push(guest)
      groups.set(guest.groupName, group)
    } else {
      ungrouped.push(guest)
    }
  }

  // Sort groups by size (largest first)
  const sortedGroups = Array.from(groups.entries()).sort(
    (a, b) => b[1].length - a[1].length
  )

  // Track available seats per table
  const tableSeats = new Map<string, number[]>()
  for (const table of tables) {
    const assignedCount = Array.from(assignedGuests.values()).filter(
      (tid) => tid === table.id
    ).length
    const availableSeats = Array.from(
      { length: table.seatCount - assignedCount },
      (_, i) => i + assignedCount + 1
    )
    tableSeats.set(table.id, availableSeats)
  }

  // Helper to find table with enough seats
  const findTableForGroup = (groupSize: number): string | null => {
    for (const table of tables) {
      const available = tableSeats.get(table.id) || []
      if (available.length >= groupSize) {
        return table.id
      }
    }
    return null
  }

  // Assign groups
  for (const [_, groupGuests] of sortedGroups) {
    const tableId = findTableForGroup(groupGuests.length)
    if (tableId) {
      const available = tableSeats.get(tableId) || []
      for (const guest of groupGuests) {
        const seatNumber =
          seatAssignmentMode === 'exact' ? available.shift() : undefined
        assignments.set(guest.id, { tableId, seatNumber })
        if (seatAssignmentMode === 'table-only') {
          available.shift() // Still consume a seat
        }
      }
    } else {
      // Can't fit entire group together, assign individually
      for (const guest of groupGuests) {
        const smallTableId = findTableForGroup(1)
        if (smallTableId) {
          const available = tableSeats.get(smallTableId) || []
          const seatNumber =
            seatAssignmentMode === 'exact' ? available.shift() : undefined
          assignments.set(guest.id, { tableId: smallTableId, seatNumber })
          if (seatAssignmentMode === 'table-only') {
            available.shift()
          }
        } else {
          unassigned.push(guest)
        }
      }
    }
  }

  // Assign ungrouped guests
  for (const guest of ungrouped) {
    const tableId = findTableForGroup(1)
    if (tableId) {
      const available = tableSeats.get(tableId) || []
      const seatNumber =
        seatAssignmentMode === 'exact' ? available.shift() : undefined
      assignments.set(guest.id, { tableId, seatNumber })
      if (seatAssignmentMode === 'table-only') {
        available.shift()
      }
    } else {
      unassigned.push(guest)
    }
  }

  return { assignments, unassigned }
}

export function getTableRecommendation(
  guestCount: number,
  seatsPerTable: number
): { tableCount: number; extraSeats: number } {
  const tableCount = Math.ceil(guestCount / seatsPerTable)
  const totalSeats = tableCount * seatsPerTable
  const extraSeats = totalSeats - guestCount

  return { tableCount, extraSeats }
}
