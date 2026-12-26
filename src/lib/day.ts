/** Local calendar day. `toISOString()` is UTC and would flip the day hours early west of Greenwich. */
export const localDateKey = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** Milliseconds until the next local midnight, also right on days with a daylight saving change. */
export const msUntilNextDay = (now = new Date()) =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime();
