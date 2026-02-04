import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Timestamp } from 'firebase/firestore'
import { useAuth } from '@/hooks'
import { createEvent } from '@/services/events'
import { createGuestsBatch } from '@/services/guests'
import { createTablesBatch } from '@/services/tables'
import { AdminLayout, MobileBlocker } from '@/components/admin'
import {
  Button,
  Input,
  Card,
  CardContent,
  FileUpload,
} from '@/components/shared'
import {
  CreateGuestData,
  CreateTableData,
  TableShape,
  defaultEventSettings,
} from '@/types'
import { parseGuestFile, downloadTemplate, getTableRecommendation } from '@/utils'
import {
  CalendarDays,
  Users,
  LayoutGrid,
  Hash,
  Phone,
  PartyPopper,
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  X,
  AlertTriangle,
  Check,
} from 'lucide-react'

const STEPS = [
  { id: 'details', label: 'Event Details', icon: CalendarDays },
  { id: 'guests', label: 'Guest List', icon: Users },
  { id: 'tables', label: 'Tables', icon: LayoutGrid },
  { id: 'naming', label: 'Table Names', icon: Hash },
  { id: 'contact', label: 'Contact Info', icon: Phone },
  { id: 'options', label: 'Options', icon: PartyPopper },
]

type NamingMode = 'numbers' | 'letters' | 'custom'

