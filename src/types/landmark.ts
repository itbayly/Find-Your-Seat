import { Position, Rotation } from './table'

export type LandmarkType =
  | 'door'
  | 'entrance'
  | 'exit'
  | 'stage'
  | 'dance_floor'
  | 'bar'
  | 'bathroom'
  | 'dj_booth'
  | 'photo_booth'
  | 'gift_table'
  | 'food_station'
  | 'pillar'
  | 'custom'

export interface Landmark {
  id: string
  type: LandmarkType
  label?: string
  position: Position
  rotation: Rotation
}

export type CreateLandmarkData = Omit<Landmark, 'id'>

export const LANDMARK_LABELS: Record<LandmarkType, string> = {
  door: 'Door',
  entrance: 'Entrance',
  exit: 'Exit',
  stage: 'Stage',
  dance_floor: 'Dance Floor',
  bar: 'Bar',
  bathroom: 'Bathroom',
  dj_booth: 'DJ Booth',
  photo_booth: 'Photo Booth',
  gift_table: 'Gift Table',
  food_station: 'Food Station',
  pillar: 'Pillar',
  custom: 'Custom',
}

export const LANDMARK_SIZE = 60
