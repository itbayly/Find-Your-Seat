import { create } from 'zustand'
import { Position } from '@/types'

type SelectionType = 'table' | 'landmark'

interface Selection {
  type: SelectionType
  id: string
}

interface CanvasState {
  zoom: number
  pan: Position
  gridVisible: boolean
  gridSize: number
  snapToGrid: boolean
  selection: Selection | null
  isDragging: boolean

  // Setters
  setZoom: (zoom: number) => void
  setPan: (pan: Position) => void
  setGridVisible: (visible: boolean) => void
  setGridSize: (size: number) => void
  setSnapToGrid: (snap: boolean) => void
  setSelection: (selection: Selection | null) => void
  setIsDragging: (isDragging: boolean) => void

  // Actions
  zoomIn: () => void
  zoomOut: () => void
  resetView: () => void
  select: (type: SelectionType, id: string) => void
  clearSelection: () => void
  snapPosition: (position: Position) => Position

  // Reset
  reset: () => void
}

const MIN_ZOOM = 0.25
const MAX_ZOOM = 3
const ZOOM_STEP = 0.25

const initialState = {
  zoom: 1,
  pan: { x: 0, y: 0 },
  gridVisible: true,
  gridSize: 20,
  snapToGrid: true,
  selection: null,
  isDragging: false,
}

export const useCanvasStore = create<CanvasState>((set, get) => ({
  ...initialState,

  // Setters
  setZoom: (zoom) =>
    set({ zoom: Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom)) }),
  setPan: (pan) => set({ pan }),
  setGridVisible: (gridVisible) => set({ gridVisible }),
  setGridSize: (gridSize) => set({ gridSize }),
  setSnapToGrid: (snapToGrid) => set({ snapToGrid }),
  setSelection: (selection) => set({ selection }),
  setIsDragging: (isDragging) => set({ isDragging }),

  // Actions
  zoomIn: () => {
    const { zoom } = get()
    set({ zoom: Math.min(MAX_ZOOM, zoom + ZOOM_STEP) })
  },
  zoomOut: () => {
    const { zoom } = get()
    set({ zoom: Math.max(MIN_ZOOM, zoom - ZOOM_STEP) })
  },
  resetView: () => set({ zoom: 1, pan: { x: 0, y: 0 } }),
  select: (type, id) => set({ selection: { type, id } }),
  clearSelection: () => set({ selection: null }),
  snapPosition: (position) => {
    const { snapToGrid, gridSize } = get()
    if (!snapToGrid) return position
    return {
      x: Math.round(position.x / gridSize) * gridSize,
      y: Math.round(position.y / gridSize) * gridSize,
    }
  },

  // Reset
  reset: () => set(initialState),
}))
