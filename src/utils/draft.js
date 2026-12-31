/**
 * draft.js: the place reached inside a multi-step question (picks, derivation moves, number
 * steps), kept in the session pointer as session.draft so closing the app loses none of it.
 *
 * It is an optional extra field: a version of the app that does not know it ignores it, and the
 * question then starts at its first step. A draft only applies to the exact question it was made
 * on, so it is dropped when an update changed that question.
 */
import { useEffect, useRef } from 'react'
import { hash } from './shuffle.js'

const signature = (step) => hash(JSON.stringify(step))

export const makeDraft = (step, questionIndex, flow) => ({ questionId: step.id, questionIndex, signature: signature(step), flow })

/** The saved place inside this question, or null when there is none that fits. */
export function readDraft(session, step) {
  const d = session?.draft
  if (!d?.flow || !step || d.questionId !== step.id || d.questionIndex !== session.questionIndex) return null
  return d.signature === signature(step) ? d.flow : null
}

/** Calls report(value) each time the value changes, and not for the value it starts with. */
export function useReport(value, report) {
  const text = JSON.stringify(value)
  const last = useRef(text)
  useEffect(() => {
    if (!report || text === last.current) return
    last.current = text
    report(JSON.parse(text))
  })
}
