/**
 * Pure-JavaScript KP chart engine.
 *
 * A line-for-line port of server/swiss_chart_generator_kp.py that needs no
 * Python and no native modules, so it runs on Netlify Functions (and anywhere
 * else Node runs). Planet positions come from astronomy-engine; Placidus cusps,
 * the KP-Newcomb ayanamsa, lord chains, significators and the Vimshottari Dasa
 * schedule follow the Python implementation exactly, and the returned JSON has
 * the same shape the UI already consumes.
 */
import type * as AstronomyNS from "astronomy-engine";
// Vendored CommonJS build of astronomy-engine: its package ESM build ships as
// .js without "type": "module", which Node on Netlify Functions can't load.
import * as AstronomyCjs from "./vendor/astronomy-engine.cjs";

const Astronomy = ((AstronomyCjs as any).default ?? AstronomyCjs) as typeof AstronomyNS;
type AstroTime = AstronomyNS.AstroTime;
type Body = AstronomyNS.Body;

const NAK_LENGTH = 360 / 27;
const VIMSHOTTARI_DASA: Record<string, number> = {
  Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7,
  Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17,
};
const DASA_SEQUENCE = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"];
const TOTAL_DASA_YEARS = 120;

const SIGN_NAMES = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];

const RASI_LORDS: Record<string, string> = {
  Aries: "Mars", Taurus: "Venus", Gemini: "Mercury", Cancer: "Moon",
  Leo: "Sun", Virgo: "Mercury", Libra: "Venus", Scorpio: "Mars",
  Sagittarius: "Jupiter", Capricorn: "Saturn", Aquarius: "Saturn", Pisces: "Jupiter",
};

const NAKSHATRAS: [string, string][] = [
  ["Ashwini", "Ketu"], ["Bharani", "Venus"], ["Krittika", "Sun"], ["Rohini", "Moon"],
  ["Mrigashira", "Mars"], ["Ardra", "Rahu"], ["Punarvasu", "Jupiter"], ["Pushya", "Saturn"],
  ["Ashlesha", "Mercury"], ["Magha", "Ketu"], ["Purva Phalguni", "Venus"], ["Uttara Phalguni", "Sun"],
  ["Hasta", "Moon"], ["Chitra", "Mars"], ["Swati", "Rahu"], ["Vishakha", "Jupiter"],
  ["Anuradha", "Saturn"], ["Jyeshtha", "Mercury"], ["Mula", "Ketu"], ["Purva Ashadha", "Venus"],
  ["Uttara Ashadha", "Sun"], ["Shravana", "Moon"], ["Dhanishta", "Mars"], ["Shatabhisha", "Rahu"],
  ["Purva Bhadrapada", "Jupiter"], ["Uttara Bhadrapada", "Saturn"], ["Revati", "Mercury"],
];

const PLANET_ORDER = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Rahu", "Ketu"];

// KP day lords by weekday (0 = Sunday). The astrological day runs sunrise-to-sunrise,
// so a birth before sunrise belongs to the previous weekday.
const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAY_LORDS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
const BODIES: Record<string, Body> = {
  Sun: Astronomy.Body.Sun, Moon: Astronomy.Body.Moon, Mercury: Astronomy.Body.Mercury,
  Venus: Astronomy.Body.Venus, Mars: Astronomy.Body.Mars, Jupiter: Astronomy.Body.Jupiter,
  Saturn: Astronomy.Body.Saturn,
};

const DEG = Math.PI / 180;
const norm = (x: number) => ((x % 360) + 360) % 360;
const sind = (x: number) => Math.sin(x * DEG);
const cosd = (x: number) => Math.cos(x * DEG);
const tand = (x: number) => Math.tan(x * DEG);
const atan2d = (y: number, x: number) => Math.atan2(y, x) / DEG;

function toDmsStr(deg: number): string {
  const d = Math.trunc(deg);
  const m = Math.trunc((deg - d) * 60);
  const s = Math.trunc(((deg - d) * 60 - m) * 60);
  return `${d}° ${m}' ${s}"`;
}

const SUB_DIVISIONS: Record<string, number> = Object.fromEntries(
  DASA_SEQUENCE.map((p) => [p, (VIMSHOTTARI_DASA[p] / TOTAL_DASA_YEARS) * NAK_LENGTH]),
);

/** Find which lord of the Vimshottari sequence (starting at `startLord`) owns `pos` within `span`. */
function chainLord(startLord: string, pos: number, span: number): { lord: string; offset: number; span: number } {
  const startIdx = DASA_SEQUENCE.indexOf(startLord);
  let cumulative = 0;
  for (let i = 0; i < 9; i++) {
    const lord = DASA_SEQUENCE[(startIdx + i) % 9];
    const part = (VIMSHOTTARI_DASA[lord] / TOTAL_DASA_YEARS) * span;
    if (pos < cumulative + part || i === 8) return { lord, offset: pos - cumulative, span: part };
    cumulative += part;
  }
  throw new Error("unreachable");
}

