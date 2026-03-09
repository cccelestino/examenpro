import { useEffect, useRef, useState, useCallback } from 'react'

/**
 * useAntiCheat — detects suspicious behavior during exam sessions
 * 
 * Detected events:
 * - visibilitychange (tab switching)
 * - blur (window minimize or focus loss)
 * - keydown (DevTools shortcuts)
 * - resize (screen split)
 * - copy / cut (text copying)
 * 
 * Progression: warning → infraction → exam terminated
 */
export function useAntiCheat({ onInfraction, onTerminate, enabled = true }) {
  const [violations, setViolations] = useState(0)
  const [warning, setWarning] = useState(null) // { message, type }
  const violationsRef = useRef(0)
  const lastEventRef = useRef(0)

  const THROTTLE_MS = 2000 // Avoid multiple events firing simultaneously

  const handleViolation = useCallback((type, message) => {
    if (!enabled) return

    const now = Date.now()
    if (now - lastEventRef.current < THROTTLE_MS) return
    lastEventRef.current = now

    violationsRef.current += 1
    const count = violationsRef.current
    setViolations(count)

    if (count === 1) {
      setWarning({ message, type, level: 'warning' })
    } else if (count === 2) {
      setWarning({ message, type, level: 'infraction' })
      onInfraction?.(count, type)
    } else if (count >= 3) {
      setWarning({ message, type, level: 'terminate' })
      onInfraction?.(count, type)
      setTimeout(() => onTerminate?.('max_violations'), 1500)
    }
  }, [enabled, onInfraction, onTerminate])

  useEffect(() => {
    if (!enabled) return

    // Tab switch / visibility change
    const handleVisibilityChange = () => {
      if (document.hidden) {
        handleViolation('tab_switch', 'Se detectó un cambio de pestaña o minimización del navegador.')
      }
    }

    // Window blur (focus lost)
    const handleBlur = () => {
      handleViolation('window_blur', 'Se detectó que la ventana perdió el foco.')
    }

    // DevTools shortcuts
    const handleKeyDown = (e) => {
      const devtoolsKeys = [
        e.key === 'F12',
        e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C'),
        e.ctrlKey && e.key === 'U', // View source
        e.metaKey && e.altKey && e.key === 'I', // Mac devtools
      ]
      if (devtoolsKeys.some(Boolean)) {
        e.preventDefault()
        handleViolation('devtools', 'Se detectó un intento de abrir las herramientas de desarrollo.')
      }

      // Print screen
      if (e.key === 'PrintScreen') {
        e.preventDefault()
        handleViolation('screenshot', 'Se detectó un intento de captura de pantalla.')
      }
    }

    // Text copy/cut
    const handleCopy = (e) => {
      e.preventDefault()
      handleViolation('copy', 'Se detectó un intento de copiar texto del examen.')
    }
    const handleCut = (e) => {
      e.preventDefault()
      handleViolation('cut', 'Se detectó un intento de cortar texto del examen.')
    }

    // Resize (split screen detection)
    let resizeTimer
    const initialWidth = window.innerWidth
    const handleResize = () => {
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => {
        const widthDiff = Math.abs(window.innerWidth - initialWidth)
        if (widthDiff > 200) {
          handleViolation('resize', 'Se detectó un cambio sospechoso en el tamaño de la ventana (posible pantalla dividida).')
        }
      }, 500)
    }

    // Context menu (right click)
    const handleContextMenu = (e) => {
      e.preventDefault()
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('blur', handleBlur)
    window.addEventListener('keydown', handleKeyDown)
    document.addEventListener('copy', handleCopy)
    document.addEventListener('cut', handleCut)
    window.addEventListener('resize', handleResize)
    document.addEventListener('contextmenu', handleContextMenu)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('blur', handleBlur)
      window.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('copy', handleCopy)
      document.removeEventListener('cut', handleCut)
      window.removeEventListener('resize', handleResize)
      document.removeEventListener('contextmenu', handleContextMenu)
      clearTimeout(resizeTimer)
    }
  }, [enabled, handleViolation])

  function dismissWarning() {
    if (warning?.level !== 'terminate') setWarning(null)
  }

  return { violations, warning, dismissWarning }
}
