import { useCallback, useRef } from 'react'
import { ReactZoomPanPinchRef } from 'react-zoom-pan-pinch'
import { Position } from '@/types'

interface UseZoomAnimationOptions {
  zoomLevel?: number
  duration?: number
}

export function useZoomAnimation(options: UseZoomAnimationOptions = {}) {
  const { zoomLevel = 2.5, duration = 1500 } = options
  const transformRef = useRef<ReactZoomPanPinchRef | null>(null)

  const setTransformRef = useCallback((ref: ReactZoomPanPinchRef | null) => {
    transformRef.current = ref
  }, [])

  const zoomToPosition = useCallback(
    (position: Position, viewportWidth: number, viewportHeight: number) => {
      if (!transformRef.current) return

      const targetX = -position.x * zoomLevel + viewportWidth / 2
      const targetY = -position.y * zoomLevel + viewportHeight / 2

      transformRef.current.setTransform(targetX, targetY, zoomLevel, duration, 'easeInOutCubic')
    },
    [zoomLevel, duration]
  )

  const resetZoom = useCallback(() => {
    if (!transformRef.current) return
    transformRef.current.resetTransform(500)
  }, [])

  const zoomIn = useCallback(() => {
    if (!transformRef.current) return
    transformRef.current.zoomIn(0.5, 300)
  }, [])

  const zoomOut = useCallback(() => {
    if (!transformRef.current) return
    transformRef.current.zoomOut(0.5, 300)
  }, [])

  return {
    transformRef,
    setTransformRef,
    zoomToPosition,
    resetZoom,
    zoomIn,
    zoomOut,
  }
}
