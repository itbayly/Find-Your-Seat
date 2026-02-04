import { useState, useCallback, useEffect, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch'
import { useEvent, useEventData, useUndo, useAutoSave } from '@/hooks'
import { useEventStore, useCanvasStore } from '@/stores'
import { createTable, deleteTable as deleteTableService } from '@/services/tables'
import { createLandmark, deleteLandmark as deleteLandmarkService } from '@/services/landmarks'
import { AdminLayout, MobileBlocker } from '@/components/admin'
import { Table, Landmark } from '@/components/canvas'
import { Button, Spinner, Modal, Input } from '@/components/shared'
import {
  TableShape,
  LandmarkType as LandmarkTypeEnum,
  LANDMARK_LABELS,
  Position,
} from '@/types'
import {
  Plus,
  Trash2,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Maximize,
  Users,
  Share2,
  Circle,
  Square,
  RectangleHorizontal,
  RotateCw,
} from 'lucide-react'

export default function Designer() {
  const { eventId } = useParams<{ eventId: string }>()
  const navigate = useNavigate()
  const { event, loading, error } = useEvent(eventId)
  const { tables, guests, landmarks, getTableGuests } = useEventData()
  const {
    addTable,
    removeTable,
    updateTable,
    addLandmark,
    removeLandmark,
    updateLandmark,
  } = useEventStore()
  const { selection, setSelection, clearSelection, gridVisible, setGridVisible, snapPosition } = useCanvasStore()
  const { undo, redo, canUndo, canRedo } = useUndo()
  useAutoSave(eventId)

  const [addTableModal, setAddTableModal] = useState(false)
  const [addLandmarkModal, setAddLandmarkModal] = useState(false)
  const [newTableShape, setNewTableShape] = useState<TableShape>('round')
  const [newTableSeats, setNewTableSeats] = useState(8)
  const [newTableName, setNewTableName] = useState('')
  const [newLandmarkType, setNewLandmarkType] = useState<LandmarkTypeEnum>('door')
  const [newLandmarkLabel, setNewLandmarkLabel] = useState('')
  const [dragging, setDragging] = useState<{ type: 'table' | 'landmark'; id: string } | null>(null)
  const [dragOffset, setDragOffset] = useState<Position>({ x: 0, y: 0 })

  const canvasRef = useRef<HTMLDivElement>(null)

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return

      if ((e.key === 'Delete' || e.key === 'Backspace') && selection) {
        handleDelete()
      }

      if (selection) {
        const nudge = e.shiftKey ? 40 : 20
        let dx = 0
        let dy = 0
        if (e.key === 'ArrowLeft') dx = -nudge
        if (e.key === 'ArrowRight') dx = nudge
        if (e.key === 'ArrowUp') dy = -nudge
        if (e.key === 'ArrowDown') dy = nudge

        if (dx || dy) {
          e.preventDefault()
          handleNudge(dx, dy)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selection])

  const handleDelete = async () => {
    if (!selection || !eventId) return

    if (selection.type === 'table') {
      await deleteTableService(eventId, selection.id)
      removeTable(selection.id)
    } else {
      await deleteLandmarkService(eventId, selection.id)
      removeLandmark(selection.id)
    }
    clearSelection()
  }

  const handleNudge = (dx: number, dy: number) => {
    if (!selection) return

    if (selection.type === 'table') {
      const table = tables.find((t) => t.id === selection.id)
      if (table) {
        updateTable(selection.id, {
          position: { x: table.position.x + dx, y: table.position.y + dy },
        })
      }
    } else {
      const landmark = landmarks.find((l) => l.id === selection.id)
      if (landmark) {
        updateLandmark(selection.id, {
          position: { x: landmark.position.x + dx, y: landmark.position.y + dy },
        })
      }
    }
  }

  const handleRotate = () => {
    if (!selection) return

    if (selection.type === 'table') {
      const table = tables.find((t) => t.id === selection.id)
      if (table) {
        const newRotation = ((table.rotation + 90) % 360) as 0 | 90 | 180 | 270
        updateTable(selection.id, { rotation: newRotation })
      }
    } else {
      const landmark = landmarks.find((l) => l.id === selection.id)
      if (landmark) {
        const newRotation = ((landmark.rotation + 90) % 360) as 0 | 90 | 180 | 270
        updateLandmark(selection.id, { rotation: newRotation })
      }
    }
  }

  const handleAddTable = async () => {
    if (!eventId || !newTableName.trim()) return

    const newTable = {
      name: newTableName,
      shape: newTableShape,
      seatCount: newTableSeats,
      position: { x: 300, y: 300 },
      rotation: 0 as const,
    }

    const id = await createTable(eventId, newTable)
    addTable({ ...newTable, id })
    setAddTableModal(false)
    setNewTableName('')
  }

  const handleAddLandmark = async () => {
    if (!eventId) return

    const newLandmark = {
      type: newLandmarkType,
      label: newLandmarkLabel || undefined,
      position: { x: 300, y: 300 },
      rotation: 0 as const,
    }

    const id = await createLandmark(eventId, newLandmark)
    addLandmark({ ...newLandmark, id })
    setAddLandmarkModal(false)
    setNewLandmarkLabel('')
  }

  const handleMouseDown = (
    e: React.MouseEvent,
    type: 'table' | 'landmark',
    id: string,
    position: Position
  ) => {
    e.stopPropagation()
    setSelection({ type, id })
    setDragging({ type, id })
    setDragOffset({
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    })
  }

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!dragging) return

      const newPosition = snapPosition({
        x: e.clientX - dragOffset.x,
        y: e.clientY - dragOffset.y,
      })

      if (dragging.type === 'table') {
        updateTable(dragging.id, { position: newPosition })
      } else {
        updateLandmark(dragging.id, { position: newPosition })
      }
    },
    [dragging, dragOffset, snapPosition, updateTable, updateLandmark]
  )

  const handleMouseUp = () => {
    setDragging(null)
  }

  if (loading) {
    return (
      <MobileBlocker>
        <AdminLayout>
          <div className="flex items-center justify-center h-96">
            <Spinner size="lg" />
          </div>
        </AdminLayout>
      </MobileBlocker>
    )
  }

  if (error || !event) {
    return (
      <MobileBlocker>
        <AdminLayout>
          <div className="text-center py-12">
            <p className="text-red-600">{error || 'Event not found'}</p>
            <Button className="mt-4" onClick={() => navigate('/dashboard')}>
              Back to Dashboard
            </Button>
          </div>
        </AdminLayout>
      </MobileBlocker>
    )
  }

  return (
    <MobileBlocker>
      <AdminLayout
        title={event.name}
        showBack
        backTo="/dashboard"
        actions={
          <div className="flex items-center gap-2">
            <Link to={`/event/${eventId}/assign`}>
              <Button variant="secondary" icon={<Users className="w-4 h-4" />}>
                Assign Guests
              </Button>
            </Link>
            <Link to={`/event/${eventId}/share`}>
              <Button icon={<Share2 className="w-4 h-4" />}>Share</Button>
            </Link>
          </div>
        }
      >
        <div className="flex gap-4 h-[calc(100vh-12rem)]">
          {/* Toolbar */}
          <div className="w-64 bg-white rounded-xl border border-gray-200 p-4 space-y-4">
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">Add Elements</h3>
              <div className="space-y-2">
                <Button
                  variant="secondary"
                  className="w-full justify-start"
                  onClick={() => setAddTableModal(true)}
                  icon={<Plus className="w-4 h-4" />}
                >
                  Add Table
                </Button>
                <Button
                  variant="secondary"
                  className="w-full justify-start"
                  onClick={() => setAddLandmarkModal(true)}
                  icon={<Plus className="w-4 h-4" />}
                >
                  Add Landmark
                </Button>
              </div>
            </div>

            <div className="border-t pt-4">
              <h3 className="text-sm font-medium text-gray-700 mb-2">View</h3>
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={gridVisible}
                    onChange={(e) => setGridVisible(e.target.checked)}
                    className="rounded text-primary-600"
                  />
                  Show Grid
                </label>
              </div>
            </div>

            <div className="border-t pt-4">
              <h3 className="text-sm font-medium text-gray-700 mb-2">History</h3>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={undo}
                  disabled={!canUndo}
                  icon={<Undo2 className="w-4 h-4" />}
                >
                  Undo
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={redo}
                  disabled={!canRedo}
                  icon={<Redo2 className="w-4 h-4" />}
                >
                  Redo
                </Button>
              </div>
            </div>

            {selection && (
              <div className="border-t pt-4">
                <h3 className="text-sm font-medium text-gray-700 mb-2">
                  Selected {selection.type === 'table' ? 'Table' : 'Landmark'}
                </h3>
                <div className="space-y-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-full"
                    onClick={handleRotate}
                    icon={<RotateCw className="w-4 h-4" />}
                  >
                    Rotate 90°
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    className="w-full"
                    onClick={handleDelete}
                    icon={<Trash2 className="w-4 h-4" />}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            )}

            <div className="border-t pt-4">
              <h3 className="text-sm font-medium text-gray-700 mb-2">Summary</h3>
              <div className="text-sm text-gray-600 space-y-1">
                <p>Tables: {tables.length}</p>
                <p>Total Seats: {tables.reduce((sum, t) => sum + t.seatCount, 0)}</p>
                <p>Guests: {guests.length}</p>
                <p>Landmarks: {landmarks.length}</p>
              </div>
            </div>
          </div>

          {/* Canvas */}
          <div
            ref={canvasRef}
            className="flex-1 bg-white rounded-xl border border-gray-200 overflow-hidden"
            onClick={() => clearSelection()}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            <TransformWrapper
              initialScale={0.8}
              minScale={0.25}
              maxScale={3}
              wheel={{ step: 0.1 }}
              panning={{ disabled: !!dragging }}
            >
              {({ zoomIn, zoomOut, resetTransform }) => (
                <>
                  <div className="absolute top-4 right-4 z-10 flex gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => zoomIn()}
                      icon={<ZoomIn className="w-4 h-4" />}
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => zoomOut()}
                      icon={<ZoomOut className="w-4 h-4" />}
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => resetTransform()}
                      icon={<Maximize className="w-4 h-4" />}
                    />
                  </div>
                  <TransformComponent
                    wrapperStyle={{ width: '100%', height: '100%' }}
                    contentStyle={{ width: '2000px', height: '2000px' }}
                  >
                    <svg
                      width="2000"
                      height="2000"
                      className="bg-white"
                      style={{
                        backgroundImage: gridVisible
                          ? 'radial-gradient(circle, #d1d5db 1px, transparent 1px)'
                          : 'none',
                        backgroundSize: '20px 20px',
                      }}
                    >
                      {/* Landmarks */}
                      {landmarks.map((landmark) => (
                        <g
                          key={landmark.id}
                          onMouseDown={(e) =>
                            handleMouseDown(e, 'landmark', landmark.id, landmark.position)
                          }
                        >
                          <Landmark
                            landmark={landmark}
                            isSelected={
                              selection?.type === 'landmark' &&
                              selection.id === landmark.id
                            }
                          />
                        </g>
                      ))}

                      {/* Tables */}
                      {tables.map((table) => (
                        <g
                          key={table.id}
                          onMouseDown={(e) =>
                            handleMouseDown(e, 'table', table.id, table.position)
                          }
                        >
                          <Table
                            table={table}
                            guests={getTableGuests(table.id)}
                            isSelected={
                              selection?.type === 'table' && selection.id === table.id
                            }
                            showNames={true}
                          />
                        </g>
                      ))}
                    </svg>
                  </TransformComponent>
                </>
              )}
            </TransformWrapper>
          </div>
        </div>

        {/* Add Table Modal */}
        <Modal
          isOpen={addTableModal}
          onClose={() => setAddTableModal(false)}
          title="Add Table"
        >
          <div className="space-y-4">
            <Input
              label="Table Name"
              value={newTableName}
              onChange={(e) => setNewTableName(e.target.value)}
              placeholder="e.g., Table 1"
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Shape
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { shape: 'round', icon: Circle, label: 'Round' },
                  { shape: 'square', icon: Square, label: 'Square' },
                  { shape: 'rectangular', icon: RectangleHorizontal, label: 'Rectangular' },
                ].map(({ shape, icon: Icon, label }) => (
                  <button
                    key={shape}
                    type="button"
                    onClick={() => setNewTableShape(shape as TableShape)}
                    className={`p-3 border-2 rounded-lg flex flex-col items-center gap-2 ${
                      newTableShape === shape
                        ? 'border-primary-600 bg-primary-50'
                        : 'border-gray-200'
                    }`}
                  >
                    <Icon className="w-6 h-6" />
                    <span className="text-sm">{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <Input
              type="number"
              label="Seats"
              value={newTableSeats}
              onChange={(e) =>
                setNewTableSeats(
                  Math.min(20, Math.max(1, parseInt(e.target.value) || 1))
                )
              }
              min={1}
              max={20}
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button variant="secondary" onClick={() => setAddTableModal(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddTable} disabled={!newTableName.trim()}>
                Add Table
              </Button>
            </div>
          </div>
        </Modal>

        {/* Add Landmark Modal */}
        <Modal
          isOpen={addLandmarkModal}
          onClose={() => setAddLandmarkModal(false)}
          title="Add Landmark"
        >
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Type
              </label>
              <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto">
                {(Object.keys(LANDMARK_LABELS) as LandmarkTypeEnum[]).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setNewLandmarkType(type)}
                    className={`p-2 text-sm border-2 rounded-lg ${
                      newLandmarkType === type
                        ? 'border-primary-600 bg-primary-50'
                        : 'border-gray-200'
                    }`}
                  >
                    {LANDMARK_LABELS[type]}
                  </button>
                ))}
              </div>
            </div>

            <Input
              label="Custom Label (optional)"
              value={newLandmarkLabel}
              onChange={(e) => setNewLandmarkLabel(e.target.value)}
              placeholder="Leave empty for default"
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button variant="secondary" onClick={() => setAddLandmarkModal(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddLandmark}>Add Landmark</Button>
            </div>
          </div>
        </Modal>
      </AdminLayout>
    </MobileBlocker>
  )
}
