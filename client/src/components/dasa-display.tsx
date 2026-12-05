import { useState } from "react";
import { ChevronRight } from "lucide-react";

interface DasaInfo {
  currentDasa: string;
  balanceYears: number;
  dasaEndDate: string;
  fullSystem?: Array<{
    lord: string; start: string; end: string;
    bhuktis: Array<{
      lord: string; start: string; end: string;
      anthras: Array<{ lord: string; start: string; end: string }>;
    }>;
  }>;
}

interface DasaDisplayProps { dasa: DasaInfo; }

const fmt = (s: string) => {
  const d = new Date(s);
  if (isNaN(d.getTime())) return s;
  return `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`;
};
const within = (s: string, e: string) => { const n = Date.now(); return n >= Date.parse(s) && n < Date.parse(e); };

export function DasaDisplay({ dasa }: DasaDisplayProps) {
  const [openMaha, setOpenMaha] = useState<number | null>(null);
  const [openBhukti, setOpenBhukti] = useState<string | null>(null);

  if (!dasa || !dasa.fullSystem) {
    return <p className="text-nebula-gray text-sm">Dasa data not available for this chart.</p>;
  }

  // auto-open the running maha on first render
  const runningIdx = dasa.fullSystem.findIndex((m) => within(m.start, m.end));
  const activeMaha = openMaha ?? (runningIdx >= 0 ? runningIdx : null);

  return (
    <div className="bg-cosmic-midnight/40 border border-cosmic-purple/20 rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-cosmic-purple/20 bg-cosmic-purple/10">
        <h3 className="text-base font-semibold text-cosmic-gold">Vimshottari Maha Dasa</h3>
        <p className="text-[11px] text-nebula-gray mt-0.5">Tap a period to open its sub-periods · dates are ending dates</p>
      </div>

      <div className="divide-y divide-cosmic-purple/10">
        {dasa.fullSystem.map((maha, i) => {
          const mahaRun = within(maha.start, maha.end);
          const isOpen = activeMaha === i;
          return (
            <div key={i}>
              {/* Maha row */}
              <button
                onClick={() => { setOpenMaha(isOpen ? -1 : i); setOpenBhukti(null); }}
                className={`w-full flex items-center justify-between px-4 py-3 text-left transition-colors hover:bg-cosmic-purple/10 ${mahaRun ? "bg-cosmic-gold/10" : ""}`}
              >
                <span className="flex items-center gap-2.5">
                  <ChevronRight className={`w-4 h-4 text-cosmic-purple transition-transform ${isOpen ? "rotate-90" : ""}`} />
                  <span className={`font-semibold ${mahaRun ? "text-cosmic-gold" : "text-stellar-white"}`}>{maha.lord}</span>
                  {mahaRun && <span className="text-[9px] uppercase tracking-wide text-cosmic-gold border border-cosmic-gold/50 rounded px-1.5 py-0.5">Now</span>}
                </span>
                <span className="text-sm text-nebula-gray font-mono">{fmt(maha.end)}</span>
              </button>

              {/* Bhuktis */}
              {isOpen && (
                <div className="bg-black/20">
                  {maha.bhuktis.map((b, j) => {
                    const bRun = within(b.start, b.end);
                    const bKey = `${i}-${j}`;
                    const bOpen = openBhukti === bKey;
                    return (
                      <div key={j}>
                        <button
                          onClick={() => setOpenBhukti(bOpen ? null : bKey)}
                          className={`w-full flex items-center justify-between pl-11 pr-4 py-2 text-left transition-colors hover:bg-cosmic-purple/10 ${bRun ? "bg-cosmic-gold/10" : ""}`}
                        >
                          <span className="flex items-center gap-2">
                            <ChevronRight className={`w-3.5 h-3.5 text-cosmic-purple/70 transition-transform ${bOpen ? "rotate-90" : ""}`} />
                            <span className={`text-sm ${bRun ? "text-cosmic-gold font-semibold" : "text-stellar-white/90"}`}>{b.lord}</span>
                            {bRun && <span className="w-1.5 h-1.5 rounded-full bg-cosmic-gold animate-pulse" />}
                          </span>
                          <span className="text-xs text-nebula-gray font-mono">{fmt(b.end)}</span>
                        </button>

                        {/* Antaras */}
                        {bOpen && b.anthras && (
                          <div className="bg-black/30">
                            {b.anthras.map((a, k) => {
                              const aRun = within(a.start, a.end);
                              return (
                                <div
                                  key={k}
                                  className={`flex items-center justify-between pl-[72px] pr-4 py-1.5 ${aRun ? "bg-cosmic-gold/10" : ""}`}
                                >
                                  <span className={`text-xs ${aRun ? "text-cosmic-gold font-semibold" : "text-stellar-white/70"}`}>{a.lord}</span>
                                  <span className="text-[11px] text-nebula-gray/80 font-mono">{fmt(a.start)} – {fmt(a.end)}</span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
