import { useState, useEffect, useRef } from 'react'

export function useExamTimer({ totalMinutes, onTimeUp }) {
  const totalSeconds = totalMinutes * 60
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds)
  const [isRunning, setIsRunning] = useState(true)
  const intervalRef = useRef(null)

  useEffect(() => {
    if (!isRunning) return

    intervalRef.current = setInterval(() => {
      setSecondsLeft(prev => {
        if (prev <= 1) {
          clearInterval(intervalRef.current)
          setIsRunning(false)
          onTimeUp?.()
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(intervalRef.current)
  }, [isRunning, onTimeUp])

  function stop() {
    clearInterval(intervalRef.current)
    setIsRunning(false)
  }

  const minutes = Math.floor(secondsLeft / 60)
  const seconds = secondsLeft % 60
  const formatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  const percentLeft = (secondsLeft / totalSeconds) * 100
  const urgency = secondsLeft <= 60 ? 'danger' : secondsLeft <= 300 ? 'warning' : 'normal'

  return { secondsLeft, formatted, percentLeft, urgency, stop }
}
