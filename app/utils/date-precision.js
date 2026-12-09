import moment from 'moment';

export const PRECISION_FORMATS = {
  Year: 'YYYY',
  Month: 'YYYY-MM',
  Day: 'YYYY-MM-DD',
  Time: 'YYYY-MM-DDTHH:mm:ssZ',
};

const PRECISION_RANK = {
  Year: 0,
  Month: 1,
  Day: 2,
  Time: 3,
};

/**
 * Determine date precision ('Year' | 'Month' | 'Day' | 'Time') from a date value.
 * Recognizes ISO-8601 date-time strings with 'T' or space separator, with or
 * without seconds, fractional seconds, 'Z', or +/- timezone offsets.
 */
export function detectDatePrecision(date) {
  if (!date) {
    return 'Year';
  }

  const str = String(date).trim();

  if (/\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(str)) {
    return 'Time';
  }
  if (/\d{4}-\d{2}-\d{2}/.test(str)) {
    return 'Day';
  }
  if (/\d{4}-\d{2}/.test(str)) {
    return 'Month';
  }
  if (/\d{4}/.test(str)) {
    return 'Year';
  }

  return 'Time';
}

/**
 * Determine the precision for a start/end date range. When both endpoints are
 * strings, selects the higher precision so neither endpoint is truncated.
 */
export function detectDateRangePrecision(start, end) {
  if (typeof start === 'string' && typeof end === 'string' && start && end) {
    const startPrecision = detectDatePrecision(start);
    const endPrecision = detectDatePrecision(end);
    return PRECISION_RANK[endPrecision] > PRECISION_RANK[startPrecision]
      ? endPrecision
      : startPrecision;
  }

  return detectDatePrecision(start || end);
}

/**
 * Format an existing date value for a newly selected precision without
 * converting explicit timezone offsets or raw date-time strings to local time.
 */
export function formatDateForPrecision(date, precision) {
  if (!date) {
    return date;
  }

  const format = PRECISION_FORMATS[precision] || PRECISION_FORMATS.Time;

  if (
    precision === 'Time' &&
    typeof date === 'string' &&
    /\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(date.trim())
  ) {
    return date;
  }

  let parsed;
  if (date instanceof Date) {
    parsed = moment.utc(date);
  } else {
    const zoned = moment.parseZone(date, moment.ISO_8601, true);
    parsed = zoned.isValid() ? zoned : moment(date);
  }

  if (!parsed.isValid()) {
    return date;
  }

  return parsed.format(format);
}
