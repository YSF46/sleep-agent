export function hmToMin(hm: string): number {
  const [h, m] = hm.split(":").map(Number);
  return h * 60 + m;
}

export function minToHM(mins: number): string {
  const m = ((mins % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return `${String(h).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

// Sleep duration in minutes, treating wake as next-day if < bedtime.
export function sleepDuration(bedtime: string, wake: string): number {
  const b = hmToMin(bedtime);
  const w = hmToMin(wake);
  return w >= b ? w - b : 1440 - b + w;
}

export function midSleep(bedtime: string, wake: string): number {
  const b = hmToMin(bedtime);
  const dur = sleepDuration(bedtime, wake);
  return (b + dur / 2) % 1440;
}

export function diffMinAbs(a: number, b: number): number {
  const d = Math.abs(a - b);
  return Math.min(d, 1440 - d);
}
