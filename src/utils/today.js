/**
 * today.js: the current day for screens that show it. iOS keeps the app in memory for days and
 * brings back the old screen, so the day is checked again whenever the app comes to the front,
 * and at midnight while it is open.
 */
import { useEffect, useState } from 'react'
import { dayKey } from './storage.js'

/** Today as 'YYYY-MM-DD'. The component renders again when the day changes. */
export function useToday() {
  const [today, setToday] = useState(() => dayKey())
  useEffect(() => {
    let timer
    const check = () => {
      setToday(dayKey())
      clearTimeout(timer)
      timer = setTimeout(check, new Date().setHours(24, 0, 1, 0) - Date.now())
    }
    check()
    document.addEventListener('visibilitychange', check)
    window.addEventListener('pageshow', check)
    window.addEventListener('focus', check)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('pageshow', check)
      window.removeEventListener('focus', check)
    }
  }, [])
  return today
}