export function getLordInfo(longitude: number) {
  longitude = norm(longitude);
  const signIdx = Math.floor(longitude / 30);
  const sign = SIGN_NAMES[signIdx];
  const nakIdx = Math.floor(longitude / NAK_LENGTH);
  const [nakshatra, starLord] = NAKSHATRAS[nakIdx];
  const nakStart = nakIdx * NAK_LENGTH;
  const degInNak = longitude - nakStart;

  const sub = chainLord(starLord, degInNak, NAK_LENGTH);
  const subSub = chainLord(sub.lord, sub.offset, sub.span);
  const subSubSub = chainLord(subSub.lord, subSub.offset, subSub.span);
  const subSubSubSub = chainLord(subSubSub.lord, subSubSub.offset, subSubSub.span);

  return {
    sign,
    signLord: RASI_LORDS[sign],
    nakshatra,
    padham: Math.floor(degInNak / (NAK_LENGTH / 4)) + 1,
    starLord,
    subLord: sub.lord,
    subSubLord: subSub.lord,
    subSubSubLord: subSubSub.lord,
    subSubSubSubLord: subSubSubSub.lord,
  };
}

// ---------- dates ----------
const DAY_MS = 86400000;
const fmtDate = (ms: number) => new Date(ms).toISOString().slice(0, 10);

function calculateFullDasa(moonLong: number, birthMs: number) {
  const nakIdx = Math.floor(moonLong / NAK_LENGTH);
  const starLord = NAKSHATRAS[nakIdx][1];
  const balanceFraction = (NAK_LENGTH - (moonLong - nakIdx * NAK_LENGTH)) / NAK_LENGTH;
  const startIdx = DASA_SEQUENCE.indexOf(starLord);
  const firstLordYears = VIMSHOTTARI_DASA[starLord];

  let cursor = birthMs - firstLordYears * (1 - balanceFraction) * 365.25 * DAY_MS;
  const fullSystem = [];
  for (let i = 0; i < 9; i++) {
    const dasaLord = DASA_SEQUENCE[(startIdx + i) % 9];
    const dasaYears = VIMSHOTTARI_DASA[dasaLord];
    const dasaStart = cursor;
    const dasaEnd = dasaStart + dasaYears * 365.25 * DAY_MS;

    const bhuktis = [];
    let bCursor = dasaStart;
    const bStart = DASA_SEQUENCE.indexOf(dasaLord);
    for (let j = 0; j < 9; j++) {
      const bhuktiLord = DASA_SEQUENCE[(bStart + j) % 9];
      const subYears = (dasaYears * VIMSHOTTARI_DASA[bhuktiLord]) / 120;
      const subEnd = bCursor + subYears * 365.25 * DAY_MS;

      const anthras = [];
      let aCursor = bCursor;
      const aStart = DASA_SEQUENCE.indexOf(bhuktiLord);
      for (let k = 0; k < 9; k++) {
        const anthraLord = DASA_SEQUENCE[(aStart + k) % 9];
        const aEnd = aCursor + ((subYears * VIMSHOTTARI_DASA[anthraLord]) / 120) * 365.25 * DAY_MS;
        anthras.push({ lord: anthraLord, start: fmtDate(aCursor), end: fmtDate(aEnd) });
        aCursor = aEnd;
      }
      bhuktis.push({ lord: bhuktiLord, start: fmtDate(bCursor), end: fmtDate(subEnd), anthras });
      bCursor = subEnd;
    }
    fullSystem.push({ lord: dasaLord, start: fmtDate(dasaStart), end: fmtDate(dasaEnd), bhuktis });
    cursor = dasaEnd;
  }

  return {
    currentDasa: starLord,
    balanceYears: Math.round(balanceFraction * firstLordYears * 100) / 100,
    dasaEndDate: fmtDate(birthMs + balanceFraction * firstLordYears * 365.25 * DAY_MS),
    fullSystem,
  };
}

