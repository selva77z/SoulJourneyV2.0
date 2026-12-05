import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface SignificatorsTableProps {
  significators: any[];
}

const fmt = (arr?: number[]) => (arr && arr.length ? arr.join(", ") : "—");

// KP 4-fold significators. For each planet, the houses it signifies at four levels:
//  A  house occupied by the planet's star (nakshatra) lord
//  B  house the planet itself occupies
//  C  houses owned by the planet's star lord
//  D  houses owned by the planet
export function SignificatorsTable({ significators }: SignificatorsTableProps) {
  if (!significators || significators.length === 0) {
    return <p className="text-nebula-gray text-sm">Significator data not available for this chart.</p>;
  }
  return (
    <Card className="bg-white border-2 border-gray-300 rounded-none shadow-none">
      <CardHeader className="bg-gray-100 py-2 border-b-2 border-gray-300">
        <CardTitle className="text-sm font-bold text-red-800 text-center uppercase tracking-wide">
          Planetary Significators (KP 4-level)
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-gray-300 border-b border-gray-400 text-black">
                <th className="text-left p-1.5 pl-2 font-bold border-r border-gray-400">Planet</th>
                <th className="text-left p-1.5 font-bold border-r border-gray-400" title="House occupied by the planet's star (nakshatra) lord">A · Star lord's house</th>
                <th className="text-left p-1.5 font-bold border-r border-gray-400" title="House the planet occupies">B · Occupied house</th>
                <th className="text-left p-1.5 font-bold border-r border-gray-400" title="Houses owned by the planet's star lord">C · Star lord owns</th>
                <th className="text-left p-1.5 font-bold" title="Houses owned by the planet">D · Planet owns</th>
              </tr>
            </thead>
            <tbody>
              {significators.map((s, i) => (
                <tr key={i} className="border-b border-gray-200 bg-white text-black">
                  <td className="p-1.5 pl-2 font-bold border-r border-gray-200">{s.planet}</td>
                  <td className="p-1.5 border-r border-gray-200 text-red-700 font-semibold">{fmt(s.level1)}</td>
                  <td className="p-1.5 border-r border-gray-200 text-blue-800 font-semibold">{fmt(s.level2)}</td>
                  <td className="p-1.5 border-r border-gray-200">{fmt(s.level3)}</td>
                  <td className="p-1.5">{fmt(s.level4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
