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
import { Table, CreateTableData, Position, Rotation } from '@/types'

function getTablesCollection(eventId: string) {
  return collection(db, 'events', eventId, 'tables')
}

export async function getTables(eventId: string): Promise<Table[]> {
  const snapshot = await getDocs(getTablesCollection(eventId))
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Table))
}

export async function getTable(
  eventId: string,
  tableId: string
): Promise<Table | null> {
  const docRef = doc(getTablesCollection(eventId), tableId)
  const snapshot = await getDoc(docRef)
  if (!snapshot.exists()) return null
  return { id: snapshot.id, ...snapshot.data() } as Table
}

export async function createTable(
  eventId: string,
  data: CreateTableData
): Promise<string> {
  const docRef = await addDoc(getTablesCollection(eventId), data)
  return docRef.id
}

export async function createTablesBatch(
  eventId: string,
  tables: CreateTableData[]
): Promise<string[]> {
  const batch = writeBatch(db)
  const ids: string[] = []

  for (const table of tables) {
    const docRef = doc(getTablesCollection(eventId))
    ids.push(docRef.id)
    batch.set(docRef, table)
  }

  await batch.commit()
  return ids
}

export async function updateTable(
  eventId: string,
  tableId: string,
  data: Partial<Omit<Table, 'id'>>
): Promise<void> {
  const docRef = doc(getTablesCollection(eventId), tableId)
  await updateDoc(docRef, data)
}

export async function updateTablePosition(
  eventId: string,
  tableId: string,
  position: Position
): Promise<void> {
  await updateTable(eventId, tableId, { position })
}

export async function updateTableRotation(
  eventId: string,
  tableId: string,
  rotation: Rotation
): Promise<void> {
  await updateTable(eventId, tableId, { rotation })
}

export async function deleteTable(
  eventId: string,
  tableId: string
): Promise<void> {
  const docRef = doc(getTablesCollection(eventId), tableId)
  await deleteDoc(docRef)
}

export async function deleteAllTables(eventId: string): Promise<void> {
  const batch = writeBatch(db)
  const snapshot = await getDocs(getTablesCollection(eventId))
  snapshot.docs.forEach((doc) => batch.delete(doc.ref))
  await batch.commit()
}
