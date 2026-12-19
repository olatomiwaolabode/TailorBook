export function localDateTimeToUtc(value: string, timeZone: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;

  const [, yearText, monthText, dayText, hourText, minuteText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const targetWallTime = Date.UTC(year, month - 1, day, hour, minute);
  const normalized = new Date(targetWallTime);
  if (
    normalized.getUTCFullYear() !== year
    || normalized.getUTCMonth() !== month - 1
    || normalized.getUTCDate() !== day
    || hour > 23
    || minute > 59
  ) {
    return null;
  }

  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const getOffset = (timestamp: number) => {
    const parts = formatter.formatToParts(new Date(timestamp));
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    const localAsUtc = Date.UTC(
      Number(values.year),
      Number(values.month) - 1,
      Number(values.day),
      Number(values.hour),
      Number(values.minute),
      Number(values.second),
    );
    return localAsUtc - timestamp;
  };

  let timestamp = targetWallTime - getOffset(targetWallTime);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    timestamp = targetWallTime - getOffset(timestamp);
  }

  const parts = formatter.formatToParts(new Date(timestamp));
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  if (
    Number(values.year) !== year
    || Number(values.month) !== month
    || Number(values.day) !== day
    || Number(values.hour) !== hour
    || Number(values.minute) !== minute
  ) {
    return null;
  }
  return new Date(timestamp).toISOString();
}

export function localMonthStartToUtc(timeZone: string, now = new Date()): string {
  const dateParts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(dateParts.map((part) => [part.type, part.value]));
  const year = Number(values.year);
  const month = Number(values.month);
  const targetWallTime = Date.UTC(year, month - 1, 1);
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const getOffset = (timestamp: number) => {
    const parts = formatter.formatToParts(new Date(timestamp));
    const localParts = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return Date.UTC(
      Number(localParts.year),
      Number(localParts.month) - 1,
      Number(localParts.day),
      Number(localParts.hour),
      Number(localParts.minute),
      Number(localParts.second),
    ) - timestamp;
  };
  let timestamp = targetWallTime - getOffset(targetWallTime);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    timestamp = targetWallTime - getOffset(timestamp);
  }
  return new Date(timestamp).toISOString();
}
