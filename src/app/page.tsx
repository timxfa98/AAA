import { CalendarClock, Clock, Gamepad2, ScrollText, Swords, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { AaaStatusCard } from "@/components/aaa-status-card";
import { AbyssHero } from "@/components/abyss-hero";
import { PageSkeleton } from "@/components/skeleton";
import { SignupPanel } from "@/components/signup-panel";
import { EveningStatusBadge } from "@/components/status-badges";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { openSlots } from "@/lib/aaa";
import { getSession } from "@/lib/auth";
import { MAX_GROUP_SIZE } from "@/lib/config";
import { RULES, RULES_MOTTO, RULES_TEASER } from "@/lib/rules";
import { getDashboard, getPlayer } from "@/lib/services";
import { checkAaaGate, formatDateDE, minutesUntilEvening, todayInZone } from "@/lib/time";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <AbyssHero>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.35em] text-hextech-300">
          Howling Abyss · Private Lobby
        </p>
        <h1 className="font-display text-4xl font-bold tracking-wide text-ice-gradient sm:text-6xl">
          THE AAA EXPERIENCE
        </h1>
        <p className="mt-3 max-w-xl text-lg text-ice-200/90">
          Ein Abend. Fünf Spieler. Ein Ziel. Der Sieg.
        </p>
      </AbyssHero>
      <Suspense fallback={<PageSkeleton />}>
        <DashboardContent />
      </Suspense>
    </div>
  );
}

