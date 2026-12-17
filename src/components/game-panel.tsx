"use client";

import { Undo2 } from "lucide-react";
import { useData } from "@/components/data-provider";
import { ActionButton } from "@/components/action-form";
import { GameTypeBadge, ResultBadge } from "@/components/status-badges";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import type { SeriesState } from "@/lib/aaa";
import { formatTimeDE } from "@/lib/time";

/** Ergebniserfassung (Organisator) und Spielhistorie einer Gruppe. */
export function GamePanel({
  eveningId,
  series,
  canRecord,
  blockedReason,
  manage,
  showGroup,
}: {
  eveningId: string;
  series: SeriesState;
  canRecord: boolean;
  blockedReason: string | null;
  manage: boolean;
  showGroup: boolean;
}) {
  const { commands } = useData();
  const next = series.nextGameType;
  const fields = { eveningId, groupNo: series.groupNo };
  return (
    <Card>
      <CardHeader className="mb-3">
        <CardTitle>Spielhistorie{showGroup ? ` · Gruppe ${series.groupNo}` : ""}</CardTitle>
        <span className="text-xs text-ice-300/60">{series.games.length} Spiele</span>
      </CardHeader>

      {series.games.length === 0 ? (
        <p className="text-sm text-ice-300/70">Noch keine Spiele erfasst.</p>
      ) : (
        <ol className="space-y-2">
          {series.games.map((g, i) => {
            const prev = series.games[i - 1];
            const restart = prev?.type === "aaa" && prev.result === "win";
            return (
            <li key={g.id} className="space-y-2">
              {restart && <RestartMarker />}
              <div className="flex items-center gap-3 rounded-lg border border-abyss-600/60 bg-abyss-900/50 px-3 py-2">
              <span className="w-6 font-display text-gold-400">{g.seq}</span>
              <GameTypeBadge type={g.type} />
              <ResultBadge result={g.result} />
              {g.type === "warm" && g.result === "win" && (
                <span className="text-xs text-ice-300/60">zählt nicht</span>
              )}
              <span className="ml-auto text-xs text-ice-300/60">{formatTimeDE(g.createdAt)} Uhr</span>
              </div>
            </li>
            );
          })}
          {series.newcomerIds.length > 0 && (
            <li>
              <RestartMarker />
            </li>
          )}
        </ol>
      )}

      {manage && (
        <div className="mt-4 border-t border-abyss-600/60 pt-4">
          {next ? (
            <>
              <p className="mb-2 text-sm">
                Nächstes Spiel: <GameTypeBadge type={next} />{" "}
                {next === "warm" && <span className="text-xs text-ice-300/60">(automatisch, § 2)</span>}
              </p>
              {canRecord ? (
                <div className="flex flex-wrap gap-2">
                  <ActionButton action={commands.recordGame} fields={{ ...fields, result: "win" }} variant="win" size="lg">
                    Sieg
                  </ActionButton>
                  <ActionButton action={commands.recordGame} fields={{ ...fields, result: "loss" }} variant="loss" size="lg">
                    Niederlage
                  </ActionButton>
                </div>
              ) : (
                <p className="text-sm text-maybe">{blockedReason}</p>
              )}
            </>
          ) : (
            <p className="text-sm text-gold-300">Serie abgeschlossen – keine weiteren Spiele nötig. GG!</p>
          )}
          {series.games.length > 0 && (
            <ActionButton
              action={commands.undoLastGame}
              fields={fields}
              variant="ghost"
              size="sm"
              formClassName="mt-3"
              confirm="Letztes Spiel wirklich entfernen?"
            >
              <Undo2 /> Letztes Spiel rückgängig
            </ActionButton>
          )}
        </div>
      )}
    </Card>
  );
}

/** Trennlinie in der Historie: neuer Spieler in der Lobby → AAA von vorne (§ 7). */
function RestartMarker() {
  return (
    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-maybe">
      <span className="h-px flex-1 bg-maybe/40" />
      Neuer Spieler · AAA von vorne (§ 7)
      <span className="h-px flex-1 bg-maybe/40" />
    </p>
  );
}
