import { describe, it, expect } from 'vitest'
import { plants, defaultParams } from './plants'
import { runScenario, defaultConfig, analyzeLoop, controlledIndex } from './engine'
import { stepInfo, margins } from '../control/analysis'
import { poles } from '../control/tf'

describe('plants with default tuning', () => {
  for (const pl of plants) {
    for (const mode of pl.modes.filter((m) => m === 'pid' || m === 'lqr')) {
      it(`${pl.id} / ${mode}`, () => {
        const p = defaultParams(pl)
        const cfg = { ...defaultConfig(pl), mode }
        const idx = controlledIndex(pl, mode)
        const sp = pl.fixedSetpoint?.[mode] ?? pl.setpoint.default
        const isPendPid = pl.id === 'pendulum' && mode === 'pid'
        const x0 = isPendPid ? [0, 0, 5 / 57.3, 0] : undefined
        const T = pl.window * 1.5
        const log = runScenario(pl, p, cfg, { sp, T, x0 })
        const y = log.y[idx]
        const info = stepInfo(log.t, y, { ref: sp })
        const a = analyzeLoop(pl, p, sp, cfg)
        const cl = a.T ? poles(a.T).map((z) => z.re) : []
        const m = mode === 'pid' ? margins(a.L) : null
        console.log(pl.id, mode, 'final', y[y.length - 1].toFixed(2), 'sp', sp, 'OS%', info.overshoot.toFixed(1), 'ts', info.settlingTime?.toFixed(2), 'maxRe', Math.max(...cl).toFixed(3), 'PM', m?.pm?.toFixed(1), 'GM', m?.gm?.toFixed(1), 'umax', Math.max(...log.u.map(Math.abs)).toFixed(2))
        expect(Math.max(...cl)).toBeLessThan(0)
        expect(Math.abs(y[y.length - 1] - sp)).toBeLessThan(Math.max(1, Math.abs(sp) * 0.05))
      })
    }
  }
})

describe('linear prediction agrees with nonlinear simulation for small steps', () => {
  for (const id of ['motor-position', 'mass-spring', 'motor-speed']) {
    it(id, async () => {
      const { step } = await import('../control/tf')
      const pl = plants.find((p) => p.id === id)!
      const p = defaultParams(pl)
      const cfg = defaultConfig(pl)
      // small step from rest (u = 0 at rest for these plants) so the actuator never saturates
      const sp = pl.setpoint.default * 0.1
      const y0 = 0
      const log = runScenario(pl, p, cfg, { y0, sp, T: pl.window })
      const nl = stepInfo(log.t, log.y[0], { ref: sp, y0 })
      const { T } = analyzeLoop(pl, p, sp, cfg)
      const r = step(T!, pl.window, 2000)
      const lin = stepInfo(r.t, r.y, { ref: 1, y0: 0 })
      expect(Math.abs(lin.overshoot - nl.overshoot)).toBeLessThan(3)
      expect(Math.abs(lin.final - 1)).toBeLessThan(0.02)
    })
  }
})
