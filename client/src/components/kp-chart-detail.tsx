import React from 'react';
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { X } from "lucide-react";
import { KPChartTable } from "@/components/kp-chart-table";
import { KPCuspTable } from "@/components/kp-cusp-table";
import { ChartsPanel } from "@/components/charts-panel";
import { SignificatorsTable } from "@/components/significators-table";
import { CuspalLinks } from "@/components/cuspal-links";
import { DasaDisplay } from "@/components/dasa-display";

interface KPChartDetailProps {
  horoscope: any;
  onClose: () => void;
}

// Find the currently-running maha/bhukti/anthra lords from the full Vimshottari system.
function findRunning(fullSystem: any[]) {
  if (!fullSystem) return null;
  const now = Date.now();
  for (const maha of fullSystem) {
    if (now >= Date.parse(maha.start) && now < Date.parse(maha.end)) {
      let bhukti = null, anthra = null;
      for (const b of maha.bhuktis || []) {
        if (now >= Date.parse(b.start) && now < Date.parse(b.end)) {
          bhukti = b.lord;
          for (const a of b.anthras || []) {
            if (now >= Date.parse(a.start) && now < Date.parse(a.end)) { anthra = a.lord; break; }
          }
          break;
        }
      }
      return { maha: maha.lord, bhukti, anthra };
    }
  }
  return null;
}

function Stat({ label, value, accent = false }: { label: string; value: React.ReactNode; accent?: boolean }) {
  return (
    <div className="bg-cosmic-midnight/50 border border-cosmic-purple/20 rounded-lg px-3 py-2.5">
      <div className="text-[11px] uppercase tracking-wide text-nebula-gray mb-0.5">{label}</div>
      <div className={`text-sm font-semibold ${accent ? "text-cosmic-gold" : "text-stellar-white"}`}>{value}</div>
    </div>
  );
}

