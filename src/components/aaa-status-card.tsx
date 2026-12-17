import { Flame, Snowflake, Trophy } from "lucide-react";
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
  const { mode, aaaWins, aaaLosses, warmGame } = series;
  const badge =
    mode === "completed" ? (
      <Badge variant="gold">Abgeschlossen</Badge>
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
        {Math.min(aaaWins, REQUIRED_AAA_WINS)} / {REQUIRED_AAA_WINS}
      </p>
      <p className="mb-3 text-xs uppercase tracking-widest text-ice-300/70">
        Benötigte Siege für den Abschluss
      </p>
      <Progress value={Math.min(aaaWins, REQUIRED_AAA_WINS)} max={REQUIRED_AAA_WINS} tone="win" label="AAA-Fortschritt" />
      <p className="mt-3 text-sm text-ice-300/80">
        {mode === "completed"
          ? `Serie gewonnen nach ${aaaLosses} Niederlage${aaaLosses === 1 ? "" : "n"}. Ehre, wem Ehre gebührt.`
          : mode === "aaa"
            ? `Die Serie läuft, bis mindestens ein AAA-Sieg erzielt wurde. Bisher ${aaaLosses} Niederlage${aaaLosses === 1 ? "" : "n"}.`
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
