import { Landmark as LandmarkType, LANDMARK_SIZE, LANDMARK_LABELS } from '@/types'
import {
  DoorOpen,
  LogIn,
  LogOut,
  Mic2,
  Music4,
  Wine,
  Bath,
  Headphones,
  Camera,
  Gift,
  UtensilsCrossed,
  Circle,
  Type,
} from 'lucide-react'

interface LandmarkProps {
  landmark: LandmarkType
  isSelected?: boolean
  onClick?: () => void
}

const iconMap: Record<LandmarkType['type'], React.ElementType> = {
  door: DoorOpen,
  entrance: LogIn,
  exit: LogOut,
  stage: Mic2,
  dance_floor: Music4,
  bar: Wine,
  bathroom: Bath,
  dj_booth: Headphones,
  photo_booth: Camera,
  gift_table: Gift,
  food_station: UtensilsCrossed,
  pillar: Circle,
  custom: Type,
}

export function Landmark({ landmark, isSelected = false, onClick }: LandmarkProps) {
  const { type, label, position, rotation } = landmark
  const Icon = iconMap[type]
  const displayLabel = label || LANDMARK_LABELS[type]

  return (
    <g
      transform={`translate(${position.x}, ${position.y}) rotate(${rotation})`}
      onClick={onClick}
      className={onClick ? 'cursor-pointer' : ''}
    >
      {/* Background */}
      <rect
        x={-LANDMARK_SIZE / 2}
        y={-LANDMARK_SIZE / 2}
        width={LANDMARK_SIZE}
        height={LANDMARK_SIZE}
        rx={8}
        fill={isSelected ? '#dbeafe' : '#f3f4f6'}
        stroke={isSelected ? '#3b82f6' : '#d1d5db'}
        strokeWidth={isSelected ? 2 : 1}
        className="transition-all duration-200"
      />

      {/* Icon */}
      <foreignObject
        x={-LANDMARK_SIZE / 2 + 10}
        y={-LANDMARK_SIZE / 2 + 6}
        width={LANDMARK_SIZE - 20}
        height={LANDMARK_SIZE - 20}
      >
        <div className="flex items-center justify-center w-full h-full">
          <Icon className="w-6 h-6 text-gray-600" />
        </div>
      </foreignObject>

      {/* Label */}
      <text
        y={LANDMARK_SIZE / 2 + 14}
        textAnchor="middle"
        className="text-xs font-medium select-none pointer-events-none"
        fill="#374151"
      >
        {displayLabel}
      </text>
    </g>
  )
}

export { LANDMARK_SIZE }
