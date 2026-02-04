export type TableShape = 'round' | 'square' | 'rectangular'

export type Rotation = 0 | 90 | 180 | 270

export interface Position {
  x: number
  y: number
}

export interface Table {
  id: string
  name: string
  shape: TableShape
  seatCount: number
  position: Position
  rotation: Rotation
}

export type CreateTableData = Omit<Table, 'id'>

export const TABLE_DIMENSIONS = {
  round: { width: 120, height: 120 },
  square: { width: 100, height: 100 },
  rectangular: { width: 180, height: 80 },
} as const

export const MIN_SEATS = 1
export const MAX_SEATS = 20