// ---------- astronomy ----------
function parseDate(birthDate: string): [number, number, number] {
  if (birthDate.includes("-")) {
    const [y, m, d] = birthDate.split("-").map(Number);
    return [y, m, d];
  }
  if (birthDate.includes("/")) {
    const [d, m, y] = birthDate.split("/").map(Number);
    return [y, m, d];
  }
  if (/^\d{8}$/.test(birthDate)) {
    if (birthDate.startsWith("19") || birthDate.startsWith("20")) {
      return [+birthDate.slice(0, 4), +birthDate.slice(4, 6), +birthDate.slice(6)];
    }
    return [+birthDate.slice(4), +birthDate.slice(2, 4), +birthDate.slice(0, 2)];
  }
  throw new Error(`Unknown date format: ${birthDate}`);
}

function parseTime(birthTime: string): [number, number, number] {
  const parts = String(birthTime).split(":").map(Number);
  if (parts.length === 3) return [parts[0], parts[1], parts[2]];
  if (parts.length === 2) return [parts[0], parts[1], 0];
  return [12, 0, 0];
}

/** True obliquity of the ecliptic and nutation in longitude, degrees. */
function obliquityAndNutation(t: AstroTime) {
  const tilt = Astronomy.e_tilt(t);
  return { eps: tilt.tobl, dpsi: tilt.dpsi / 3600 };
}

/** Apparent geocentric tropical longitude (true ecliptic of date). */
function tropicalLongitude(body: Body, t: AstroTime): number {
  if (body === Astronomy.Body.Sun) return Astronomy.SunPosition(t).elon;
  if (body === Astronomy.Body.Moon) return Astronomy.EclipticGeoMoon(t).lon;
  const vec = Astronomy.GeoVector(body, t, true);
  return Astronomy.Ecliptic(vec).elon;
}

/** Mean lunar node (Swiss Ephemeris SE_MEAN_NODE equivalent), tropical of date incl. nutation. */
function meanNode(t: AstroTime, dpsi: number): number {
  const T = t.tt / 36525;
  const omega = 125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + (T * T * T) / 467441 - (T * T * T * T) / 60616000;
  return norm(omega + dpsi);
}

/** Placidus cusps (tropical), Swiss-Ephemeris compatible. Returns 12 longitudes. */
function placidusCusps(ramc: number, eps: number, lat: number): number[] {
  const asc = norm(atan2d(cosd(ramc), -(sind(ramc) * cosd(eps) + tand(lat) * sind(eps))));
  const mc = norm(atan2d(sind(ramc), cosd(ramc) * cosd(eps)));

  // Placidus intermediate cusp: iterate on the semi-arc fraction.
  const cusp = (offset: number, frac: number, above: boolean) => {
    let ra = norm(ramc + offset);
    for (let i = 0; i < 100; i++) {
      const lon = norm(atan2d(sind(ra), cosd(ra) * cosd(eps)));
      const decl = Math.asin(sind(eps) * sind(lon)) / DEG;
      let x = tand(lat) * tand(decl);
      x = Math.max(-1, Math.min(1, x));
      const ad = Math.asin(x) / DEG; // ascensional difference
      let target: number;
      if (above) {
        // houses 11 & 12: RA = RAMC + frac*(90+AD)
        target = norm(ramc + frac * (90 + ad));
      } else {
        // houses 2 & 3: RA = RAMC + 180 - frac*(90-AD)
        target = norm(ramc + 180 - frac * (90 - ad));
      }
      if (Math.abs(((target - ra + 540) % 360) - 180) < 1e-9) { ra = target; break; }
      ra = target;
    }
    return norm(atan2d(sind(ra), cosd(ra) * cosd(eps)));
  };

  const h11 = cusp(30, 1 / 3, true);
  const h12 = cusp(60, 2 / 3, true);
  const h2 = cusp(120, 2 / 3, false);
  const h3 = cusp(150, 1 / 3, false);

  const c = [asc, h2, h3, norm(mc + 180), norm(h11 + 180), norm(h12 + 180),
    norm(asc + 180), norm(h2 + 180), norm(h3 + 180), mc, h11, h12];
  return c;
}

export function kpAyanamsa(jdUt: number): number {
  const julianYear = (jdUt - 2451545.0) / 365.25 + 2000.0;
  return (julianYear - 291.273) * (50.2388475 / 3600.0);
}

function getHouse(pLon: number, cusps: number[]): number {
  for (let i = 0; i < 12; i++) {
    const curr = cusps[i];
    const next = cusps[(i + 1) % 12];
    if (curr < next) {
      if (curr <= pLon && pLon < next) return i + 1;
    } else if (pLon >= curr || pLon < next) {
      return i + 1;
    }
  }
  return 1;
}

