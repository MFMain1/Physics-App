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

/** The question sentence near the end of a prompt ("What is its escape speed, in m/s?"), or null when it asks no question. */
export function finalQuestion(prompt = '') {
  const parts = prompt.split(/(?<=[.?!])\s+(?=[A-Z(])/)
  let i = parts.length - 1
  while (i >= 0 && !parts[i].trim().endsWith('?')) i--
  // Keep any notes after the question, such as "Use π ≈ 3." or "(Positive means toward larger x.)"
  return i >= 0 ? parts.slice(i).join(' ').trim() : null
}
