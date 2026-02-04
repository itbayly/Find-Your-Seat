import { useState, useRef, useEffect } from 'react'

interface ColorPickerProps {
  label?: string
  value: string
  onChange: (color: string) => void
  presets?: string[]
}

const defaultPresets = [
  '#ffffff',
  '#f3f4f6',
  '#e5e7eb',
  '#3b82f6',
  '#2563eb',
  '#1d4ed8',
  '#14b8a6',
  '#0d9488',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
]

export function ColorPicker({
  label,
  value,
  onChange,
  presets = defaultPresets,
}: ColorPickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className="relative" ref={containerRef}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label}
        </label>
      )}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
      >
        <div
          className="w-6 h-6 rounded border border-gray-200"
          style={{ backgroundColor: value }}
        />
        <span className="text-sm text-gray-600 uppercase">{value}</span>
      </button>

      {isOpen && (
        <div className="absolute z-10 mt-2 p-3 bg-white rounded-lg shadow-lg border border-gray-200">
          <div className="grid grid-cols-6 gap-2 mb-3">
            {presets.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => {
                  onChange(color)
                  setIsOpen(false)
                }}
                className={`
                  w-8 h-8 rounded border-2 transition-transform hover:scale-110
                  ${value === color ? 'border-primary-500' : 'border-gray-200'}
                `}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              className="w-8 h-8 rounded cursor-pointer"
            />
            <input
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              className="flex-1 px-2 py-1 text-sm border border-gray-300 rounded"
              placeholder="#000000"
            />
          </div>
        </div>
      )}
    </div>
  )
}
