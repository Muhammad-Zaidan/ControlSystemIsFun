/** Minimal complex arithmetic used by the control toolbox. */
export interface C {
  re: number
  im: number
}

export const c = (re: number, im = 0): C => ({ re, im })
export const cadd = (a: C, b: C): C => ({ re: a.re + b.re, im: a.im + b.im })
export const csub = (a: C, b: C): C => ({ re: a.re - b.re, im: a.im - b.im })
export const cmul = (a: C, b: C): C => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
})
export const cdiv = (a: C, b: C): C => {
  const d = b.re * b.re + b.im * b.im
  return { re: (a.re * b.re + a.im * b.im) / d, im: (a.im * b.re - a.re * b.im) / d }
}
export const cabs = (a: C): number => Math.hypot(a.re, a.im)
export const carg = (a: C): number => Math.atan2(a.im, a.re)
export const cscale = (a: C, k: number): C => ({ re: a.re * k, im: a.im * k })
export const cexp = (a: C): C => {
  const m = Math.exp(a.re)
  return { re: m * Math.cos(a.im), im: m * Math.sin(a.im) }
}
export const cpolar = (r: number, th: number): C => ({ re: r * Math.cos(th), im: r * Math.sin(th) })

export function fmtC(z: C, digits = 3): string {
  const r = +z.re.toFixed(digits)
  const i = +Math.abs(z.im).toFixed(digits)
  if (Math.abs(z.im) < 10 ** -digits) return `${r}`
  return `${r} ${z.im >= 0 ? '+' : '−'} j${i}`
}
