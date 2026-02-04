import { Table as TableType, Guest, TABLE_DIMENSIONS } from '@/types'
import { Seat, SEAT_RADIUS } from './Seat'

interface TableProps {
  table: TableType
  guests: Guest[]
  highlightedGuestId?: string
  isSelected?: boolean
  showNames?: boolean
  onClick?: () => void
  onSeatClick?: (seatNumber: number) => void
}

export function Table({
  table,
  guests,
  highlightedGuestId,
  isSelected = false,
  showNames = true,
  onClick,
  onSeatClick,
}: TableProps) {
  const { shape, seatCount, position, rotation, name } = table
  const dimensions = TABLE_DIMENSIONS[shape]
  const seatPositions = calculateSeatPositions(shape, seatCount, dimensions)

  // Map guests to seats
  const guestMap = new Map<number, Guest>()
  guests.forEach((guest) => {
    if (guest.seatNumber !== undefined) {
      guestMap.set(guest.seatNumber, guest)
    }
  })

  // For table-only mode, just list guests in order
  const unassignedToSpecificSeat = guests.filter(
    (g) => g.seatNumber === undefined
  )
  let seatIndex = 0

  return (
    <g
      transform={`translate(${position.x}, ${position.y}) rotate(${rotation})`}
      onClick={onClick}
      className={onClick ? 'cursor-pointer' : ''}
    >
      {/* Table shape */}
      {shape === 'round' ? (
        <circle
          r={dimensions.width / 2}
          fill="#fefce8"
          stroke={isSelected ? '#3b82f6' : '#ca8a04'}
          strokeWidth={isSelected ? 3 : 2}
          className="transition-all duration-200"
        />
      ) : (
        <rect
          x={-dimensions.width / 2}
          y={-dimensions.height / 2}
          width={dimensions.width}
          height={dimensions.height}
          rx={shape === 'square' ? 8 : 4}
          fill="#fefce8"
          stroke={isSelected ? '#3b82f6' : '#ca8a04'}
          strokeWidth={isSelected ? 3 : 2}
          className="transition-all duration-200"
        />
      )}

      {/* Table name */}
      <text
        textAnchor="middle"
        dominantBaseline="central"
        className="text-sm font-semibold select-none pointer-events-none"
        fill="#713f12"
      >
        {name}
      </text>

      {/* Seats */}
      {seatPositions.map((pos, index) => {
        const seatNumber = index + 1
        let guest = guestMap.get(seatNumber)

        // Fallback for table-only mode
        if (!guest && unassignedToSpecificSeat[seatIndex]) {
          guest = unassignedToSpecificSeat[seatIndex]
          seatIndex++
        }

        return (
          <Seat
            key={seatNumber}
            seatNumber={seatNumber}
            guest={guest}
            position={pos}
            isHighlighted={guest?.id === highlightedGuestId}
            showName={showNames}
            onClick={onSeatClick ? () => onSeatClick(seatNumber) : undefined}
          />
        )
      })}
    </g>
  )
}

function calculateSeatPositions(
  shape: TableType['shape'],
  seatCount: number,
  dimensions: { width: number; height: number }
): { x: number; y: number }[] {
  const positions: { x: number; y: number }[] = []
  const padding = SEAT_RADIUS + 8

  if (shape === 'round') {
    const radius = dimensions.width / 2 + padding
    for (let i = 0; i < seatCount; i++) {
      const angle = (2 * Math.PI * i) / seatCount - Math.PI / 2
      positions.push({
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
      })
    }
  } else {
    // For rectangular/square tables, distribute seats around edges
    const halfWidth = dimensions.width / 2 + padding
    const halfHeight = dimensions.height / 2 + padding

    // Calculate how many seats per side
    const perimeter = 2 * (dimensions.width + dimensions.height)
    const seatsPerUnit = seatCount / perimeter

    const topSeats = Math.round(dimensions.width * seatsPerUnit)
    const sideSeats = Math.round(dimensions.height * seatsPerUnit)
    const bottomSeats = Math.round(dimensions.width * seatsPerUnit)
    const remaining = seatCount - (topSeats + 2 * sideSeats + bottomSeats)

    let currentSeat = 0

    // Top edge
    const actualTop = topSeats + (remaining > 0 ? 1 : 0)
    for (let i = 0; i < actualTop && currentSeat < seatCount; i++) {
      const x = -halfWidth + (halfWidth * 2 * (i + 0.5)) / actualTop
      positions.push({ x, y: -halfHeight })
      currentSeat++
    }

    // Right edge
    for (let i = 0; i < sideSeats && currentSeat < seatCount; i++) {
      const y = -halfHeight + (halfHeight * 2 * (i + 0.5)) / sideSeats
      positions.push({ x: halfWidth, y })
      currentSeat++
    }

    // Bottom edge
    for (let i = actualTop - 1; i >= 0 && currentSeat < seatCount; i--) {
      const x = -halfWidth + (halfWidth * 2 * (i + 0.5)) / actualTop
      positions.push({ x, y: halfHeight })
      currentSeat++
    }

    // Left edge
    for (let i = sideSeats - 1; i >= 0 && currentSeat < seatCount; i--) {
      const y = -halfHeight + (halfHeight * 2 * (i + 0.5)) / sideSeats
      positions.push({ x: -halfWidth, y })
      currentSeat++
    }
  }

  return positions
}

export { TABLE_DIMENSIONS }
