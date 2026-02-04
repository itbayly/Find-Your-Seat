import * as XLSX from 'xlsx'
import { CreateGuestData } from '@/types'
import { formatFullName, capitalizeNames } from './name-parser'

interface ParseResult {
  guests: CreateGuestData[]
  errors: string[]
  warnings: string[]
}

interface RawGuestRow {
  'First Name'?: string
  'Last Name'?: string
  'Group Name'?: string
  firstName?: string
  lastName?: string
  groupName?: string
}

export async function parseGuestFile(file: File): Promise<ParseResult> {
  const data = await file.arrayBuffer()
  const workbook = XLSX.read(data, { type: 'array' })
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
  const rows = XLSX.utils.sheet_to_json<RawGuestRow>(firstSheet)

  const guests: CreateGuestData[] = []
  const errors: string[] = []
  const warnings: string[] = []
  const seenNames = new Set<string>()

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    const rowNum = i + 2 // Account for header row and 0-index

    // Try both header formats
    let firstName = (row['First Name'] || row['firstName'] || '').toString().trim()
    let lastName = (row['Last Name'] || row['lastName'] || '').toString().trim()
    const groupName = (row['Group Name'] || row['groupName'] || '').toString().trim()

    if (!firstName && !lastName) {
      errors.push(`Row ${rowNum}: Missing first and last name`)
      continue
    }

    // Capitalize names
    firstName = capitalizeNames(firstName)
    lastName = capitalizeNames(lastName)

    const fullName = formatFullName(firstName, lastName)

    // Check for duplicates
    const nameKey = fullName.toLowerCase()
    if (seenNames.has(nameKey)) {
      warnings.push(`Row ${rowNum}: Duplicate name "${fullName}"`)
    }
    seenNames.add(nameKey)

    guests.push({
      firstName,
      lastName,
      fullName,
      groupName: groupName || undefined,
    })
  }

  return { guests, errors, warnings }
}

export function generateTemplateBlob(): Blob {
  const templateData = [
    { 'First Name': 'John', 'Last Name': 'Smith', 'Group Name': 'Family' },
    { 'First Name': 'Jane', 'Last Name': 'Smith', 'Group Name': 'Family' },
    { 'First Name': 'Bob', 'Last Name': 'Johnson', 'Group Name': '' },
  ]

  const worksheet = XLSX.utils.json_to_sheet(templateData)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Guests')

  // Set column widths
  worksheet['!cols'] = [
    { wch: 15 }, // First Name
    { wch: 15 }, // Last Name
    { wch: 15 }, // Group Name
  ]

  const buffer = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' })
  return new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
}

export function downloadTemplate(): void {
  const blob = generateTemplateBlob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'guest-list-template.xlsx'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
