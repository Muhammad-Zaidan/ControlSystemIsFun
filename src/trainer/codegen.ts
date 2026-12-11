import type { Lang } from '../i18n'
import type { ControllerConfig } from '../lib/sim/engine'
import type { PlantDef } from '../lib/sim/types'

const f = (v: number) => {
  if (!isFinite(v)) return '0.0f'
  const s = Math.abs(v) >= 1e4 || (Math.abs(v) < 1e-3 && v !== 0) ? v.toExponential(4) : (+v.toPrecision(5)).toString()
  return s.includes('.') || s.includes('e') ? s : s + '.0'
}

export type CodeLang = 'c' | 'st' | 'py'

export function generateCode(plant: PlantDef, cfg: ControllerConfig, lqrK: number[] | null, lang: Lang, target: CodeLang): string {
  const id = lang === 'id'
  const Ts = plant.Ts
  const { min, max } = plant.input
  const yUnit = plant.outputs[0].unit
  const uUnit = plant.input.unit
  const c = (idText: string, enText: string) => (id ? idText : enText)

  if (cfg.mode === 'pid' || cfg.mode === 'manual') {
    const { kp, ki, kd } = cfg.pid
    const N = cfg.pid.n ?? 10
    if (target === 'c')
      return `// ${c('PID diskrit untuk', 'Discrete PID for')} ${plant.id} — Ts = ${Ts * 1000} ms
// ${c('Jalankan pid_step() tepat setiap Ts (timer interrupt), bukan di loop bebas.', 'Call pid_step() exactly every Ts (timer interrupt), not in a free-running loop.')}
const float Kp = ${f(kp)}f, Ki = ${f(ki)}f, Kd = ${f(kd)}f;
const float N  = ${f(N)}f;          // ${c('filter turunan: Tf = Kd/(Kp*N)', 'derivative filter: Tf = Kd/(Kp*N)')}
const float Ts = ${f(Ts)}f;         // s
const float U_MIN = ${f(min)}f, U_MAX = ${f(max)}f;   // ${uUnit}

float integ = 0.0f, dterm = 0.0f, y_prev = 0.0f;

float pid_step(float r, float y) {          // r, y ${c('dalam', 'in')} ${yUnit}
  float e  = r - y;
  float P  = Kp * e;
  float Tf = (Kd > 0.0f && Kp > 0.0f) ? Kd / (Kp * N) : 0.0f;
${cfg.dOnMeasurement ? `  // ${c('D pada pengukuran (bukan galat) → tidak ada "derivative kick" saat setpoint melompat', 'D on measurement (not error) → no "derivative kick" on setpoint jumps')}
  dterm = (Tf / (Tf + Ts)) * dterm - (Kd / (Tf + Ts)) * (y - y_prev);` : `  static float e_prev = 0.0f;
  dterm = (Tf / (Tf + Ts)) * dterm + (Kd / (Tf + Ts)) * (e - e_prev);
  e_prev = e;`}
  y_prev = y;

  float i_next  = integ + Ki * Ts * e;
  float u_unsat = P + i_next + dterm;
${cfg.antiWindup ? `  // ${c('anti-windup (clamping): bekukan integral saat aktuator jenuh ke arah yang sama', 'anti-windup (clamping): freeze the integral while saturated in the same direction')}
  bool push_out = (u_unsat > U_MAX && e > 0) || (u_unsat < U_MIN && e < 0);
  if (!push_out) integ = i_next;` : `  integ = i_next;   // ${c('tanpa anti-windup', 'no anti-windup')}`}

  float u = P + integ + dterm;
  if (u > U_MAX) u = U_MAX;
  if (u < U_MIN) u = U_MIN;
  return u;
}

// ${c('Contoh pemakaian (Arduino/ESP32):', 'Example use (Arduino/ESP32):')}
// void onTimer() {               // ${c('dipicu setiap', 'fires every')} ${Ts * 1000} ms
//   float y = readSensor();      // ${c('baca sensor → satuan teknik', 'read sensor → engineering units')}
//   float u = pid_step(setpoint, y);
//   writeActuator(u);            // PWM / DAC
// }
`
    if (target === 'st')
      return `(* ${c('Blok fungsi PID — IEC 61131-3 Structured Text', 'PID function block — IEC 61131-3 Structured Text')} *)
(* ${c('Panggil di task siklik dengan periode', 'Call in a cyclic task with period')} T#${Ts * 1000}ms *)
FUNCTION_BLOCK FB_PID
VAR_INPUT
    SP, PV : REAL;           (* setpoint, process value [${yUnit}] *)
END_VAR
VAR_OUTPUT
    CV : REAL;               (* control value [${uUnit}] *)
END_VAR
VAR
    Kp : REAL := ${f(kp)}; Ki : REAL := ${f(ki)}; Kd : REAL := ${f(kd)};
    N  : REAL := ${f(N)};  Ts : REAL := ${f(Ts)};
    CV_MIN : REAL := ${f(min)}; CV_MAX : REAL := ${f(max)};
    I, D, PV_prev, E, P, Tf, Inext, U : REAL;
END_VAR

E := SP - PV;
P := Kp * E;
IF (Kd > 0.0) AND (Kp > 0.0) THEN Tf := Kd / (Kp * N); ELSE Tf := 0.0; END_IF;
D := (Tf / (Tf + Ts)) * D - (Kd / (Tf + Ts)) * (PV - PV_prev);
PV_prev := PV;
Inext := I + Ki * Ts * E;
U := P + Inext + D;
${cfg.antiWindup ? `IF NOT (((U > CV_MAX) AND (E > 0.0)) OR ((U < CV_MIN) AND (E < 0.0))) THEN
    I := Inext;   (* anti-windup *)
END_IF;` : 'I := Inext;'}
CV := LIMIT(CV_MIN, P + I + D, CV_MAX);
END_FUNCTION_BLOCK
`
    return `# ${c('PID diskrit (Python / MicroPython)', 'Discrete PID (Python / MicroPython)')}
class PID:
    def __init__(self, kp=${f(kp)}, ki=${f(ki)}, kd=${f(kd)}, n=${f(N)}, ts=${f(Ts)}, umin=${f(min)}, umax=${f(max)}):
        self.kp, self.ki, self.kd, self.n, self.ts = kp, ki, kd, n, ts
        self.umin, self.umax = umin, umax
        self.i = self.d = 0.0
        self.y_prev = None

    def step(self, r, y):
        e = r - y
        p = self.kp * e
        tf = self.kd / (self.kp * self.n) if self.kd > 0 and self.kp > 0 else 0.0
        if self.y_prev is not None:
            self.d = tf / (tf + self.ts) * self.d - self.kd / (tf + self.ts) * (y - self.y_prev)
        self.y_prev = y
        i_next = self.i + self.ki * self.ts * e
        u = p + i_next + self.d
        if not ((u > self.umax and e > 0) or (u < self.umin and e < 0)):
            self.i = i_next          # anti-windup
        return min(self.umax, max(self.umin, p + self.i + self.d))
`
  }

  if (cfg.mode === 'onoff') {
    const h = cfg.hyst
    if (target === 'st')
      return `(* ${c('Kendali on-off dengan histeresis', 'On-off control with hysteresis')} *)
IF PV < SP - ${f(h / 2)} THEN
    HEATER := TRUE;
ELSIF PV > SP + ${f(h / 2)} THEN
    HEATER := FALSE;
END_IF;   (* ${c('di dalam pita: pertahankan keadaan sebelumnya', 'inside the band: keep the previous state')} *)
CV := SEL(HEATER, ${f(Math.max(min, 0))}, ${f(max)});
`
    return `// ${c('Kendali on-off dengan histeresis', 'On-off control with hysteresis')} ${h} ${yUnit}
bool on = false;
float onoff_step(float r, float y) {
  if (y < r - ${f(h / 2)}f) on = true;
  else if (y > r + ${f(h / 2)}f) on = false;   // ${c('di dalam pita: tidak berubah', 'inside the band: unchanged')}
  return on ? ${f(max)}f : ${f(Math.max(min, 0))}f;
}
`
  }

  // LQR
  const K = lqrK ?? []
  const n = plant.nx
  if (target === 'st')
    return `(* ${c('Umpan balik keadaan (LQR) — u = u_ref − K (x − x_ref)', 'State feedback (LQR) — u = u_ref − K (x − x_ref)')} *)
VAR
    K : ARRAY[0..${n - 1}] OF REAL := [${K.map(f).join(', ')}];
    X, XREF : ARRAY[0..${n - 1}] OF REAL;   (* ${plant.stateLabels.join(', ')} *)
    i : INT; U : REAL;
END_VAR
U := UREF;
FOR i := 0 TO ${n - 1} DO
    U := U - K[i] * (X[i] - XREF[i]);
END_FOR;
CV := LIMIT(${f(min)}, U, ${f(max)});
`
  return `// ${c('Umpan balik keadaan diskrit (LQR), Ts =', 'Discrete state feedback (LQR), Ts =')} ${Ts * 1000} ms
// ${c('K dihitung offline dari persamaan Riccati diskrit untuk Q, R yang dipilih.', 'K is computed offline from the discrete Riccati equation for the chosen Q, R.')}
// ${c('State', 'State')}: x = [${plant.stateLabels.join(', ')}] (${c('satuan SI', 'SI units')})
const float K[${n}] = { ${K.map((v) => f(v) + 'f').join(', ')} };

float lqr_step(const float x[${n}], const float x_ref[${n}], float u_ref) {
  float u = u_ref;
  for (int i = 0; i < ${n}; i++) u -= K[i] * (x[i] - x_ref[i]);
  if (u > ${f(max)}f) u = ${f(max)}f;
  if (u < ${f(min)}f) u = ${f(min)}f;
  return u;
}
`
}