async function DashboardContent() {
  const [data, session] = await Promise.all([getDashboard(), getSession()]);
  const me = await getPlayer(session.playerId);
  const { current, stats, todayWins } = data;
  const now = new Date();
  const todayGate = checkAaaGate(todayInZone(now), now);
  const minsToSix = minutesUntilEvening(now);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Nächster Abend */}
        <Card className="lg:col-span-2">
          {current ? (
            <>
              <CardHeader>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.25em] text-ice-300/70">
                    Nächster AAA-Abend
                  </p>
                  <CardTitle className="mt-1 text-2xl">{current.evening.title}</CardTitle>
                  <p className="mt-1 flex items-center gap-2 text-ice-200">
                    <CalendarClock className="size-4 text-hextech-400" />
                    {formatDateDE(current.evening.date, { long: true })} · {current.evening.startTime} Uhr
                  </p>
                </div>
                <EveningStatusBadge status={current.status} />
              </CardHeader>

              <div className="mb-1 flex items-end justify-between">
                <p className="font-display text-3xl font-bold text-gold-100">
                  {Math.min(current.groups[0]?.members.length ?? 0, MAX_GROUP_SIZE)} / {MAX_GROUP_SIZE}{" "}
                  <span className="text-lg text-ice-300/80">Spieler</span>
                </p>
                {current.groups.length > 1 && (
                  <Badge variant="hextech">
                    {current.groups.length} Gruppen · {current.confirmedCount} Spieler
                  </Badge>
                )}
              </div>
              <Progress value={current.groups[0]?.members.length ?? 0} max={MAX_GROUP_SIZE} />
              <p className="mt-2 text-sm text-ice-300/80">
                {current.groups[0]?.full
                  ? current.groups.length > 1 && !current.groups.at(-1)!.full
                    ? `Gruppe 1 ist vollständig. In Gruppe ${current.groups.length} sind noch ${openSlots(current.confirmedCount)} Plätze frei.`
                    : "Die Gruppe ist vollständig."
                  : `Noch ${openSlots(current.confirmedCount)} Plätze frei.`}
              </p>

              {current.confirmedCount > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {current.groups.flatMap((g) =>
                    g.members.map((m) => (
                      <li key={m.player.id}>
                        <Badge variant={m.player.id === me?.id ? "gold" : "default"}>{m.player.name}</Badge>
                      </li>
                    )),
                  )}
                </ul>
              )}

              {current.status !== "abgeschlossen" && (
                <div className="mt-5 border-t border-abyss-600/60 pt-4">
                  <SignupPanel
                    eveningId={current.evening.id}
                    me={me}
                    myStatus={
                      [...current.groups.flatMap((g) => g.members), ...current.maybe, ...current.declined].find(
                        (v) => v.player.id === me?.id,
                      )?.registration.status ?? null
                    }
                    open={current.evening.registrationOpen && !current.evening.closedAt}
                  />
                </div>
              )}

              <Link
                href={`/abende/${current.evening.id}`}
                className={buttonVariants({ variant: "outline", className: "mt-4 w-full" })}
              >
                <Users /> Spielerliste ansehen
              </Link>
            </>
          ) : (
            <div className="py-6 text-center">
              <CalendarClock className="mx-auto mb-3 size-10 text-ice-400" />
              <CardTitle>Noch kein ARAM-Abend geplant</CardTitle>
              <p className="mt-2 text-ice-300/80">
                Ein Organisator kann im Organisator-Bereich den nächsten Abend anlegen.
              </p>
              <Link href="/organisator" className={buttonVariants({ variant: "gold", className: "mt-4" })}>
                Abend planen
              </Link>
            </div>
          )}
        </Card>

        {/* AAA-Status */}
        {current ? (
          <AaaStatusCard series={current.series[0]} started={Boolean(current.evening.startedAt)} />
        ) : (
          <Card>
            <CardTitle>AAA-Status</CardTitle>
            <p className="mt-3 text-ice-300/80">Keine laufende Serie.</p>
          </Card>
        )}
      </div>

      {/* Kennzahlen */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatTile icon={<Trophy />} value={todayWins} label="AAA-Siege heute" />
        <StatTile
          icon={<Clock />}
          value="18:00"
          label="Frühester Start"
          hint={
            todayGate.allowed ? (
              <Badge variant="win" pulse>
                AAA jetzt erlaubt
              </Badge>
            ) : (
              <Badge variant="loss">
                Noch {Math.floor(minsToSix / 60)}h {minsToSix % 60}min
              </Badge>
            )
          }
        />
        <StatTile
          icon={<Gamepad2 />}
          value={
            !current?.evening.startedAt
              ? "–"
              : current.series[0].mode === "warmup"
                ? "Warm-ARAM"
                : current.series[0].mode === "aaa"
                  ? "AAA"
                  : "GG"
          }
          label="Spielmodus"
        />
        <StatTile icon={<Swords />} value={stats.completedEvenings} label="Erfolgreiche AAA-Abende" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Regeln */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ScrollText className="size-5 text-gold-400" /> Die heiligen AAA-Regeln
            </CardTitle>
          </CardHeader>
          <p className="mb-4 text-ice-200">{RULES_TEASER}</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {RULES.map((r) => (
              <li key={r.paragraph}>
                <Link
                  href={`/regeln#p${r.paragraph}`}
                  className="flex items-center gap-2 rounded-md border border-abyss-600/60 bg-abyss-900/50 px-3 py-2 text-sm transition-colors hover:border-gold-400/60 hover:text-gold-100"
                >
                  <span className="font-display text-gold-400">§ {r.paragraph}</span> {r.title}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 font-display text-sm font-bold uppercase tracking-[0.25em] text-gold-gradient">
            {RULES_MOTTO}
          </p>
        </Card>

        {/* Serien-Historie */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="size-5 text-gold-400" /> AAA-Bilanz
            </CardTitle>
          </CardHeader>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <Metric label="AAA-Siege gesamt" value={stats.totalAaaWins} />
            <Metric label="AAA-Partien" value={stats.aaaGamesPlayed} />
            <Metric label="Warm-ARAMs" value={stats.warmGamesPlayed} />
            <Metric label="Längste Pechsträhne" value={stats.longestLossStreak} />
          </dl>
          <ul className="mt-4 space-y-2">
            {stats.series.slice(0, 4).map((s) => (
              <li key={`${s.evening.id}-${s.series.groupNo}`} className="flex items-center justify-between text-sm">
                <Link href={`/abende/${s.evening.id}`} className="hover:text-gold-100">
                  {formatDateDE(s.evening.date)}
                </Link>
                {s.series.completed ? (
                  <Badge variant="gold">Sieg nach {s.series.lossesBeforeWin} N.</Badge>
                ) : (
                  <Badge variant="maybe">läuft · {s.series.aaaLosses} N.</Badge>
                )}
              </li>
            ))}
            {stats.series.length === 0 && <li className="text-sm text-ice-300/70">Noch keine Serien gespielt.</li>}
          </ul>
          <Link href="/statistik" className={buttonVariants({ variant: "ghost", size: "sm", className: "mt-3" })}>
            Zur Statistik →
          </Link>
        </Card>
      </div>
    </div>
  );
}

function StatTile({
  icon,
  value,
  label,
  hint,
}: {
  icon: React.ReactNode;
  value: React.ReactNode;
  label: string;
  hint?: React.ReactNode;
}) {
  return (
    <Card className="p-4">
      <div className="text-gold-400 [&_svg]:size-5">{icon}</div>
      <p className="mt-2 font-display text-2xl font-bold text-gold-100 sm:text-3xl">{value}</p>
      <p className="text-xs uppercase tracking-widest text-ice-300/70">{label}</p>
      {hint && <div className="mt-2">{hint}</div>}
    </Card>
  );
}

function Metric({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-md border border-abyss-600/60 bg-abyss-900/50 p-2.5">
      <dt className="text-[11px] uppercase tracking-wider text-ice-300/70">{label}</dt>
      <dd className="font-display text-xl font-bold text-gold-100">{value}</dd>
    </div>
  );
}
