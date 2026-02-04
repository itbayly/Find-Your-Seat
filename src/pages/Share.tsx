import { useState, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import * as XLSX from 'xlsx'
import { useEvent, useEventData } from '@/hooks'
import { getEventShareUrl } from '@/services/events'
import { AdminLayout, MobileBlocker } from '@/components/admin'
import { Button, Card, CardContent, Spinner } from '@/components/shared'
import { formatDate } from '@/utils'
import {
  Download,
  ExternalLink,
  Copy,
  Check,
  AlertTriangle,
  FileSpreadsheet,
} from 'lucide-react'

export default function Share() {
  const { eventId } = useParams<{ eventId: string }>()
  const navigate = useNavigate()
  const { event, loading, error } = useEvent(eventId)
  const { tables, guests } = useEventData()

  const [copied, setCopied] = useState(false)
  const qrRef = useRef<HTMLDivElement>(null)

  const shareUrl = eventId ? getEventShareUrl(eventId) : ''
  const unassignedCount = guests.filter((g) => !g.tableId).length

  const handleCopyUrl = async () => {
    await navigator.clipboard.writeText(shareUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDownloadQR = () => {
    if (!qrRef.current) return

    const svg = qrRef.current.querySelector('svg')
    if (!svg) return

    const svgData = new XMLSerializer().serializeToString(svg)
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const img = new Image()

    img.onload = () => {
      canvas.width = img.width * 2
      canvas.height = img.height * 2
      ctx?.drawImage(img, 0, 0, canvas.width, canvas.height)

      const link = document.createElement('a')
      link.download = `${event?.name || 'event'}-qr-code.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
    }

    img.src = 'data:image/svg+xml;base64,' + btoa(svgData)
  }

  const handleExportCSV = () => {
    const data = guests.map((guest) => {
      const table = tables.find((t) => t.id === guest.tableId)
      return {
        'First Name': guest.firstName,
        'Last Name': guest.lastName,
        'Group Name': guest.groupName || '',
        Table: table?.name || 'Unassigned',
        'Seat Number': guest.seatNumber || '',
      }
    })

    const worksheet = XLSX.utils.json_to_sheet(data)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Guest List')

    XLSX.writeFile(workbook, `${event?.name || 'event'}-guest-list.xlsx`)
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
        title={`${event.name} - Share`}
        showBack
        backTo={`/event/${eventId}/design`}
      >
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Warning if unassigned guests */}
          {unassignedCount > 0 && (
            <div className="flex items-center gap-3 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0" />
              <div className="flex-1">
                <p className="font-medium text-yellow-800">
                  {unassignedCount} guest{unassignedCount !== 1 && 's'} not yet
                  assigned
                </p>
                <p className="text-sm text-yellow-700">
                  Guests without assigned seats will see a message to contact
                  your coordinator.
                </p>
              </div>
              <Link to={`/event/${eventId}/assign`}>
                <Button variant="secondary" size="sm">
                  Assign Now
                </Button>
              </Link>
            </div>
          )}

          {/* Event Info */}
          <Card>
            <CardContent>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                {event.name}
              </h2>
              <p className="text-gray-600">{formatDate(event.date.toDate())}</p>
              <div className="mt-4 grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-gray-900">
                    {guests.length}
                  </div>
                  <div className="text-sm text-gray-600">Guests</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-gray-900">
                    {tables.length}
                  </div>
                  <div className="text-sm text-gray-600">Tables</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-600">
                    {guests.length - unassignedCount}
                  </div>
                  <div className="text-sm text-gray-600">Assigned</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* QR Code */}
          <Card>
            <CardContent className="text-center">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Guest QR Code
              </h3>
              <p className="text-gray-600 mb-6">
                Guests can scan this QR code to find their seats
              </p>

              <div
                ref={qrRef}
                className="inline-block p-6 bg-white border-2 border-gray-200 rounded-xl"
              >
                <QRCodeSVG
                  value={shareUrl}
                  size={200}
                  level="M"
                  includeMargin={false}
                />
              </div>

              <div className="mt-6 flex justify-center gap-3">
                <Button
                  onClick={handleDownloadQR}
                  icon={<Download className="w-4 h-4" />}
                >
                  Download QR Code
                </Button>
                <a href={shareUrl} target="_blank" rel="noopener noreferrer">
                  <Button
                    variant="secondary"
                    icon={<ExternalLink className="w-4 h-4" />}
                  >
                    Preview
                  </Button>
                </a>
              </div>
            </CardContent>
          </Card>

          {/* Share Link */}
          <Card>
            <CardContent>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Share Link
              </h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={shareUrl}
                  readOnly
                  className="flex-1 px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg text-sm"
                />
                <Button
                  variant="secondary"
                  onClick={handleCopyUrl}
                  icon={
                    copied ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )
                  }
                >
                  {copied ? 'Copied!' : 'Copy'}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Export */}
          <Card>
            <CardContent>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Export Guest List
              </h3>
              <p className="text-gray-600 mb-4">
                Download a spreadsheet with all guests and their seat
                assignments.
              </p>
              <Button
                variant="secondary"
                onClick={handleExportCSV}
                icon={<FileSpreadsheet className="w-4 h-4" />}
              >
                Download Excel File
              </Button>
            </CardContent>
          </Card>
        </div>
      </AdminLayout>
    </MobileBlocker>
  )
}
