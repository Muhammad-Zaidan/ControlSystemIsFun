import { useCallback, useEffect, useRef, useState } from 'react'
import { Simulation, type ControllerConfig } from '../lib/sim/engine'
import type { Params, PlantDef } from '../lib/sim/types'
import type { L } from '../i18n'

export interface SimControls {
  sim: Simulation
  frame: number
  running: boolean
  setRunning: (v: boolean) => void
  reset: () => void
  pulse: () => void
  lastEvent: { msg: L; key: number } | null
}

function initialState(plant: PlantDef): number[] | undefined {
  // the pendulum starts slightly tilted so that "doing nothing" visibly fails
  if (plant.id === 'pendulum') return [0, 0, 3 / 57.2958, 0]
  return undefined
}

export function useSimulation(opts: {
  plant: PlantDef
  params: Params
  cfg: ControllerConfig
  sp: number
  d: number
  noise: number
  speed: number
  resetKey: number
}): SimControls {
  const { plant, params, cfg, sp, d, noise, speed } = opts
  const make = () => new Simulation(plant, params, cfg, { sp, x0: initialState(plant) })
  const simRef = useRef<Simulation>(null as unknown as Simulation)
  if (!simRef.current) simRef.current = make()
  const [frame, setFrame] = useState(0)
  const [running, setRunning] = useState(false)
  const [lastEvent, setLastEvent] = useState<{ msg: L; key: number } | null>(null)
  const evCount = useRef(0)

  const reset = useCallback(() => {
    simRef.current = make()
    evCount.current = 0
    setLastEvent(null)
    setFrame((f) => f + 1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plant, params, cfg, sp])

  // new plant or explicit reset -> fresh simulation
  useEffect(() => {
    reset()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plant.id, opts.resetKey])

  useEffect(() => {
    simRef.current.setParams(params)
  }, [params])
  useEffect(() => {
    simRef.current.configure(cfg)
  }, [cfg])
  useEffect(() => {
    simRef.current.setSetpoint(sp)
  }, [sp])
  useEffect(() => {
    simRef.current.dConst = d
  }, [d])
  useEffect(() => {
    simRef.current.noise = noise
  }, [noise])

  const speedRef = useRef(speed)
  speedRef.current = speed

  useEffect(() => {
    if (!running) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const sim = simRef.current
      sim.advance(dt * speedRef.current)
      if (sim.events.length > evCount.current) {
        const ev = sim.events[sim.events.length - 1]
        evCount.current = sim.events.length
        setLastEvent({ msg: ev.msg, key: evCount.current })
      }
      setFrame((f) => f + 1)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    const onVis = () => {
      if (document.hidden) setRunning(false)
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [running])

  const pulse = useCallback(() => {
    simRef.current.pulse(plant.category === 'process' ? 0.05 * plant.window : 0.15)
    if (!running) setRunning(true)
  }, [plant, running])

  return { sim: simRef.current, frame, running, setRunning, reset, pulse, lastEvent }
}
