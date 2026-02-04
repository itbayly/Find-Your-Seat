import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  query,
  where,
  Timestamp,
  writeBatch,
} from 'firebase/firestore'
import { db } from './firebase'
import { Event, CreateEventData, defaultEventSettings } from '@/types'

const EVENTS_COLLECTION = 'events'

export async function getEvents(adminId: string): Promise<Event[]> {
  const q = query(
    collection(db, EVENTS_COLLECTION),
    where('adminId', '==', adminId)
  )
  const snapshot = await getDocs(q)
  const events = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Event))
  // Sort client-side to avoid needing a composite index
  return events.sort((a, b) => b.createdAt.seconds - a.createdAt.seconds)
}

export async function getEvent(eventId: string): Promise<Event | null> {
  const docRef = doc(db, EVENTS_COLLECTION, eventId)
  const snapshot = await getDoc(docRef)
  if (!snapshot.exists()) return null
  return { id: snapshot.id, ...snapshot.data() } as Event
}

export async function createEvent(data: CreateEventData): Promise<string> {
  // Note: Event limit check moved to Dashboard to avoid requiring Firestore index on create
  const now = Timestamp.now()
  const eventData = {
    ...data,
    settings: data.settings || defaultEventSettings,
    createdAt: now,
    updatedAt: now,
  }

  const docRef = await addDoc(collection(db, EVENTS_COLLECTION), eventData)
  return docRef.id
}

export async function updateEvent(
  eventId: string,
  data: Partial<Omit<Event, 'id' | 'adminId' | 'createdAt'>>
): Promise<void> {
  const docRef = doc(db, EVENTS_COLLECTION, eventId)
  await updateDoc(docRef, {
    ...data,
    updatedAt: Timestamp.now(),
  })
}

export async function deleteEvent(eventId: string): Promise<void> {
  const batch = writeBatch(db)

  // Delete subcollections first
  const subcollections = ['tables', 'guests', 'landmarks']
  for (const subcollection of subcollections) {
    const subRef = collection(db, EVENTS_COLLECTION, eventId, subcollection)
    const snapshot = await getDocs(subRef)
    snapshot.docs.forEach((doc) => batch.delete(doc.ref))
  }

  // Delete the event document
  batch.delete(doc(db, EVENTS_COLLECTION, eventId))

  await batch.commit()
}

export function getEventShareUrl(eventId: string): string {
  const baseUrl = window.location.origin
  return `${baseUrl}/e/${eventId}`
}
