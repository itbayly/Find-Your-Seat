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
import { Landmark, CreateLandmarkData, Position, Rotation } from '@/types'

function getLandmarksCollection(eventId: string) {
  return collection(db, 'events', eventId, 'landmarks')
}

export async function getLandmarks(eventId: string): Promise<Landmark[]> {
  const snapshot = await getDocs(getLandmarksCollection(eventId))
  return snapshot.docs.map(
    (doc) => ({ id: doc.id, ...doc.data() } as Landmark)
  )
}

export async function getLandmark(
  eventId: string,
  landmarkId: string
): Promise<Landmark | null> {
  const docRef = doc(getLandmarksCollection(eventId), landmarkId)
  const snapshot = await getDoc(docRef)
  if (!snapshot.exists()) return null
  return { id: snapshot.id, ...snapshot.data() } as Landmark
}

export async function createLandmark(
  eventId: string,
  data: CreateLandmarkData
): Promise<string> {
  const docRef = await addDoc(getLandmarksCollection(eventId), data)
  return docRef.id
}

export async function updateLandmark(
  eventId: string,
  landmarkId: string,
  data: Partial<Omit<Landmark, 'id'>>
): Promise<void> {
  const docRef = doc(getLandmarksCollection(eventId), landmarkId)
  await updateDoc(docRef, data)
}

export async function updateLandmarkPosition(
  eventId: string,
  landmarkId: string,
  position: Position
): Promise<void> {
  await updateLandmark(eventId, landmarkId, { position })
}

export async function updateLandmarkRotation(
  eventId: string,
  landmarkId: string,
  rotation: Rotation
): Promise<void> {
  await updateLandmark(eventId, landmarkId, { rotation })
}

export async function deleteLandmark(
  eventId: string,
  landmarkId: string
): Promise<void> {
  const docRef = doc(getLandmarksCollection(eventId), landmarkId)
  await deleteDoc(docRef)
}

export async function deleteAllLandmarks(eventId: string): Promise<void> {
  const batch = writeBatch(db)
  const snapshot = await getDocs(getLandmarksCollection(eventId))
  snapshot.docs.forEach((doc) => batch.delete(doc.ref))
  await batch.commit()
}