export default function EventWizard() {
  const { eventId } = useParams()
  const isNew = eventId === 'new'
  const { user } = useAuth()
  const navigate = useNavigate()

  const [currentStep, setCurrentStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  // Step 1: Event Details
  const [eventName, setEventName] = useState('')
  const [eventDate, setEventDate] = useState('')
  const [seatMode, setSeatMode] = useState<'exact' | 'table-only'>('exact')

  // Step 2: Guest List
  const [guests, setGuests] = useState<CreateGuestData[]>([])
  const [guestFile, setGuestFile] = useState<File | null>(null)
  const [parseErrors, setParseErrors] = useState<string[]>([])
  const [parseWarnings, setParseWarnings] = useState<string[]>([])
  const [manualFirstName, setManualFirstName] = useState('')
  const [manualLastName, setManualLastName] = useState('')
  const [manualGroup, setManualGroup] = useState('')

  // Step 3: Tables
  const [tableShape, setTableShape] = useState<TableShape>('round')
  const [seatsPerTable, setSeatsPerTable] = useState(8)
  const [tableCount, setTableCount] = useState(0)

  // Step 4: Naming
  const [namingMode, setNamingMode] = useState<NamingMode>('numbers')
  const [tableNames, setTableNames] = useState<string[]>([])

  // Step 5: Contact
  const [contactName, setContactName] = useState('')
  const [contactPhone, setContactPhone] = useState('')
  const [contactEmail, setContactEmail] = useState('')

  // Step 6: Options
  const [showWelcomePage, setShowWelcomePage] = useState(true)

  // File parsing
  const handleFileSelect = async (file: File) => {
    setGuestFile(file)
    try {
      const result = await parseGuestFile(file)
      setGuests(result.guests)
      setParseErrors(result.errors)
      setParseWarnings(result.warnings)

      // Auto-calculate tables
      const recommendation = getTableRecommendation(
        result.guests.length,
        seatsPerTable
      )
      setTableCount(recommendation.tableCount)
    } catch (error) {
      setParseErrors(['Failed to parse file. Please check the format.'])
    }
  }

  const addManualGuest = () => {
    if (!manualFirstName.trim()) return
    const fullName = `${manualFirstName} ${manualLastName}`.trim()
    setGuests([
      ...guests,
      {
        firstName: manualFirstName.trim(),
        lastName: manualLastName.trim(),
        fullName,
        groupName: manualGroup.trim() || undefined,
      },
    ])
    setManualFirstName('')
    setManualLastName('')
    setManualGroup('')

    // Update table count
    const recommendation = getTableRecommendation(
      guests.length + 1,
      seatsPerTable
    )
    setTableCount(recommendation.tableCount)
  }

  const removeGuest = (index: number) => {
    setGuests(guests.filter((_, i) => i !== index))
    const recommendation = getTableRecommendation(
      guests.length - 1,
      seatsPerTable
    )
    setTableCount(recommendation.tableCount)
  }

  // Generate table names
  const generateTableNames = (count: number, mode: NamingMode): string[] => {
    if (mode === 'numbers') {
      return Array.from({ length: count }, (_, i) => `${i + 1}`)
    }
    if (mode === 'letters') {
      return Array.from({ length: count }, (_, i) => {
        let name = ''
        let n = i
        do {
          name = String.fromCharCode(65 + (n % 26)) + name
          n = Math.floor(n / 26) - 1
        } while (n >= 0)
        return name
      })
    }
    return tableNames
  }

  // Update table names when mode or count changes
  const updateTableNames = () => {
    if (namingMode !== 'custom') {
      setTableNames(generateTableNames(tableCount, namingMode))
    } else if (tableNames.length < tableCount) {
      setTableNames([
        ...tableNames,
        ...Array.from(
          { length: tableCount - tableNames.length },
          (_, i) => `Table ${tableNames.length + i + 1}`
        ),
      ])
    }
  }

  // Validation
  const canProceed = () => {
    switch (currentStep) {
      case 0:
        return eventName.trim() && eventDate
      case 1:
        return guests.length > 0
      case 2:
        return tableCount > 0 && seatsPerTable >= 1 && seatsPerTable <= 20
      case 3:
        return tableNames.length === tableCount && tableNames.every((n) => n.trim())
      case 4:
        return contactName.trim() && contactPhone.trim()
      case 5:
        return true
      default:
        return false
    }
  }

  const handleNext = () => {
    if (currentStep === 2) {
      updateTableNames()
    }
    setCurrentStep(currentStep + 1)
  }

  const handleBack = () => {
    setCurrentStep(currentStep - 1)
  }

  const handleFinish = async () => {
    if (!user) {
      setCreateError('You must be logged in to create an event')
      return
    }

    setLoading(true)
    setCreateError(null)

    try {
      // Create event
      const eventId = await createEvent({
        name: eventName,
        date: Timestamp.fromDate(new Date(eventDate)),
        adminId: user.uid,
        seatAssignmentMode: seatMode,
        settings: {
          ...defaultEventSettings,
          showWelcomePage,
        },
        contactInfo: {
          name: contactName,
          phone: contactPhone,
          email: contactEmail || undefined,
        },
      })

      // Create guests (only if there are any)
      if (guests.length > 0) {
        await createGuestsBatch(eventId, guests)
      }

      // Create tables with positions (only if there are any)
      if (tableNames.length > 0) {
        const tables: CreateTableData[] = tableNames.map((name, index) => ({
          name,
          shape: tableShape,
          seatCount: seatsPerTable,
          position: {
            x: 200 + (index % 5) * 200,
            y: 200 + Math.floor(index / 5) * 200,
          },
          rotation: 0,
        }))
        await createTablesBatch(eventId, tables)
      }

      navigate(`/event/${eventId}/design`)
    } catch (error) {
      console.error('Failed to create event:', error)
      const message = error instanceof Error ? error.message : 'Failed to create event. Please try again.'
      setCreateError(message)
    } finally {
      setLoading(false)
    }
  }

  const recommendation = getTableRecommendation(guests.length, seatsPerTable)

  return (
    <MobileBlocker>
      <AdminLayout
        title={isNew ? 'New Event' : 'Edit Event'}
        showBack
        backTo="/dashboard"
      >
        <div className="max-w-3xl mx-auto">
          {/* Progress */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              {STEPS.map((step, index) => (
                <div
                  key={step.id}
                  className={`flex items-center ${index < STEPS.length - 1 ? 'flex-1' : ''}`}
                >
                  <div
                    className={`
                      flex items-center justify-center w-10 h-10 rounded-full border-2
                      ${
                        index < currentStep
                          ? 'bg-primary-600 border-primary-600 text-white'
                          : index === currentStep
                            ? 'border-primary-600 text-primary-600'
                            : 'border-gray-300 text-gray-400'
                      }
                    `}
                  >
                    {index < currentStep ? (
                      <Check className="w-5 h-5" />
                    ) : (
                      <step.icon className="w-5 h-5" />
                    )}
                  </div>
                  {index < STEPS.length - 1 && (
                    <div
                      className={`flex-1 h-0.5 mx-2 ${
                        index < currentStep ? 'bg-primary-600' : 'bg-gray-200'
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>
            <div className="flex justify-between mt-2">
              {STEPS.map((step) => (
                <span
                  key={step.id}
                  className="text-xs text-gray-500 w-10 text-center"
                >
                  {step.label.split(' ')[0]}
                </span>
              ))}
            </div>
          </div>

          <Card>
            <CardContent>
              {/* Step 1: Event Details */}
              {currentStep === 0 && (
                <div className="space-y-6">
                  <h2 className="text-xl font-semibold text-gray-900">
                    Event Details
                  </h2>
                  <Input
                    label="Event Name"
                    value={eventName}
                    onChange={(e) => setEventName(e.target.value)}
                    placeholder="e.g., Smith Wedding Reception"
                  />
                  <Input
                    type="date"
                    label="Event Date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                  />
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Seat Assignment Mode
                    </label>
                    <div className="grid grid-cols-2 gap-4">
                      <button
                        type="button"
                        onClick={() => setSeatMode('exact')}
                        className={`p-4 border-2 rounded-lg text-left ${
                          seatMode === 'exact'
                            ? 'border-primary-600 bg-primary-50'
                            : 'border-gray-200'
                        }`}
                      >
                        <div className="font-medium">Exact Seat</div>
                        <div className="text-sm text-gray-600">
                          Assign guests to specific seats
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSeatMode('table-only')}
                        className={`p-4 border-2 rounded-lg text-left ${
                          seatMode === 'table-only'
                            ? 'border-primary-600 bg-primary-50'
                            : 'border-gray-200'
                        }`}
                      >
                        <div className="font-medium">Table Only</div>
                        <div className="text-sm text-gray-600">
                          Assign guests to tables, not specific seats
                        </div>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2: Guest List */}
              {currentStep === 1 && (
                <div className="space-y-6">
                  <h2 className="text-xl font-semibold text-gray-900">
                    Guest List
                  </h2>

                  <div className="flex items-center gap-4">
                    <FileUpload
                      label="Upload Guest List"
                      onFileSelect={handleFileSelect}
                      onClear={() => {
                        setGuestFile(null)
                        setGuests([])
                        setParseErrors([])
                        setParseWarnings([])
                      }}
                      selectedFile={guestFile}
                    />
                  </div>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={downloadTemplate}
                    icon={<Download className="w-4 h-4" />}
                  >
                    Download Template
                  </Button>

                  {parseErrors.length > 0 && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                      <div className="flex items-center gap-2 text-red-700 font-medium mb-2">
                        <AlertTriangle className="w-4 h-4" />
                        Errors
                      </div>
                      <ul className="text-sm text-red-600 list-disc list-inside">
                        {parseErrors.map((err, i) => (
                          <li key={i}>{err}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {parseWarnings.length > 0 && (
                    <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <div className="flex items-center gap-2 text-yellow-700 font-medium mb-2">
                        <AlertTriangle className="w-4 h-4" />
                        Warnings
                      </div>
                      <ul className="text-sm text-yellow-600 list-disc list-inside">
                        {parseWarnings.map((warn, i) => (
                          <li key={i}>{warn}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="border-t pt-4">
                    <h3 className="font-medium text-gray-900 mb-3">
                      Or Add Manually
                    </h3>
                    <div className="flex gap-2">
                      <Input
                        placeholder="First Name"
                        value={manualFirstName}
                        onChange={(e) => setManualFirstName(e.target.value)}
                      />
                      <Input
                        placeholder="Last Name"
                        value={manualLastName}
                        onChange={(e) => setManualLastName(e.target.value)}
                      />
                      <Input
                        placeholder="Group (optional)"
                        value={manualGroup}
                        onChange={(e) => setManualGroup(e.target.value)}
                      />
                      <Button onClick={addManualGuest} icon={<Plus className="w-4 h-4" />}>
                        Add
                      </Button>
                    </div>
                  </div>

                  {guests.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-medium text-gray-900">
                          Guests ({guests.length})
                        </h3>
                      </div>
                      <div className="max-h-60 overflow-y-auto border rounded-lg divide-y">
                        {guests.map((guest, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between p-3"
                          >
                            <div>
                              <span className="font-medium">{guest.fullName}</span>
                              {guest.groupName && (
                                <span className="ml-2 text-sm text-gray-500">
                                  ({guest.groupName})
                                </span>
                              )}
                            </div>
                            <button
                              onClick={() => removeGuest(index)}
                              className="p-1 text-gray-400 hover:text-red-600"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Step 3: Tables */}
              {currentStep === 2 && (
                <div className="space-y-6">
                  <h2 className="text-xl font-semibold text-gray-900">
                    Table Configuration
                  </h2>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Table Shape
                    </label>
                    <div className="grid grid-cols-3 gap-4">
                      {(['round', 'square', 'rectangular'] as TableShape[]).map(
                        (shape) => (
                          <button
                            key={shape}
                            type="button"
                            onClick={() => setTableShape(shape)}
                            className={`p-4 border-2 rounded-lg capitalize ${
                              tableShape === shape
                                ? 'border-primary-600 bg-primary-50'
                                : 'border-gray-200'
                            }`}
                          >
                            {shape}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  <Input
                    type="number"
                    label="Seats per Table"
                    value={seatsPerTable}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 1
                      setSeatsPerTable(Math.min(20, Math.max(1, val)))
                      const rec = getTableRecommendation(guests.length, val)
                      setTableCount(rec.tableCount)
                    }}
                    min={1}
                    max={20}
                  />

                  <Input
                    type="number"
                    label="Number of Tables"
                    value={tableCount}
                    onChange={(e) =>
                      setTableCount(Math.max(0, parseInt(e.target.value) || 0))
                    }
                    min={0}
                    helperText={
                      guests.length > 0
                        ? `Recommendation: ${recommendation.tableCount} tables (${recommendation.extraSeats} extra seats)`
                        : undefined
                    }
                  />

                  <div className="p-4 bg-gray-50 rounded-lg">
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div>
                        <div className="text-2xl font-bold text-gray-900">
                          {guests.length}
                        </div>
                        <div className="text-sm text-gray-600">Guests</div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-gray-900">
                          {tableCount * seatsPerTable}
                        </div>
                        <div className="text-sm text-gray-600">Total Seats</div>
                      </div>
                      <div>
                        <div
                          className={`text-2xl font-bold ${
                            tableCount * seatsPerTable >= guests.length
                              ? 'text-green-600'
                              : 'text-red-600'
                          }`}
                        >
                          {tableCount * seatsPerTable - guests.length}
                        </div>
                        <div className="text-sm text-gray-600">
                          {tableCount * seatsPerTable >= guests.length
                            ? 'Extra Seats'
                            : 'Seats Needed'}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 4: Table Naming */}
              {currentStep === 3 && (
                <div className="space-y-6">
                  <h2 className="text-xl font-semibold text-gray-900">
                    Table Names
                  </h2>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Naming Style
                    </label>
                    <div className="grid grid-cols-3 gap-4">
                      <button
                        type="button"
                        onClick={() => {
                          setNamingMode('numbers')
                          setTableNames(generateTableNames(tableCount, 'numbers'))
                        }}
                        className={`p-4 border-2 rounded-lg ${
                          namingMode === 'numbers'
                            ? 'border-primary-600 bg-primary-50'
                            : 'border-gray-200'
                        }`}
                      >
                        <div className="font-medium">Numbers</div>
                        <div className="text-sm text-gray-600">1, 2, 3...</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNamingMode('letters')
                          setTableNames(generateTableNames(tableCount, 'letters'))
                        }}
                        className={`p-4 border-2 rounded-lg ${
                          namingMode === 'letters'
                            ? 'border-primary-600 bg-primary-50'
                            : 'border-gray-200'
                        }`}
                      >
                        <div className="font-medium">Letters</div>
                        <div className="text-sm text-gray-600">A, B, C...</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setNamingMode('custom')}
                        className={`p-4 border-2 rounded-lg ${
                          namingMode === 'custom'
                            ? 'border-primary-600 bg-primary-50'
                            : 'border-gray-200'
                        }`}
                      >
                        <div className="font-medium">Custom</div>
                        <div className="text-sm text-gray-600">Your names</div>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-3">
                    {tableNames.map((name, index) => (
                      <Input
                        key={index}
                        value={name}
                        onChange={(e) => {
                          const newNames = [...tableNames]
                          newNames[index] = e.target.value
                          setTableNames(newNames)
                          if (namingMode !== 'custom') setNamingMode('custom')
                        }}
                        placeholder={`Table ${index + 1}`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Step 5: Contact Info */}
              {currentStep === 4 && (
                <div className="space-y-6">
                  <h2 className="text-xl font-semibold text-gray-900">
                    Contact Information
                  </h2>
                  <p className="text-gray-600">
                    This information will be shown to guests who can't find
                    their name in the system.
                  </p>

                  <Input
                    label="Contact Name"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="e.g., Event Coordinator"
                  />

                  <Input
                    type="tel"
                    label="Contact Phone"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="(555) 123-4567"
                  />

                  <Input
                    type="email"
                    label="Contact Email (Optional)"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="contact@example.com"
                  />
                </div>
              )}

              {/* Step 6: Options */}
              {currentStep === 5 && (
                <div className="space-y-6">
                  <h2 className="text-xl font-semibold text-gray-900">
                    Guest Experience Options
                  </h2>

                  <label className="flex items-center gap-4 p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                    <input
                      type="checkbox"
                      checked={showWelcomePage}
                      onChange={(e) => setShowWelcomePage(e.target.checked)}
                      className="w-5 h-5 text-primary-600 rounded"
                    />
                    <div>
                      <div className="font-medium text-gray-900">
                        Show Welcome Page
                      </div>
                      <div className="text-sm text-gray-600">
                        Display event name and date before the search screen
                      </div>
                    </div>
                  </label>

                  {createError && (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                      <h3 className="font-medium text-red-900 mb-1">
                        Error Creating Event
                      </h3>
                      <p className="text-sm text-red-700">{createError}</p>
                    </div>
                  )}

                  <div className="p-4 bg-primary-50 rounded-lg">
                    <h3 className="font-medium text-primary-900 mb-2">
                      Ready to Create Your Event!
                    </h3>
                    <p className="text-sm text-primary-700">
                      Click "Create Event" to finish setup. You'll be taken to
                      the seating chart designer where you can arrange tables
                      and assign guests.
                    </p>
                  </div>
                </div>
              )}

              {/* Navigation */}
              <div className="flex items-center justify-between mt-8 pt-6 border-t">
                <Button
                  variant="secondary"
                  onClick={handleBack}
                  disabled={currentStep === 0}
                  icon={<ChevronLeft className="w-4 h-4" />}
                >
                  Back
                </Button>

                {currentStep < STEPS.length - 1 ? (
                  <Button
                    onClick={handleNext}
                    disabled={!canProceed()}
                    icon={<ChevronRight className="w-4 h-4" />}
                  >
                    Next
                  </Button>
                ) : (
                  <Button
                    onClick={handleFinish}
                    disabled={!canProceed()}
                    loading={loading}
                  >
                    Create Event
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </AdminLayout>
    </MobileBlocker>
  )
}
