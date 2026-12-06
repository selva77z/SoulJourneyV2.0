import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Stars, Calendar, User, Sunrise, Sunset, Moon } from "lucide-react";

const SHORT: Record<string, string> = { Sun: "Su", Moon: "Mo", Mars: "Ma", Mercury: "Me", Jupiter: "Ju", Venus: "Ve", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke" };

function Stat({ label, value, accent = false }: { label: string; value: React.ReactNode; accent?: boolean }) {
  return (
    <div className="bg-cosmic-midnight/50 border border-cosmic-purple/20 rounded-lg px-3 py-2.5">
      <div className="text-[11px] uppercase tracking-wide text-nebula-gray mb-0.5">{label}</div>
      <div className={`text-sm font-semibold ${accent ? "text-cosmic-gold" : "text-stellar-white"}`}>{value}</div>
    </div>
  );
}

export default function Home() {
  const { user, isLoading: authLoading } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!authLoading && !user) {
      toast({ title: "Unauthorized", description: "You are logged out. Logging in again...", variant: "destructive" });
      setTimeout(() => { window.location.href = "/auth"; }, 500);
    }
  }, [user, authLoading, toast]);

  const { data: now, isLoading: nowLoading } = useQuery<any>({
    queryKey: ["/api/now?tz=5.5&lat=13.0827&lon=80.2707&place=Chennai"],
    refetchInterval: 5 * 60 * 1000,
    retry: false,
  });

  if (authLoading) {
    return (
      <div className="min-h-screen bg-cosmic-midnight flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-cosmic-gradient rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
            <Stars className="w-8 h-8 text-cosmic-gold" />
          </div>
          <p className="text-stellar-white">Loading...</p>
        </div>
      </div>
    );
  }

  const p = now?.panchangam;
  const prettyDate = now
    ? new Date(now.date + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    : "";

  return (
    <div className="min-h-screen bg-cosmic-midnight pt-20">
      <div className="container mx-auto px-6 py-8 max-w-5xl">
        <div className="mb-6">
          <h1 className="text-3xl md:text-4xl font-display font-bold mb-1 text-stellar-white">
            Welcome, {user?.firstName || "Explorer"}
          </h1>
          <p className="text-nebula-gray">Today's panchangam &amp; live planetary positions</p>
        </div>

        {/* Today panel */}
        <Card className="bg-cosmic-midnight/40 border-cosmic-purple/20 mb-6">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center justify-between text-stellar-white">
              <span className="flex items-center gap-2"><Moon className="w-5 h-5 text-cosmic-gold" /> Today</span>
              <span className="text-sm font-normal text-nebula-gray">{now ? `${now.weekday}, ${prettyDate}` : ""}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {nowLoading || !now ? (
              <p className="text-nebula-gray text-sm py-4">Calculating the current sky…</p>
            ) : (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5 mb-5">
                  <Stat label="Tithi" value={`${p.paksha} ${p.tithi}`} accent />
                  <Stat label="Nakshatra" value={`${p.nakshatra} (${p.padham})`} />
                  <Stat label="Yoga" value={p.yoga} />
                  <Stat label="Karana" value={p.karana} />
                  <Stat label="Day Lord" value={now.dayLord} accent />
                  <Stat label="Sun Rise / Set" value={`${now.sunrise ?? "—"} · ${now.sunset ?? "—"}`} />
                </div>

                <div className="overflow-x-auto rounded-lg border border-cosmic-purple/20">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-cosmic-purple/15 text-nebula-gray text-xs uppercase tracking-wide">
                        <th className="text-left font-semibold px-3 py-2">Planet</th>
                        <th className="text-left font-semibold px-3 py-2">Sign</th>
                        <th className="text-left font-semibold px-3 py-2">Degree</th>
                        <th className="text-left font-semibold px-3 py-2">Nakshatra (Padham)</th>
                        <th className="text-left font-semibold px-3 py-2">Sub Lord</th>
                      </tr>
                    </thead>
                    <tbody>
                      {now.planets.map((pl: any, i: number) => (
                        <tr key={i} className="border-t border-cosmic-purple/10">
                          <td className="px-3 py-2 font-semibold text-cosmic-gold">{pl.name}</td>
                          <td className="px-3 py-2 text-stellar-white">{pl.sign}</td>
                          <td className="px-3 py-2 text-stellar-white/90 font-mono text-xs">{pl.degree}</td>
                          <td className="px-3 py-2 text-stellar-white/90">{pl.nakshatra} ({pl.padham})</td>
                          <td className="px-3 py-2 text-stellar-white/80">{SHORT[pl.subLord] || pl.subLord}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-[11px] text-nebula-gray mt-2">Panchangam &amp; positions computed for now (IST · Chennai) · KP ayanamsa. Positions are the same worldwide at this instant.</p>
              </>
            )}
          </CardContent>
        </Card>

        {/* Quick actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="bg-cosmic-midnight/40 border-cosmic-purple/20 hover:border-cosmic-gold/30 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center text-stellar-white">
                <Calendar className="w-6 h-6 mr-3 text-cosmic-gold" /> Horoscopes
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-nebula-gray mb-4">Generate KP charts with real astronomical calculations</p>
              <Button asChild className="w-full bg-cosmic-gold hover:bg-cosmic-gold/90 text-cosmic-midnight font-semibold">
                <Link href="/horoscopes">KP Charts</Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="bg-cosmic-midnight/40 border-cosmic-purple/20 hover:border-cosmic-gold/30 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center text-stellar-white">
                <User className="w-6 h-6 mr-3 text-cosmic-gold" /> Your Profile
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-nebula-gray mb-4">Manage your birth data and profile information</p>
              <Button asChild className="w-full bg-cosmic-purple/15 border border-cosmic-purple/30 text-stellar-white hover:bg-cosmic-purple/25" variant="ghost">
                <Link href="/profile">Edit Profile</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
