import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
} from 'firebase/firestore'
import { db } from './firebase'
import { Guest, CreateGuestData } from '@/types'

const MAX_GUESTS_PER_EVENT = 1000

function getGuestsCollection(eventId: string) {
  return collection(db, 'events', eventId, 'guests')
}

// Remove undefined values which Firestore doesn't accept
function cleanGuestData(data: CreateGuestData): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) {
      cleaned[key] = value
    }
  }
  return cleaned
}

export async function getGuests(eventId: string): Promise<Guest[]> {
  const snapshot = await getDocs(getGuestsCollection(eventId))
  const guests = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Guest))
  // Sort client-side to avoid needing a Firestore composite index
  return guests.sort((a, b) => {
    const lastNameCompare = a.lastName.localeCompare(b.lastName)
    if (lastNameCompare !== 0) return lastNameCompare
    return a.firstName.localeCompare(b.firstName)
  })
}

export async function getGuest(
  eventId: string,
  guestId: string
): Promise<Guest | null> {
  const docRef = doc(getGuestsCollection(eventId), guestId)
  const snapshot = await getDoc(docRef)
  if (!snapshot.exists()) return null
  return { id: snapshot.id, ...snapshot.data() } as Guest
}

export async function createGuest(
  eventId: string,
  data: CreateGuestData
): Promise<string> {
  const guests = await getGuests(eventId)
  if (guests.length >= MAX_GUESTS_PER_EVENT) {
    throw new Error(`Maximum of ${MAX_GUESTS_PER_EVENT} guests allowed`)
  }

  const docRef = await addDoc(getGuestsCollection(eventId), cleanGuestData(data))
  return docRef.id
}

export async function createGuestsBatch(
  eventId: string,
  guests: CreateGuestData[]
): Promise<string[]> {
  const existingGuests = await getGuests(eventId)
  if (existingGuests.length + guests.length > MAX_GUESTS_PER_EVENT) {
    throw new Error(
      `Adding these guests would exceed the maximum of ${MAX_GUESTS_PER_EVENT} guests`
    )
  }

  const batch = writeBatch(db)
  const ids: string[] = []

  for (const guest of guests) {
    const docRef = doc(getGuestsCollection(eventId))
    ids.push(docRef.id)
    batch.set(docRef, cleanGuestData(guest))
  }

  await batch.commit()
  return ids
}

export async function updateGuest(
  eventId: string,
  guestId: string,
  data: Partial<Omit<Guest, 'id'>>
): Promise<void> {
  const docRef = doc(getGuestsCollection(eventId), guestId)
  await updateDoc(docRef, data)
}

export async function assignGuestToSeat(
  eventId: string,
  guestId: string,
  tableId: string,
  seatNumber?: number
): Promise<void> {
  await updateGuest(eventId, guestId, { tableId, seatNumber })
}

export async function unassignGuest(
  eventId: string,
  guestId: string
): Promise<void> {
  const docRef = doc(getGuestsCollection(eventId), guestId)
  await updateDoc(docRef, {
    tableId: null,
    seatNumber: null,
  })
}

export async function deleteGuest(
  eventId: string,
  guestId: string
): Promise<void> {
  const docRef = doc(getGuestsCollection(eventId), guestId)
  await deleteDoc(docRef)
}

export async function deleteAllGuests(eventId: string): Promise<void> {
  const batch = writeBatch(db)
  const snapshot = await getDocs(getGuestsCollection(eventId))
  snapshot.docs.forEach((doc) => batch.delete(doc.ref))
  await batch.commit()
}
