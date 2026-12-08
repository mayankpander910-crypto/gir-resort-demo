export function parseDateOnly(input: string): Date {
  const d = new Date(input + 'T00:00:00.000Z');
  if (Number.isNaN(d.getTime())) throw new Error('Invalid date');
  return d;
}
export function nightsBetween(checkIn: Date, checkOut: Date): number {
  const ms = checkOut.getTime() - checkIn.getTime();
  return Math.round(ms / 86400000);
}
export function eachNight(checkIn: Date, checkOut: Date): Date[] {
  const out: Date[] = [];
  const cur = new Date(checkIn);
  while (cur < checkOut) {
    out.push(new Date(cur));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return out;
}
export function todayUTC(): Date {
  const n = new Date();
  return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()));
}
