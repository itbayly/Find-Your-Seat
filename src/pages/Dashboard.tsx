import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks'
import { getEvents, deleteEvent } from '@/services/events'
import { Event } from '@/types'
import { AdminLayout, MobileBlocker } from '@/components/admin'
import { Button, Card, CardContent, Modal, Input, Spinner } from '@/components/shared'
import { Plus, Calendar, Trash2, ChevronRight } from 'lucide-react'
import { formatDate } from '@/utils'

const MAX_EVENTS = 10

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [deleteModal, setDeleteModal] = useState<Event | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState('')
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (user) {
      loadEvents()
    }
  }, [user])

  const loadEvents = async () => {
    if (!user) return
    setLoading(true)
    try {
      const data = await getEvents(user.uid)
      setEvents(data)
    } catch (error) {
      console.error('Failed to load events:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteModal || deleteConfirm !== deleteModal.name) return

    setDeleting(true)
    try {
      await deleteEvent(deleteModal.id)
      setEvents(events.filter((e) => e.id !== deleteModal.id))
      setDeleteModal(null)
      setDeleteConfirm('')
    } catch (error) {
      console.error('Failed to delete event:', error)
    } finally {
      setDeleting(false)
    }
  }

  const canCreateEvent = events.length < MAX_EVENTS

  return (
    <MobileBlocker>
      <AdminLayout title="Dashboard">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Your Events</h1>
              <p className="text-gray-600">
                {events.length} of {MAX_EVENTS} events
              </p>
            </div>
            <Button
              onClick={() => navigate('/event/new/wizard')}
              disabled={!canCreateEvent}
              icon={<Plus className="w-4 h-4" />}
            >
              Create Event
            </Button>
          </div>

          {/* Events list */}
          {loading ? (
            <div className="flex justify-center py-12">
              <Spinner size="lg" />
            </div>
          ) : events.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No events yet
                </h3>
                <p className="text-gray-600 mb-6">
                  Create your first event to get started with seating charts.
                </p>
                <Button onClick={() => navigate('/event/new/wizard')}>
                  Create Your First Event
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {events.map((event) => (
                <Card key={event.id} hover>
                  <CardContent className="p-0">
                    <div className="flex items-center">
                      <Link
                        to={`/event/${event.id}/design`}
                        className="flex-1 p-6 flex items-center gap-4"
                      >
                        <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
                          <Calendar className="w-6 h-6 text-primary-600" />
                        </div>
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-gray-900">
                            {event.name}
                          </h3>
                          <div className="flex items-center gap-4 text-sm text-gray-600">
                            <span>
                              {formatDate(event.date.toDate())}
                            </span>
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 text-gray-400" />
                      </Link>
                      <div className="pr-4">
                        <button
                          onClick={() => setDeleteModal(event)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Delete confirmation modal */}
        <Modal
          isOpen={!!deleteModal}
          onClose={() => {
            setDeleteModal(null)
            setDeleteConfirm('')
          }}
          title="Delete Event"
          size="sm"
        >
          <div className="space-y-4">
            <p className="text-gray-600">
              This will permanently delete{' '}
              <span className="font-medium text-gray-900">
                {deleteModal?.name}
              </span>{' '}
              and all associated data including guests, tables, and seating
              assignments.
            </p>
            <p className="text-sm text-gray-600">
              Type the event name to confirm:
            </p>
            <Input
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              placeholder={deleteModal?.name}
            />
            <div className="flex justify-end gap-3">
              <Button
                variant="secondary"
                onClick={() => {
                  setDeleteModal(null)
                  setDeleteConfirm('')
                }}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={handleDelete}
                disabled={deleteConfirm !== deleteModal?.name}
                loading={deleting}
              >
                Delete Event
              </Button>
            </div>
          </div>
        </Modal>
      </AdminLayout>
    </MobileBlocker>
  )
}
