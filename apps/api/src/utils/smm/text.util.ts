/** Fills {{placeholder}} tokens; unknown tokens are removed. */
export function renderTemplate(template: string, variables: Record<string, string>): string {
  return template
    .replace(/\{\{\s*(\w+)\s*\}\}/g, (_match, key: string) => variables[key] ?? '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function truncateWords(text: string, maxChars: number, suffix = '…'): string {
  const trimmed = text.trim();
  if (trimmed.length <= maxChars) return trimmed;
  const cut = trimmed.slice(0, maxChars - suffix.length);
  const lastSpace = cut.lastIndexOf(' ');
  return (lastSpace > maxChars * 0.5 ? cut.slice(0, lastSpace) : cut) + suffix;
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

function timeZoneOffsetMinutes(utcMs: number, timeZone: string): number {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const parts = Object.fromEntries(formatter.formatToParts(new Date(utcMs)).map((part) => [part.type, part.value]));
  const asUtc = Date.UTC(
    Number(parts['year']),
    Number(parts['month']) - 1,
    Number(parts['day']),
    Number(parts['hour']) % 24,
    Number(parts['minute']),
    Number(parts['second'])
  );
  return (asUtc - utcMs) / 60_000;
}

/** Next occurrence of "HH:mm" wall-clock time in `timeZone`, as a UTC instant. */
export function nextOccurrenceOfTime(timeOfDay: string, timeZone: string): Date {
  const match = /^(\d{2}):(\d{2})$/.exec(timeOfDay);
  if (!match) return addMinutes(new Date(), 1);
  const hour = Number(match[1]);
  const minute = Number(match[2]);

  let zone = timeZone;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
  } catch {
    zone = 'UTC';
  }

  const now = new Date();
  const dayFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' });

  for (let addDays = 0; addDays <= 1; addDays++) {
    const dayParts = dayFormatter.format(new Date(now.getTime() + addDays * 86_400_000)).split('-').map(Number);
    const [year, month, day] = dayParts as [number, number, number];

    // Converge on the UTC instant whose wall clock in `zone` is y-m-d hh:mm.
    let guess = Date.UTC(year, month - 1, day, hour, minute);
    for (let i = 0; i < 3; i++) {
      const offset = timeZoneOffsetMinutes(guess, zone);
      const corrected = Date.UTC(year, month - 1, day, hour, minute) - offset * 60_000;
      if (corrected === guess) break;
      guess = corrected;
    }

    if (guess > now.getTime() + 30_000) return new Date(guess);
  }

  return addMinutes(now, 1);
}
