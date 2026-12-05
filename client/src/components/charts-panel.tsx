import React, { useMemo, useState } from "react";
import { VargaChart, VargaId } from "@/components/varga-chart";

const SIGNS = ["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"];
const norm = (x: number) => ((x % 360) + 360) % 360;
const signIdx = (name?: string) => (name ? SIGNS.findIndex((s) => s.toLowerCase() === String(name).toLowerCase()) : -1);

const CHARTS: { id: VargaId; label: string; sub: string }[] = [
  { id: "d1", label: "D-1", sub: "Rasi" },
  { id: "chalit", label: "Bhava", sub: "Chalit" },
  { id: "d9", label: "D-9", sub: "Navamsa" },
  { id: "d10", label: "D-10", sub: "Dasamsa" },
  { id: "d30", label: "D-30", sub: "Trimsamsa" },
  { id: "d60", label: "D-60", sub: "Shashtiamsa" },
];

// Derive a numeric sidereal longitude for each planet/house, falling back to
// sign+degree parsing when the engine didn't attach a longitude.
function parseDeg(dms?: string | number): number {
  if (dms == null) return 0;
  if (typeof dms === "number") return dms;
  const m = String(dms).match(/(\d+)°\s*(\d+)'\s*(\d+)?/);
  if (!m) { const n = parseFloat(String(dms)); return isNaN(n) ? 0 : n; }
  return parseFloat(m[1]) + parseFloat(m[2] || "0") / 60 + parseFloat(m[3] || "0") / 3600;
}
function lonOf(o: any): number {
  if (typeof o?.longitude === "number") return norm(o.longitude);
  const s = signIdx(o?.sign);
  return norm((s >= 0 ? s * 30 : 0) + parseDeg(o?.degree));
}

interface ChartsPanelProps {
  planets: any[];
  houses: any[];
}

export function ChartsPanel({ planets, houses }: ChartsPanelProps) {
  const [sel, setSel] = useState<VargaId>("d1");

  const { normPlanets, ascLon, cusps } = useMemo(() => {
    const normPlanets = (planets || []).map((p) => ({ ...p, longitude: lonOf(p) }));
    const cusps = (houses || []).map((h) => lonOf(h));
    const ascLon = cusps.length ? cusps[0] : (normPlanets[0] ? normPlanets[0].longitude : 0);
    return { normPlanets, ascLon, cusps };
  }, [planets, houses]);

  const selMeta = CHARTS.find((c) => c.id === sel)!;

  return (
    <div className="space-y-5">
      {/* Switcher */}
      <div className="flex flex-wrap gap-2 justify-center">
        {CHARTS.map((c) => {
          const on = c.id === sel;
          return (
            <button
              key={c.id}
              onClick={() => setSel(c.id)}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-all border ${on
                ? "bg-cosmic-gold text-cosmic-midnight border-cosmic-gold shadow-md shadow-cosmic-gold/20"
                : "bg-cosmic-purple/10 text-stellar-white border-cosmic-purple/30 hover:bg-cosmic-purple/20"}`}
            >
              {c.label}<span className={`ml-1.5 text-xs ${on ? "text-cosmic-midnight/70" : "text-nebula-gray"}`}>{c.sub}</span>
            </button>
          );
        })}
      </div>

      {/* Selected large chart + D1 reference side by side on wide screens */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 justify-items-center">
        <div className="w-full">
          <h4 className="text-center text-sm font-bold text-cosmic-gold mb-2">{selMeta.sub} ({selMeta.label})</h4>
          <VargaChart planets={normPlanets} ascLongitude={ascLon} cusps={cusps} chart={sel} title={`${selMeta.sub}`} />
        </div>
        <div className="w-full">
          <h4 className="text-center text-sm font-bold text-stellar-white/80 mb-2">{sel === "d9" ? "Rasi (D-1)" : "Navamsa (D-9)"}</h4>
          <VargaChart
            planets={normPlanets}
            ascLongitude={ascLon}
            cusps={cusps}
            chart={sel === "d9" ? "d1" : "d9"}
            title={sel === "d9" ? "Rasi" : "Navamsa"}
          />
        </div>
      </div>
      <p className="text-center text-nebula-gray text-xs">Tap a house to highlight it · ascendant marked <span className="text-amber-500 font-semibold">As</span> · divisionals by Parashara method</p>
    </div>
  );
}
