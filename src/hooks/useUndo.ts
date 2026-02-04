import { useEffect, useCallback } from 'react'
import { useEventStore } from '@/stores'

export function useUndo() {
  const temporal = useEventStore.temporal

  const undo = useCallback(() => {
    temporal.getState().undo()
  }, [temporal])

  const redo = useCallback(() => {
    temporal.getState().redo()
  }, [temporal])

  const { pastStates, futureStates } = temporal.getState()
  const canUndo = pastStates.length > 0
  const canRedo = futureStates.length > 0

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0
      const cmdOrCtrl = isMac ? e.metaKey : e.ctrlKey

      if (cmdOrCtrl && e.key === 'z' && !e.shiftKey) {
        e.preventDefault()
        undo()
      } else if (
        (cmdOrCtrl && e.key === 'y') ||
        (cmdOrCtrl && e.shiftKey && e.key === 'z')
      ) {
        e.preventDefault()
        redo()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [undo, redo])

  return { undo, redo, canUndo, canRedo }
}
