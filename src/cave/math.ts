export const clamp = (v: number): number => Math.max(0, Math.min(1, v))
/** 0 to 1 with a soft start and end. */
export const smooth = (v: number): number => { const u = clamp(v); return u * u * (3 - 2 * u) }
export const F = (v: number): string => v.toFixed(2)
export const set = (n: Element, name: string, value: string | number): void => n.setAttribute(name, String(value))
