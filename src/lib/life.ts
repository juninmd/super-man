export const EXPECTED_YEARS = 80;

const DAY_MS = 86_400_000;

// Date-only inputs parse as UTC in `new Date(str)`, which shifts the day west of Greenwich.
export const parseLocalDate = (dateStr: string): Date | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day);
  const isSameDay = date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  return isSameDay ? date : null;
};

const shift = (date: Date, years: number, days = 0): Date => {
  const moved = new Date(date);
  moved.setFullYear(date.getFullYear() + years, date.getMonth(), date.getDate() + days);
  return moved;
};

// Counted on the UTC timeline so a daylight saving change never adds or drops a day.
const dayNumber = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;

const wholeWeeks = (from: Date, to: Date) => Math.floor((dayNumber(to) - dayNumber(from)) / 7);

export const lifeEnd = (birth: Date) => shift(birth, EXPECTED_YEARS);

/** Weeks in this life: 4174, not 80 × 52 = 4160, because a year is longer than 52 weeks. */
export const totalWeeks = (birth: Date) => wholeWeeks(birth, lifeEnd(birth));

export const weeksLived = (birth: Date, now: Date) =>
  Math.min(Math.max(wholeWeeks(birth, now), 0), totalWeeks(birth));

/** Time left in calendar years and days, or null once the end has passed. */
export const timeLeft = (birth: Date, now: Date) => {
  const end = lifeEnd(birth);
  if (now >= end) return null;

  let years = end.getFullYear() - now.getFullYear();
  if (shift(now, years) > end) years -= 1;

  let days = Math.round((end.getTime() - shift(now, years).getTime()) / DAY_MS);
  if (shift(now, years, days) > end) days -= 1;

  const rest = Math.floor((end.getTime() - shift(now, years, days).getTime()) / 1000);
  return { years, days, hours: Math.floor(rest / 3600), minutes: Math.floor((rest % 3600) / 60), seconds: rest % 60 };
};
