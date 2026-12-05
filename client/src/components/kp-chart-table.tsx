import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface KPChartTableProps {
  planets: any[];
  personName: string;
  chartType?: string;
}

// Helper to get short name (first 2 chars) — Su Mo Ma Me Ju Ve Sa Ra Ke
const getShortName = (name: string) => {
  if (!name) return "";
  return name.substring(0, 2);
};

export function KPChartTable({ planets, personName, chartType = "Planetary Positions" }: KPChartTableProps) {
  return (
    <Card className="bg-white border-2 border-gray-300 rounded-none shadow-none">
      <CardHeader className="bg-gray-100 py-2 border-b-2 border-gray-300">
        <CardTitle className="text-sm font-bold text-red-800 text-center uppercase tracking-wide">
          9 Planet Positions
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-gray-300 border-b border-gray-400">
                <th className="text-left p-1 pl-2 font-bold text-black border-r border-gray-400">Planet</th>
                <th className="text-left p-1 pl-2 font-bold text-black border-r border-gray-400">Degree</th>
                <th className="text-left p-1 pl-2 font-bold text-black border-r border-gray-400">Rasi</th>
                <th className="text-left p-1 pl-2 font-bold text-black border-r border-gray-400">Star(Padham)</th>
                <th className="text-left p-1 font-bold text-black border-r border-gray-400 w-7">Ral</th>
                <th className="text-left p-1 font-bold text-black border-r border-gray-400 w-7">Stl</th>
                <th className="text-left p-1 font-bold text-black border-r border-gray-400 w-7">Sbl</th>
                <th className="text-left p-1 font-bold text-black border-r border-gray-400 w-7">SSL</th>
                <th className="text-left p-1 font-bold text-black border-r border-gray-400 w-7">3SL</th>
                <th className="text-left p-1 font-bold text-black w-7">4SL</th>
              </tr>
            </thead>
            <tbody>
              {planets.map((planet, index) => (
                <tr
                  key={index}
                  className="border-b border-gray-300 bg-white"
                >
                  <td className="p-1 pl-2 font-bold text-black border-r border-gray-300">{planet.name.substring(0, 3)}</td>
                  <td className="p-1 pl-2 text-black border-r border-gray-300 whitespace-nowrap">{planet.degree}</td>
                  <td className="p-1 pl-2 font-bold text-black border-r border-gray-300">{planet.sign}</td>
                  <td className="p-1 pl-2 font-bold text-black border-r border-gray-300 whitespace-nowrap">
                    {planet.nakshatra} ({planet.padham})
                  </td>
                  <td className="p-1 font-bold text-black border-r border-gray-300">{getShortName(planet.signLord)}</td>
                  <td className="p-1 font-bold text-red-600 border-r border-gray-300">{getShortName(planet.starLord || planet.nakshatraLord)}</td>
                  <td className="p-1 font-bold text-green-600 border-r border-gray-300">{getShortName(planet.subLord)}</td>
                  <td className="p-1 font-bold text-black border-r border-gray-300">{getShortName(planet.subSubLord)}</td>
                  <td className="p-1 font-bold text-black border-r border-gray-300">{getShortName(planet.subSubSubLord)}</td>
                  <td className="p-1 font-bold text-black">{getShortName(planet.subSubSubSubLord)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