export function calculateKpChart(
  birthDate: string,
  birthTime: string,
  latitude: number,
  longitude: number,
  placeName: string,
  timezoneOffset = 5.5,
) {
  const [year, month, day] = parseDate(birthDate);
  const [hour, minute, second] = parseTime(birthTime);

  // Local clock time -> UT
  const localMs = Date.UTC(year, month - 1, day, hour, minute, second);
  const utMs = localMs - timezoneOffset * 3600000;
  const t = Astronomy.MakeTime(new Date(utMs));
  const jdUt = t.ut + 2451545.0;

  const ayan = kpAyanamsa(jdUt);
  const { eps, dpsi } = obliquityAndNutation(t);

  // Sidereal time -> RAMC (degrees)
  const gast = Astronomy.SiderealTime(t); // hours, apparent
  const ramc = norm(gast * 15 + longitude);

  const tropCusps = placidusCusps(ramc, eps, latitude);
  // Swiss Ephemeris sidereal mode (SE default) subtracts the ayanamsa from the
  // APPARENT (nutation-included) tropical longitude. Devaraj's software (also
  // Swiss-Ephemeris based) does the same, so we keep nutation in rather than
  // measuring from the mean equinox — verified to the arcsecond against his
  // "Advanced New KP Stellar Astrology" report (ref 41291).
  const cusps = tropCusps.map((c) => norm(c - ayan));

  const houses = cusps.map((lon, i) => ({
    house: i + 1,
    longitude: lon,
    degree: toDmsStr(lon % 30),
    ...getLordInfo(lon),
  }));

  // Apparent mean node (nutation included), then sidereal: subtract ayanamsa only.
  const rahu = norm(meanNode(t, dpsi) - ayan);
  const planets = PLANET_ORDER.map((name) => {
    let lon: number;
    if (name === "Rahu") lon = rahu;
    else if (name === "Ketu") lon = norm(rahu + 180);
    else lon = norm(tropicalLongitude(BODIES[name], t) - ayan);
    return {
      name,
      longitude: lon,
      degree: toDmsStr(lon % 30),
      house: getHouse(lon, cusps),
      ...getLordInfo(lon),
    };
  });

  const houseLords: Record<number, string> = Object.fromEntries(houses.map((h) => [h.house, h.signLord]));
  const uniqSorted = (a: number[]) => Array.from(new Set(a)).sort((x, y) => x - y);
  const significators = planets.map((p) => {
    const starObj = planets.find((x) => x.name === p.starLord);
    const lordOf = (planet: string) =>
      Object.entries(houseLords).filter(([, l]) => l === planet).map(([h]) => Number(h));
    return {
      planet: p.name,
      level1: uniqSorted(starObj ? [starObj.house] : []),
      level2: [p.house],
      level3: uniqSorted(lordOf(p.starLord)),
      level4: uniqSorted(lordOf(p.name)),
    };
  });

  const moon = planets.find((x) => x.name === "Moon")!;
  const dasa = calculateFullDasa(moon.longitude, localMs);

  // Sunrise / sunset for the birth place and date (local civil day of the birth).
  const observer = new Astronomy.Observer(latitude, longitude, 0);
  const dayStartUt = Astronomy.MakeTime(new Date(Date.UTC(year, month - 1, day) - timezoneOffset * 3600000));
  const toLocal = (at: Astronomy.AstroTime | null) =>
    at ? new Date(at.date.getTime() + timezoneOffset * 3600000).toISOString().slice(11, 19) : null;
  let sunriseAt: Astronomy.AstroTime | null = null;
  let sunsetAt: Astronomy.AstroTime | null = null;
  try {
    sunriseAt = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, dayStartUt, 1);
    sunsetAt = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, dayStartUt, 1);
  } catch {
    /* polar latitudes: leave null */
  }

  // KP day lord: the astrological day starts at sunrise, so a birth before sunrise
  // takes the previous weekday's lord.
  const civilDow = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const beforeSunrise = sunriseAt ? t.date.getTime() < sunriseAt.date.getTime() : false;
  const kpDow = ((beforeSunrise ? civilDow - 1 : civilDow) + 7) % 7;

  const lagna = houses[0];
  const rulingPlanets = {
    dayLord: DAY_LORDS[kpDow],
    weekday: WEEKDAY_NAMES[kpDow],
    beforeSunrise,
    lagna: { signLord: lagna.signLord, starLord: lagna.starLord, subLord: lagna.subLord },
    moon: { signLord: moon.signLord, starLord: moon.starLord, subLord: moon.subLord },
  };

  return {
    meta: {
      name: placeName,
      date: birthDate,
      time: birthTime,
      lat: latitude,
      long: longitude,
      ayanamsa_used: "KP (Krishnamurti)",
    },
    planets,
    houses,
    significators,
    dasa,
    rulingPlanets,
    sunrise: toLocal(sunriseAt),
    sunset: toLocal(sunsetAt),
  };
}
