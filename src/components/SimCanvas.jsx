/**
 * SimCanvas: generic, parameterized interactive simulation renderer.
 *
 * <SimCanvas sim={{ type: 'projectile', params: { vx: 10, vy: 20 }, controls: [...] }} onOutput={fn} onInteract={fn} />
 *
 * onOutput receives the model's output (about 15 times a second while something changes).
 * onInteract fires whenever the learner drags, moves a slider, flips a toggle or taps a button,
 * which lets a lesson card hold back the equation until the picture has been explored.
 *
 * How it stays at 60fps on iPhone:
 *  - Simulation state lives in a mutable ref, never in React state. React only re-renders when a
 *    control (slider, toggle) changes a parameter.
 *  - requestAnimationFrame drives a fixed-timestep loop (dt = 1/120 s) with an accumulator, so the
 *    update is identical on 60Hz and 120Hz (ProMotion) screens. Drawing happens once per frame.
 *  - The canvas is sized for the device pixel ratio for crisp lines.
 *  - Pointer Events with touch-action: none, plus pointer capture, so dragging never scrolls the
 *    page or triggers pull-to-refresh, and a drag keeps tracking outside the canvas.
 *  - The loop pauses while the canvas is scrolled off screen.
 *
 * Simulation models live in src/subject/sims/ and are listed in src/subject/sims/index.js.
 */
import { useEffect, useRef, useState } from 'react'
import { SIMS } from '../subject/sims/index.js'
import Slider from './ui/Slider.jsx'

const FIXED_DT = 1 / 120
const MAX_STEPS_PER_FRAME = 10
const OUTPUT_INTERVAL = 1 / 15 // seconds between onOutput calls while something changes

