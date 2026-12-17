import { Flame, RotateCcw, Snowflake, Trophy } from "lucide-react";
import { useData } from "@/components/data-provider";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { SeriesState } from "@/lib/aaa";
import { REQUIRED_AAA_WINS } from "@/lib/config";

/** "AAA – Status 0 / 1" wie in der Anforderung skizziert. */
export function AaaStatusCard({
  series,
  started,
  showGroup,
}: {
  series: SeriesState;
  started: boolean;
  showGroup?: boolean;
}) {
  const { snapshot } = useData();
  const { mode, round, roundLosses, newcomerIds, warmGame } = series;
  const wins = mode === "completed" ? REQUIRED_AAA_WINS : 0;
  const losses = `${roundLosses} Niederlage${roundLosses === 1 ? "" : "n"}`;
  const newcomers = newcomerIds
    .map((id) => snapshot.players.find((p) => p.id === id)?.name ?? "Neuer Spieler")
    .join(", ");
  const badge =
    mode === "completed" ? (
      <Badge variant="gold">Abgeschlossen</Badge>
    ) : mode === "aaa" && round > 1 ? (
      <Badge variant="maybe" pulse>
        Neustart
      </Badge>
    ) : mode === "aaa" ? (
      <Badge variant="maybe" pulse>
        Aktiv
      </Badge>
    ) : started ? (
      <Badge variant="default" pulse>
        Warm-ARAM
      </Badge>
    ) : (
      <Badge variant="muted">Wartet</Badge>
    );

  return (
    <Card className={mode === "completed" ? "border-gold-400/70" : undefined}>
      <CardHeader className="mb-2">
        <CardTitle className="flex items-center gap-2">
          {mode === "completed" ? (
            <Trophy className="size-5 text-gold-400" />
          ) : mode === "aaa" && round > 1 ? (
            <RotateCcw className="size-5 text-maybe" />
          ) : mode === "aaa" ? (
            <Flame className="size-5 text-maybe" />
          ) : (
            <Snowflake className="size-5 text-ice-400" />
          )}
          AAA-Status{showGroup ? ` · Gruppe ${series.groupNo}` : ""}
        </CardTitle>
        {badge}
      </CardHeader>
      <p
        className={`font-display text-4xl font-bold ${mode === "completed" ? "text-gold-gradient" : "text-win"}`}
      >
        {wins} / {REQUIRED_AAA_WINS}
      </p>
      <p className="mb-3 text-xs uppercase tracking-widest text-ice-300/70">
        Benötigte Siege für den Abschluss
      </p>
      <Progress value={wins} max={REQUIRED_AAA_WINS} tone="win" label="AAA-Fortschritt" />
      <p className="mt-3 text-sm text-ice-300/80">
        {mode === "completed"
          ? `Serie gewonnen nach ${losses}${round > 1 ? ` (Durchgang ${round})` : ""}. Ehre, wem Ehre gebührt.`
          : newcomerIds.length > 0
            ? `Neu in der Lobby: ${newcomers}. Das AAA beginnt für alle von vorne – ohne Warm-ARAM (§ 7).`
            : mode === "aaa" && round > 1
              ? `Neustart nach § 7 (Durchgang ${round}): Die Serie läuft bis zum nächsten Sieg. Bisher ${losses}.`
              : mode === "aaa"
                ? `Die Serie läuft, bis mindestens ein AAA-Sieg erzielt wurde. Bisher ${losses}.`
            : started
              ? "Als Nächstes: das Warm-ARAM. Ein Sieg zählt nicht (§ 2)."
              : "Die Serie beginnt nach dem Warm-ARAM – frühestens um 18:00 Uhr."}
      </p>
      {warmGame && (
        <p className="mt-1 text-xs text-ice-300/60">
          Warm-ARAM: {warmGame.result === "win" ? "gewonnen (zählt nicht)" : "verloren"}
        </p>
      )}
    </Card>
  );
}
