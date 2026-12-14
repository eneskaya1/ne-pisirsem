/**
 * Offline imsak / iftar times from the sun's position (NOAA solar equations), calibrated to the
 * Diyanet calendar. Türkiye has used a fixed UTC+3 all year since 2016, so no time-zone database
 * is needed. See DECISIONS.md #27.
 */

const RAD = Math.PI / 180;
const sin = (d: number) => Math.sin(d * RAD);
const cos = (d: number) => Math.cos(d * RAD);

/** Türkiye's offset from UTC, in minutes. */
export const TR_UTC_OFFSET_MIN = 180;

/**
 * Diyanet's adjustments ("temkin"), in minutes, found by comparing its published tables with the
 * astronomical events: akşam is sunset + 7. Imsak uses the sun 18° below the horizon.
 */
export const TEMKIN = { aksam: 7, imsak: 0 } as const;
export const IMSAK_ANGLE = -18;
/** Apparent sunset: the sun's upper edge on the horizon, with refraction. */
const SUNSET_ANGLE = -0.833;

/** Sun declination (degrees) and equation of time (minutes) at a UTC instant. */
function solar(ms: number): { decl: number; eqTime: number } {
  const T = (ms / 86400000 + 2440587.5 - 2451545) / 36525;
  const L0 = (280.46646 + T * (36000.76983 + T * 0.0003032)) % 360;
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const C =
    sin(M) * (1.914602 - T * (0.004817 + 0.000014 * T)) +
    sin(2 * M) * (0.019993 - 0.000101 * T) +
    sin(3 * M) * 0.000289;
  const omega = 125.04 - 1934.136 * T;
  const lambda = L0 + C - 0.00569 - 0.00478 * sin(omega);
  const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
  const eps = eps0 + 0.00256 * cos(omega);
  const decl = Math.asin(sin(eps) * sin(lambda)) / RAD;
  const y = Math.tan((eps / 2) * RAD) ** 2;
  const eqTime =
    4 *
    ((y * sin(2 * L0) -
      2 * e * sin(M) +
      4 * e * y * sin(M) * cos(2 * L0) -
      0.5 * y * y * sin(4 * L0) -
      1.25 * e * e * sin(2 * M)) /
      RAD);
  return { decl, eqTime };
}

/**
 * Minutes after UTC midnight of the given UTC date when the sun crosses `altitude` (degrees),
 * in the morning or evening. `null` if it never does that day (polar latitudes).
 */
function sunCrossing(
  utcMidnight: number,
  lat: number,
  lon: number,
  altitude: number,
  morning: boolean,
): number | null {
  let minutes = morning ? 360 - 4 * lon : 1080 - 4 * lon;
  for (let i = 0; i < 3; i++) {
    const { decl, eqTime } = solar(utcMidnight + minutes * 60000);
    const cosH = (sin(altitude) - sin(lat) * sin(decl)) / (cos(lat) * cos(decl));
    if (cosH < -1 || cosH > 1) return null;
    const H = Math.acos(cosH) / RAD;
    const noon = 720 - 4 * lon - eqTime;
    minutes = morning ? noon - 4 * H : noon + 4 * H;
  }
  return minutes;
}

export interface FastTimes {
  /** Local date key, YYYY-MM-DD (Türkiye time). */
  date: string;
  /** Start of the fast (sahur ends), epoch ms. */
  imsak: number;
  /** End of the fast, epoch ms. */
  iftar: number;
}

/** Türkiye-local calendar date of an instant, as [year, month 1–12, day]. */
export function trDate(ms: number): [number, number, number] {
  const d = new Date(ms + TR_UTC_OFFSET_MIN * 60000);
  return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()];
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Imsak and iftar for a Türkiye-local date at a place, rounded to the minute like the calendar. */
export function fastTimes(
  [y, m, d]: [number, number, number],
  lat: number,
  lon: number,
): FastTimes | null {
  const utcMidnight = Date.UTC(y, m - 1, d);
  const imsak = sunCrossing(utcMidnight, lat, lon, IMSAK_ANGLE, true);
  const sunset = sunCrossing(utcMidnight, lat, lon, SUNSET_ANGLE, false);
  if (imsak === null || sunset === null) return null;
  const toMs = (min: number) => utcMidnight + Math.round(min) * 60000;
  return {
    date: `${y}-${pad(m)}-${pad(d)}`,
    imsak: toMs(imsak - TEMKIN.imsak),
    iftar: toMs(sunset + TEMKIN.aksam),
  };
}

/** "HH:MM" in Türkiye time. */
export function trClock(ms: number): string {
  const d = new Date(ms + TR_UTC_OFFSET_MIN * 60000);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
