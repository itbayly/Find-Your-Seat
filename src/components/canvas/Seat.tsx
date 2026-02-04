import { Guest } from '@/types'

interface SeatProps {
  seatNumber: number
  guest?: Guest
  position: { x: number; y: number }
  isHighlighted?: boolean
  showName?: boolean
  onClick?: () => void
}

const SEAT_RADIUS = 20

export function Seat({
  seatNumber,
  guest,
  position,
  isHighlighted = false,
  showName = true,
  onClick,
}: SeatProps) {
  const isEmpty = !guest

  return (
    <g
      transform={`translate(${position.x}, ${position.y})`}
      onClick={onClick}
      className={onClick ? 'cursor-pointer' : ''}
    >
      {/* Seat circle */}
      <circle
        r={SEAT_RADIUS}
        fill={isEmpty ? '#f3f4f6' : isHighlighted ? '#dbeafe' : '#e0f2fe'}
        stroke={isHighlighted ? '#3b82f6' : isEmpty ? '#d1d5db' : '#0ea5e9'}
        strokeWidth={isHighlighted ? 3 : 2}
        className={`
          transition-all duration-200
          ${onClick ? 'hover:stroke-primary-500' : ''}
          ${isHighlighted ? 'animate-pulse-slow' : ''}
        `}
      />

      {/* Seat number or initials */}
      <text
        textAnchor="middle"
        dominantBaseline="central"
        className="text-xs font-medium select-none pointer-events-none"
        fill={isEmpty ? '#9ca3af' : '#0369a1'}
      >
        {isEmpty ? seatNumber : getInitials(guest)}
      </text>

      {/* Name label (shown below seat when assigned) */}
      {showName && guest && (
        <text
          y={SEAT_RADIUS + 14}
          textAnchor="middle"
          className="text-xs select-none pointer-events-none"
          fill="#374151"
        >
          {guest.firstName}
        </text>
      )}
    </g>
  )
}

function getInitials(guest: Guest): string {
  const first = guest.firstName.charAt(0).toUpperCase()
  const last = guest.lastName.charAt(0).toUpperCase()
  return `${first}${last}`
}

export { SEAT_RADIUS }