export default function SimCanvas({ sim, onOutput, onInteract, caption }) {
  const model = SIMS[sim?.type]
  const controls = sim?.controls ?? []
  const aspect = sim?.aspect ?? model?.aspect ?? 1.3

  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const [params, setParams] = useState(() => ({ ...(model?.defaults ?? {}), ...(sim?.params ?? {}) }))
  const paramsRef = useRef(params)
  const [simState] = useState(() => (model ? model.init(params) : null))
  const viewRef = useRef({ w: 0, h: 0, dpr: 1, layout: {} })
  const pointerRef = useRef(null)
  const onOutputRef = useRef(onOutput)
  const onInteractRef = useRef(onInteract)

  useEffect(() => {
    onOutputRef.current = onOutput
    onInteractRef.current = onInteract
  }, [onOutput, onInteract])

  const interacted = () => onInteractRef.current?.()

  const emitOutput = () => {
    if (!model?.output || !onOutputRef.current) return
    onOutputRef.current(model.output(simState, paramsRef.current))
  }

  const relayout = () => {
    const v = viewRef.current
    if (v.w) v.layout = model.layout?.(v.w, v.h, paramsRef.current) ?? {}
  }

  // Size the canvas to its container and the screen's pixel density.
  useEffect(() => {
    if (!model) return
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    const resize = () => {
      const w = Math.round(wrap.clientWidth)
      if (!w) return
      const h = Math.round(Math.min(w / aspect, window.innerHeight * 0.55))
      const dpr = Math.min(window.devicePixelRatio || 1, 3)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      canvas.style.height = `${h}px`
      viewRef.current = { w, h, dpr, layout: model.layout?.(w, h, paramsRef.current) ?? {} }
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(wrap)
    emitOutput()
    return () => ro.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model, aspect])

  // Fixed-timestep simulation loop, decoupled from React rendering.
  useEffect(() => {
    if (!model) return
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let raf = 0
    let last = performance.now()
    let acc = 0
    let sinceOutput = 0
    let onScreen = true

    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      const v = viewRef.current
      let elapsed = (now - last) / 1000
      last = now
      if (!v.w || !onScreen) return
      if (elapsed > 0.1) elapsed = 0.1 // returning from background: do not fast-forward
      if (model.step) {
        acc += elapsed
        let n = 0
        while (acc >= FIXED_DT && n < MAX_STEPS_PER_FRAME) {
          model.step(simState, FIXED_DT, paramsRef.current)
          acc -= FIXED_DT
          n++
        }
        if (n === MAX_STEPS_PER_FRAME) acc = 0
      }
      ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0)
      model.draw(ctx, simState, paramsRef.current, v)

      sinceOutput += elapsed
      if (simState.changed && sinceOutput >= OUTPUT_INTERVAL) {
        simState.changed = false
        sinceOutput = 0
        emitOutput()
      }
    }
    raf = requestAnimationFrame(frame)

    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
    })
    io.observe(canvas)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model])

  if (!model) {
    return (
      <div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-200">
        Simulation "{sim?.type}" is not registered in src/subject/sims/index.js.
      </div>
    )
  }

  const toPoint = (e) => {
    const r = canvasRef.current.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  const onPointerDown = (e) => {
    if (pointerRef.current !== null) return // one finger at a time
    const grabbed = model.pointerDown?.(simState, toPoint(e), paramsRef.current, viewRef.current)
    if (grabbed) {
      pointerRef.current = e.pointerId
      e.currentTarget.setPointerCapture(e.pointerId)
      e.preventDefault()
    }
  }

  const onPointerMove = (e) => {
    if (e.pointerId !== pointerRef.current) return
    e.preventDefault()
    model.pointerMove?.(simState, toPoint(e), paramsRef.current, viewRef.current)
  }

  const onPointerEnd = (e) => {
    if (e.pointerId !== pointerRef.current) return
    pointerRef.current = null
    model.pointerUp?.(simState, toPoint(e), paramsRef.current, viewRef.current)
    emitOutput()
    interacted()
  }

  const setParam = (key, value) => {
    const next = { ...paramsRef.current, [key]: value }
    paramsRef.current = next
    setParams(next)
    relayout()
    emitOutput()
    interacted()
  }

  const runAction = (id) => {
    model.action?.(simState, id, paramsRef.current)
    emitOutput()
    interacted()
  }

  const sliders = controls.filter((c) => c.type === 'slider')
  const toggles = controls.filter((c) => c.type === 'toggle')
  const buttons = controls.filter((c) => c.type === 'button')

  return (
    <figure className="m-0">
      <div ref={wrapRef} className="overflow-hidden rounded-2xl border border-white/10 bg-ink-900">
        <canvas
          ref={canvasRef}
          className="block w-full select-none"
          style={{ touchAction: 'none' }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onContextMenu={(e) => e.preventDefault()}
          aria-label={caption ?? `${sim.type} simulation`}
          role="img"
        />
      </div>

      {(sliders.length > 0 || toggles.length > 0 || buttons.length > 0) && (
        <div className="mt-3 space-y-2">
          {sliders.map((c) => (
            <Slider
              key={c.param}
              label={c.label}
              value={params[c.param]}
              min={c.min}
              max={c.max}
              step={c.step ?? 1}
              format={c.format}
              unit={c.unit}
              onChange={(v) => setParam(c.param, v)}
            />
          ))}
          {toggles.map((c) => (
            <button
              key={c.param}
              type="button"
              onClick={() => setParam(c.param, !params[c.param])}
              className={`flex min-h-12 w-full items-center justify-between rounded-xl px-4 text-sm font-medium ${
                params[c.param] ? 'bg-accent-400/15 text-accent-200' : 'bg-ink-800 text-slate-300'
              }`}
            >
              {c.label}
              <span className="text-xs uppercase tracking-wide">{params[c.param] ? 'On' : 'Off'}</span>
            </button>
          ))}
          {buttons.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {buttons.map((c) => (
                <button
                  key={c.action}
                  type="button"
                  onClick={() => runAction(c.action)}
                  className={`min-h-12 flex-1 rounded-xl px-4 text-sm font-semibold active:scale-[0.98] ${
                    c.primary ? 'bg-accent-400 text-ink-950' : 'bg-ink-700 text-slate-100'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {caption && <figcaption className="mt-2 text-xs text-slate-400">{caption}</figcaption>}
    </figure>
  )
}