export function KPChartDetail({ horoscope, onClose }: KPChartDetailProps) {
  if (!horoscope) return null;

  if (!horoscope.chartData) {
    return (
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-cosmic-midnight border border-cosmic-purple/30 rounded-lg p-8 flex flex-col items-center gap-4 text-stellar-white">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-cosmic-gold"></div>
          <p>Loading Chart Data...</p>
        </div>
      </div>
    );
  }

  const { chartData } = horoscope;
  const planets = chartData.planets || [];
  const houses = chartData.houses || [];
  const lagna = houses[0];
  const moon = planets.find((p: any) => p.name === "Moon");
  const running = findRunning(chartData.dasa?.fullSystem);
  const rp = chartData.rulingPlanets;

  const formattedDate = (() => {
    try {
      return new Date(horoscope.birthDate).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch { return horoscope.birthDate; }
  })();

  const dasaText = running
    ? `${running.maha}${running.bhukti ? " / " + running.bhukti : ""}${running.anthra ? " / " + running.anthra : ""}`
    : (chartData.dasa?.currentDasa || "—");

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-2 sm:p-4">
      <div className="bg-cosmic-midnight border border-cosmic-purple/30 rounded-xl w-full max-w-6xl max-h-[96vh] overflow-y-auto shadow-2xl text-stellar-white scrollbar-thin scrollbar-thumb-cosmic-purple/50 scrollbar-track-transparent">

        {/* Header */}
        <div className="sticky top-0 bg-cosmic-midnight/95 backdrop-blur border-b border-cosmic-purple/20 px-5 py-3.5 flex justify-between items-center z-20">
          <div>
            <h2 className="text-xl font-display font-bold text-stellar-white leading-tight">{horoscope.name}</h2>
            <p className="text-xs text-nebula-gray">{formattedDate} · {horoscope.birthTime} · {horoscope.birthPlace}</p>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} className="text-nebula-gray hover:text-stellar-white hover:bg-cosmic-purple/20">
            <X className="w-5 h-5" />
          </Button>
        </div>

        <div className="p-4 sm:p-6 space-y-6">

          {/* Hero stat grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <Stat label="Lagna" value={lagna ? `${lagna.sign} ${lagna.degree}` : "—"} accent />
            <Stat label="Rasi (Moon)" value={moon ? moon.sign : "—"} />
            <Stat label="Nakshatra" value={moon ? `${moon.nakshatra} (${moon.padham})` : "—"} />
            <Stat label="Current Dasa" value={dasaText} accent />
            <Stat label="Ayanamsa" value={`KP ${chartData.ayanamsa || "23°43'07\""}`} />
            <Stat label="Sun Rise / Set" value={`${chartData.sunrise ?? "—"} · ${chartData.sunset ?? "—"}`} />
          </div>

          {/* Tabs */}
          <Tabs defaultValue="charts" className="w-full">
            <TabsList className="w-full flex flex-wrap h-auto bg-cosmic-purple/10 border border-cosmic-purple/20 p-1 gap-1">
              <TabsTrigger value="charts" className="flex-1 data-[state=active]:bg-cosmic-gold data-[state=active]:text-cosmic-midnight text-stellar-white">Charts</TabsTrigger>
              <TabsTrigger value="planets" className="flex-1 data-[state=active]:bg-cosmic-gold data-[state=active]:text-cosmic-midnight text-stellar-white">Planets &amp; Cusps</TabsTrigger>
              <TabsTrigger value="significators" className="flex-1 data-[state=active]:bg-cosmic-gold data-[state=active]:text-cosmic-midnight text-stellar-white">Significators</TabsTrigger>
              <TabsTrigger value="dasa" className="flex-1 data-[state=active]:bg-cosmic-gold data-[state=active]:text-cosmic-midnight text-stellar-white">Dasa</TabsTrigger>
              <TabsTrigger value="ruling" className="flex-1 data-[state=active]:bg-cosmic-gold data-[state=active]:text-cosmic-midnight text-stellar-white">Ruling &amp; Panchangam</TabsTrigger>
            </TabsList>

            {/* Charts */}
            <TabsContent value="charts" className="mt-5">
              <ChartsPanel planets={planets} houses={houses} />
            </TabsContent>

            {/* Planets & Cusps */}
            <TabsContent value="planets" className="mt-5 space-y-6">
              <div>
                <h3 className="text-base font-semibold text-cosmic-gold mb-2">9 Planet Positions</h3>
                <KPChartTable planets={planets} personName={horoscope.name} />
              </div>
              <div>
                <h3 className="text-base font-semibold text-cosmic-gold mb-2">12 Bhava Cuspal Positions</h3>
                <KPCuspTable cusps={houses} />
              </div>
            </TabsContent>

            {/* Significators */}
            <TabsContent value="significators" className="mt-5 space-y-6">
              <SignificatorsTable significators={chartData.significators} />
              <CuspalLinks planets={planets} houses={houses} significators={chartData.significators} />
            </TabsContent>

            {/* Dasa */}
            <TabsContent value="dasa" className="mt-5">
              <DasaDisplay dasa={chartData.dasa} />
            </TabsContent>

            {/* Ruling & Panchangam */}
            <TabsContent value="ruling" className="mt-5">
              {rp && (
                <div className="bg-cosmic-purple/10 border border-cosmic-purple/20 p-5 rounded-lg mb-5">
                  <h3 className="text-base font-semibold text-cosmic-gold mb-3">Ruling Planets</h3>
                  <table className="w-full text-sm text-stellar-white">
                    <thead>
                      <tr className="text-nebula-gray border-b border-cosmic-purple/40">
                        <th className="text-left py-1.5 pr-4"></th>
                        <th className="text-left py-1.5 pr-4">Sign Lord</th>
                        <th className="text-left py-1.5 pr-4">Star Lord</th>
                        <th className="text-left py-1.5 pr-4">Sub Lord</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-cosmic-purple/20">
                        <td className="py-1.5 pr-4 text-nebula-gray">Lagna (Asc)</td>
                        <td className="pr-4">{rp.lagna.signLord}</td>
                        <td className="pr-4">{rp.lagna.starLord}</td>
                        <td className="pr-4">{rp.lagna.subLord}</td>
                      </tr>
                      <tr className="border-b border-cosmic-purple/20">
                        <td className="py-1.5 pr-4 text-nebula-gray">Moon</td>
                        <td className="pr-4">{rp.moon.signLord}</td>
                        <td className="pr-4">{rp.moon.starLord}</td>
                        <td className="pr-4">{rp.moon.subLord}</td>
                      </tr>
                      <tr>
                        <td className="py-1.5 pr-4 text-nebula-gray">Day Lord</td>
                        <td className="pr-4 text-cosmic-gold" colSpan={3}>
                          {rp.dayLord} ({rp.weekday}{rp.beforeSunrise ? ", before sunrise" : ""})
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                <Stat label="Sunrise" value={chartData.sunrise ?? "—"} />
                <Stat label="Sunset" value={chartData.sunset ?? "—"} />
                <Stat label="Dasa Balance at Birth" value={chartData.dasa ? `${chartData.dasa.currentDasa} · ${chartData.dasa.balanceYears} yrs` : "—"} />
                <Stat label="Ayanamsa" value={`KP ${chartData.ayanamsa || "23°43'07\""}`} accent />
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
