export const clamp = (v: number): number => Math.max(0, Math.min(1, v))
/** 0 to 1 with a soft start and end. */
export const smooth = (v: number): number => { const u = clamp(v); return u * u * (3 - 2 * u) }
export const F = (v: number): string => v.toFixed(2)
const written = new WeakMap<Element, Record<string, string>>()
/** True when this value is new. Even writing the same value again makes a phone do work. */
function changed(n: Element, key: string, value: string): boolean {
  let was = written.get(n)
  if (!was) written.set(n, (was = {}))
  if (was[key] === value) return false
  was[key] = value
  return true
}
export const set = (n: Element, name: string, value: string | number): void => {
  if (changed(n, name, String(value))) n.setAttribute(name, String(value))
}
/** For whole sheets: CSS lets the phone slide or fade them without drawing them again. */
export const css = (n: Element, name: string, value: string | number): void => {
  if (changed(n, `css ${name}`, String(value))) (n as HTMLElement).style.setProperty(name, String(value))
}
/** Sets how visible a small part is, and takes it out of the drawing when it can't be seen. */
export const fade = (n: Element, value: number): void => {
  const v = F(value)
  set(n, 'opacity', v)
  set(n, 'display', Number(v) > 0 ? 'inline' : 'none')
}
