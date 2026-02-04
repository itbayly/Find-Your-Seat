import { Timestamp } from 'firebase/firestore'

export interface EventSettings {
  backgroundColor: string
  primaryColor: string
  accentColor: string
  gridSize: number
  showWelcomePage: boolean
}

export interface ContactInfo {
  name: string
  phone: string
  email?: string
}

export interface Event {
  id: string
  name: string
  date: Timestamp
  adminId: string
  seatAssignmentMode: 'exact' | 'table-only'
  settings: EventSettings
  contactInfo: ContactInfo
  qrCodeUrl?: string
  createdAt: Timestamp
  updatedAt: Timestamp
}

export type CreateEventData = Omit<Event, 'id' | 'createdAt' | 'updatedAt'>

export const defaultEventSettings: EventSettings = {
  backgroundColor: '#ffffff',
  primaryColor: '#3b82f6',
  accentColor: '#14b8a6',
  gridSize: 20,
  showWelcomePage: true,
}
