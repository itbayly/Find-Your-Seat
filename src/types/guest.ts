export interface Guest {
  id: string
  firstName: string
  lastName: string
  fullName: string
  groupName?: string
  tableId?: string
  seatNumber?: number
}

export type CreateGuestData = Omit<Guest, 'id'>

export interface GuestGroup {
  name: string
  guests: Guest[]
}

export interface GuestSearchResult {
  guest: Guest
  score: number
  matchType: 'exact' | 'fuzzy' | 'lastName'
}
