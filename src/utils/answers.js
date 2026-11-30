/** Parses '4', '-2', '0.5', '3/4', '-1/2'. Returns NaN for anything else. */
export function parseAnswer(str) {
  const s = String(str ?? '').trim()
  if (!s || s === '-' || s === '.') return NaN
  if (s.includes('/')) {
    const [n, d] = s.split('/')
    const num = Number(n)
    const den = Number(d)
    return d === '' || den === 0 ? NaN : num / den
  }
  return Number(s)
}
