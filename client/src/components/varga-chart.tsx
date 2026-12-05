import React, { useState } from "react";

// South Indian divisional chart driven by sidereal longitudes.
// Supports D1 (Rasi), Bhava Chalit (Sripati), D9, D10, D30, D60 via Parashara rules.

const SIGNS = ["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"];
const SIGN_ABBR = ["Ari","Tau","Gem","Can","Leo","Vir","Lib","Sco","Sag","Cap","Aqu","Pis"];
const ABBR: Record<string,string> = { Sun:"Su", Moon:"Mo", Mars:"Ma", Mercury:"Me", Jupiter:"Ju", Venus:"Ve", Saturn:"Sa", Rahu:"Ra", Ketu:"Ke" };
const norm = (x:number) => ((x % 360) + 360) % 360;

// Parashara divisional sign (0-based) for a sidereal longitude.
function varga(Lon: number, D: number): number {
  Lon = norm(Lon);
  const s = Math.floor(Lon / 30), d = Lon % 30;
  if (D === 1) return s;
  if (D === 9) { const n = Math.floor(d / (30 / 9)); const st = s % 3 === 0 ? s : (s % 3 === 1 ? (s + 8) % 12 : (s + 4) % 12); return (st + n) % 12; }
  if (D === 10) { const n = Math.floor(d / 3); const st = s % 2 === 0 ? s : (s + 8) % 12; return (st + n) % 12; }
  if (D === 30) {
    if (s % 2 === 0) { return d < 5 ? 0 : d < 10 ? 10 : d < 18 ? 8 : d < 25 ? 2 : 6; }
    return d < 5 ? 1 : d < 12 ? 5 : d < 20 ? 11 : d < 25 ? 9 : 7;
  }
  if (D === 60) return (s + Math.floor(d * 2)) % 12;
  return s;
}

// Sripati Bhava Chalit: which bhava (1-12) a longitude falls in, using the
// midpoints between Placidus cusps as the bhava junctions (sandhis).
function chalitBhava(Lon: number, cusps: number[]): number {
  const mid = (a: number, b: number) => { let x = norm(b - a); if (x > 180) x -= 360; return norm(a + x / 2); };
  const sandhi = cusps.map((c, i) => mid(cusps[(i + 11) % 12], c));
  for (let i = 0; i < 12; i++) { const a = sandhi[i], b = sandhi[(i + 1) % 12]; if (a < b) { if (a <= Lon && Lon < b) return i + 1; } else if (Lon >= a || Lon < b) return i + 1; }
  return 1;
}

const gridToSign: Record<string, number> = {
  "0-0": 11, "0-1": 0, "0-2": 1, "0-3": 2,
  "1-0": 10, "1-3": 3,
  "2-0": 9, "2-3": 4,
  "3-0": 8, "3-1": 7, "3-2": 6, "3-3": 5,
};

export type VargaId = "d1" | "chalit" | "d9" | "d10" | "d30" | "d60";

interface VargaChartProps {
  planets: any[];
  ascLongitude: number;
  cusps?: number[];
  chart: VargaId;
  title: string;
}

export function VargaChart({ planets, ascLongitude, cusps = [], chart, title }: VargaChartProps) {
  const [active, setActive] = useState<number | null>(null);

  const D: Record<string, number> = { d1: 1, d9: 9, d10: 10, d30: 30, d60: 60 };
  let ascSign: number;
  const placed: { name: string; sign: number; house?: number }[] = [];

  if (chart === "chalit") {
    ascSign = Math.floor(norm(ascLongitude) / 30);
    planets.forEach((p) => { const b = chalitBhava(p.longitude, cusps); placed.push({ name: p.name, sign: Math.floor(norm(cusps[b - 1]) / 30), house: b }); });
  } else {
    const d = D[chart];
    ascSign = varga(ascLongitude, d);
    planets.forEach((p) => placed.push({ name: p.name, sign: varga(p.longitude, d) }));
  }

  const bySign: Record<number, { name: string; house?: number }[]> = {};
  placed.forEach((it) => { (bySign[it.sign] = bySign[it.sign] || []).push({ name: it.name, house: it.house }); });

  const cell = (row: number, col: number) => {
    const key = `${row}-${col}`;
    if (!(key in gridToSign)) {
      if (row === 1 && col === 1) {
        return (
          <div key={key} className="col-span-2 row-span-2 flex items-center justify-center bg-gradient-to-br from-amber-50 to-white border border-gray-800">
            <div className="text-center p-2">
              <div className="text-cosmic-purple font-black text-sm uppercase tracking-wider">{title}</div>
              <div className="text-[10px] text-gray-500 font-bold mt-0.5">South Indian</div>
            </div>
          </div>
        );
      }
      return null;
    }
    const sign = gridToSign[key];
    const isAsc = sign === ascSign;
    const occupants = bySign[sign] || [];
    const isActive = active === sign;
    return (
      <div
        key={key}
        onClick={() => setActive(isActive ? null : sign)}
        className={`relative min-h-[64px] sm:min-h-[76px] p-1 cursor-pointer transition-colors border ${isAsc ? "bg-amber-50 border-amber-500" : "bg-white border-gray-800"} ${isActive ? "ring-2 ring-cosmic-purple ring-inset" : ""} hover:bg-gray-50`}
      >
        <span className="absolute top-0.5 right-1 text-[9px] text-gray-400 font-bold uppercase">{SIGN_ABBR[sign]}</span>
        {isAsc && <span className="absolute top-0.5 left-1 text-[9px] font-black text-amber-700 bg-amber-200 px-1 rounded">As</span>}
        <div className={`flex flex-wrap content-start gap-x-1.5 gap-y-0.5 ${isAsc ? "mt-3.5" : "mt-3"}`}>
          {occupants.map((o, i) => (
            <span key={i} className="text-[11px] sm:text-xs font-bold text-blue-800 leading-tight" title={o.house ? `${o.name} · House ${o.house}` : o.name}>
              {ABBR[o.name] || o.name.substring(0, 2)}
            </span>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full max-w-sm mx-auto aspect-square shadow-xl">
      <div className="grid grid-cols-4 grid-rows-4 w-full h-full bg-gray-900 gap-[1px]">
        {cell(0,0)}{cell(0,1)}{cell(0,2)}{cell(0,3)}
        {cell(1,0)}{cell(1,1)}{cell(1,3)}
        {cell(2,0)}{cell(2,3)}
        {cell(3,0)}{cell(3,1)}{cell(3,2)}{cell(3,3)}
      </div>
    </div>
  );
}
