// The direction of the home page film: where things are at each point of the scroll (0 to 1).
export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
export const range = (p: number, from: number, to: number) => clamp01((p - from) / (to - from));
export const smooth = (t: number) => t * t * (3 - 2 * t);

export interface Key { at: number; to: number[] }

// Values that glide from one key to the next, starting and arriving softly.
export function track(keys: Key[], p: number): number[] {
  const next = keys.findIndex((key) => p <= key.at);
  if (next === 0) return [...keys[0].to];
  if (next < 0) return [...keys[keys.length - 1].to];
  const a = keys[next - 1];
  const b = keys[next];
  const t = smooth(range(p, a.at, b.at));
  return a.to.map((value, index) => Math.round((value + (b.to[index] - value) * t) * 1e6) / 1e6);
}

export interface Times { leave: readonly [number, number]; back: readonly [number, number] }

// 1 when a piece sits on the sheet, 0 when it is off in space.
export const assembled = (p: number, { leave, back }: Times) =>
  1 - smooth(range(p, ...leave)) + smooth(range(p, ...back));

export const IMPACT = 0.88;

// 1 high above the sheet, 0 pressed on it.
export function stampHeight(p: number): number {
  if (p <= IMPACT) return 1 - range(p, 0.78, IMPACT) ** 3;
  return 0.55 * smooth(range(p, 0.9, 0.97));
}

export const imprinted = (p: number) => p >= IMPACT;

export const CHAPTERS = [0, 0.16, 0.4, 0.6, 0.78];
export const chapterAt = (p: number) => CHAPTERS.filter((start) => p >= start).length - 1;
