import React, { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface CuspalLinksProps {
  planets: any[];
  houses: any[];
  significators: any[];
}

const short = (name?: string) => (name ? name.substring(0, 2) : "");
const uni = (...lists: number[][]) =>
  Array.from(new Set(lists.flat().filter((n) => n != null))).sort((a, b) => a - b);

// His "Cuspal Links" present, for each planet / cusp sub-lord, the houses it
// signifies alongside its star lord and sub lord, then the effective (net) set.
// We compute the house sets from the standard KP four-fold significator and take
// the effective links as the union of planet + star-lord + sub-lord significations.
export function CuspalLinks({ planets, houses, significators }: CuspalLinksProps) {
  const [view, setView] = useState<"planet" | "house" | "both">("planet");

  const { sigMap, planetMap } = useMemo(() => {
    const sigMap: Record<string, number[]> = {};
    (significators || []).forEach((s: any) => {
      sigMap[s.planet] = uni(s.level1 || [], s.level2 || [], s.level3 || [], s.level4 || []);
    });
    const planetMap: Record<string, any> = {};
    (planets || []).forEach((p: any) => { planetMap[p.name] = p; });
    return { sigMap, planetMap };
  }, [planets, significators]);

  const h = (name?: string) => (name && sigMap[name] ? sigMap[name] : []);
  const fmt = (arr: number[]) => (arr.length ? arr.join(",") : "—");

  const planetRows = (planets || []).map((p: any) => {
    const eff = uni(h(p.name), h(p.starLord), h(p.subLord));
    return {
      lord: p.name, lordH: h(p.name),
      star: p.starLord, starH: h(p.starLord),
      sub: p.subLord, subH: h(p.subLord),
      eff,
    };
  });

  const houseRows = (houses || []).map((c: any) => {
    const A = c.subLord;             // cusp sub-lord planet
    const Ap = planetMap[A] || {};
    const starOfA = Ap.starLord;
    const subOfA = Ap.subLord;
    const eff = uni(h(A), h(starOfA), h(subOfA));
    return {
      cu: c.house, a: A, aH: h(A),
      star: starOfA, starH: h(starOfA),
      sub: subOfA, subH: h(subOfA),
      eff,
    };
  });

  const Cell = ({ lord, houses }: { lord?: string; houses: number[] }) => (
    <span><b className="text-gray-900">{short(lord)}</b> <span className="text-gray-500 text-[10px]">({fmt(houses)})</span></span>
  );

  const Toggle = () => (
    <div className="flex gap-2 mb-4">
      {([["planet", "Planet view"], ["house", "House view"], ["both", "Both"]] as const).map(([v, label]) => (
        <button
          key={v}
          onClick={() => setView(v)}
          className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all border ${view === v
            ? "bg-cosmic-gold text-cosmic-midnight border-cosmic-gold"
            : "bg-cosmic-purple/10 text-stellar-white border-cosmic-purple/30 hover:bg-cosmic-purple/20"}`}
        >{label}</button>
      ))}
    </div>
  );

  return (
    <div>
      <Toggle />

      {(view === "planet" || view === "both") && (
        <Card className="bg-white border-2 border-gray-300 rounded-none shadow-none mb-5">
          <CardHeader className="bg-gray-100 py-2 border-b-2 border-gray-300">
            <CardTitle className="text-sm font-bold text-red-800 text-center uppercase tracking-wide">
              9 Planet Cuspal Links <span className="text-gray-500 normal-case font-normal">(for Planet Dasa / Bukthi)</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-300 border-b border-gray-400 text-black">
                    <th className="text-left p-1.5 pl-2 font-bold border-r border-gray-400">Planet</th>
                    <th className="text-left p-1.5 font-bold border-r border-gray-400">Star Lord</th>
                    <th className="text-left p-1.5 font-bold border-r border-gray-400">Sub Lord</th>
                    <th className="text-left p-1.5 font-bold">Effective Links</th>
                  </tr>
                </thead>
                <tbody>
                  {planetRows.map((r, i) => (
                    <tr key={i} className="border-b border-gray-200 bg-white text-black">
                      <td className="p-1.5 pl-2 border-r border-gray-200"><Cell lord={r.lord} houses={r.lordH} /></td>
                      <td className="p-1.5 border-r border-gray-200"><Cell lord={r.star} houses={r.starH} /></td>
                      <td className="p-1.5 border-r border-gray-200"><Cell lord={r.sub} houses={r.subH} /></td>
                      <td className="p-1.5 font-bold text-red-700">{fmt(r.eff)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {(view === "house" || view === "both") && (
        <Card className="bg-white border-2 border-gray-300 rounded-none shadow-none">
          <CardHeader className="bg-gray-100 py-2 border-b-2 border-gray-300">
            <CardTitle className="text-sm font-bold text-red-800 text-center uppercase tracking-wide">
              12 Bhava Cuspal Inter Links <span className="text-gray-500 normal-case font-normal">(for all Bhava potential)</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-300 border-b border-gray-400 text-black">
                    <th className="text-left p-1.5 pl-2 font-bold border-r border-gray-400 w-8">Cu</th>
                    <th className="text-left p-1.5 font-bold border-r border-gray-400">(A) Cusp Sub Lord</th>
                    <th className="text-left p-1.5 font-bold border-r border-gray-400">Star Lord of (A)</th>
                    <th className="text-left p-1.5 font-bold border-r border-gray-400">Sub Lord of (A)</th>
                    <th className="text-left p-1.5 font-bold">Effective Links</th>
                  </tr>
                </thead>
                <tbody>
                  {houseRows.map((r, i) => (
                    <tr key={i} className="border-b border-gray-200 bg-white text-black">
                      <td className="p-1.5 pl-2 font-bold border-r border-gray-200 bg-gray-100 text-center">{r.cu}</td>
                      <td className="p-1.5 border-r border-gray-200"><Cell lord={r.a} houses={r.aH} /></td>
                      <td className="p-1.5 border-r border-gray-200"><Cell lord={r.star} houses={r.starH} /></td>
                      <td className="p-1.5 border-r border-gray-200"><Cell lord={r.sub} houses={r.subH} /></td>
                      <td className="p-1.5 font-bold text-red-700">{fmt(r.eff)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      <p className="text-nebula-gray text-[11px] mt-3">
        House-sets are the standard KP four-fold significators; Effective Links = union of planet, star-lord and sub-lord significations. Send your software's Cuspal Links page to tune this to its exact rule.
      </p>
    </div>
  );
}
