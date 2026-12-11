import { it, expect } from 'vitest'
import { missions, evaluate } from './missions'
import { plantById, defaultParams } from '../lib/sim/plants'
import { runScenario, defaultConfig, controlledIndex } from '../lib/sim/engine'

it('every mission is solvable (3 stars reachable or at least complete)', () => {
  for (const m of missions) {
    const pl = plantById(m.plant)
    const p = defaultParams(pl)
    const base = { ...defaultConfig(pl), mode: m.mode }
    let best = { stars: -1, cfg: '' }
    const g = [0, 0.25, 0.5, 1, 2, 4]
    if (m.mode === 'lqr') {
      for (const a of [1, 5, 20, 50, 100, 300, 1000]) for (const b of [10, 50, 200, 1000, 5000]) for (const r of [0.01, 0.1, 1]) {
        const cfg = { ...base, lqrWeights: [a, b], lqrR: r }
        const log = runScenario(pl, p, cfg, m.scenario)
        const e = evaluate(m, log, controlledIndex(pl, m.mode))
        if (e.stars > best.stars) best = { stars: e.stars, cfg: JSON.stringify([a, b, r]) }
      }
    } else {
      const d = pl.defaultPID
      for (const a of [0.25, 0.5, 1, 1.5, 2, 3, 5]) for (const b of g) for (const c of [0, 0.5, 1, 2, 3]) {
        const pid = {
          kp: d.kp * a,
          ki: m.knobs && !m.knobs.includes('ki') ? 0 : (d.ki || d.kp * 0.5) * b,
          kd: m.knobs && !m.knobs.includes('kd') ? 0 : (d.kd || d.kp * 0.05) * c,
          n: 10,
        }
        const log = runScenario(pl, p, { ...base, pid }, m.scenario)
        const e = evaluate(m, log, controlledIndex(pl, m.mode))
        if (e.stars > best.stars) best = { stars: e.stars, cfg: JSON.stringify(pid) }
        if (best.stars === 3) break
      }
    }
    console.log(m.id, 'best stars', best.stars, best.cfg)
    expect(best.stars).toBeGreaterThanOrEqual(1)
  }
}, 120000)
