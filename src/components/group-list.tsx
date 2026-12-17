"use client";

import { Shield, UserMinus, Users } from "lucide-react";
import { useData } from "@/components/data-provider";
import { ActionButton } from "@/components/action-form";
import { RegistrationBadge } from "@/components/status-badges";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { Group } from "@/lib/aaa";
import { MAX_GROUP_SIZE } from "@/lib/config";
import type { RegistrationView } from "@/lib/views";
import { cn } from "@/lib/utils";

function PlayerRow({
  view,
  eveningId,
  manage,
  me,
}: {
  view: RegistrationView;
  eveningId: string;
  manage: boolean;
  me: string | null;
}) {
  const { player, registration } = view;
  const { commands } = useData();
  return (
    <li
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-lg border border-abyss-600/70 bg-abyss-900/60 px-3 py-2 transition-colors hover:border-hextech-500/60",
        player.id === me && "border-gold-400/60",
      )}
    >
      <span className="grid size-8 place-items-center rounded-full border border-gold-700/70 bg-abyss-800 font-display text-sm text-gold-300">
        {player.name.slice(0, 1).toUpperCase()}
      </span>
      <span className="min-w-0 flex-1 truncate text-base font-medium">
        {player.name}
        {player.id === me && <span className="ml-2 text-xs text-gold-400">(du)</span>}
      </span>
      <RegistrationBadge status={registration.status} />
      {manage && (
        <div className="flex gap-1">
          {registration.status !== "angemeldet" && (
            <ActionButton
              action={commands.setPlayerStatus}
              fields={{ eveningId, playerId: player.id, status: "angemeldet" }}
              size="sm"
              variant="ghost"
              title="Auf angemeldet setzen"
            >
              ✓
            </ActionButton>
          )}
          {registration.status !== "abgemeldet" && (
            <ActionButton
              action={commands.setPlayerStatus}
              fields={{ eveningId, playerId: player.id, status: "abgemeldet" }}
              size="sm"
              variant="ghost"
              title="Abmelden"
            >
              ✗
            </ActionButton>
          )}
          <ActionButton
            action={commands.removePlayer}
            fields={{ eveningId, playerId: player.id }}
            size="sm"
            variant="destructive"
            title="Spieler entfernen"
            aria-label={`${player.name} entfernen`}
            confirm={`${player.name} wirklich von diesem Abend entfernen?`}
          >
            <UserMinus />
          </ActionButton>
        </div>
      )}
    </li>
  );
}

export function GroupList({
  eveningId,
  groups,
  maybe,
  declined,
  manage,
  me,
}: {
  eveningId: string;
  groups: Group[];
  maybe: RegistrationView[];
  declined: RegistrationView[];
  manage: boolean;
  me: string | null;
}) {
  return (
    <div className="space-y-4">
      {groups.length === 0 && (
        <Card>
          <p className="text-ice-300/80">Noch niemand angemeldet. Sei der Erste in der Lobby!</p>
        </Card>
      )}
      {groups.map((g) => (
        <Card key={g.groupNo} className={g.full ? "border-gold-400/50" : undefined}>
          <CardHeader className="mb-3">
            <CardTitle className="flex items-center gap-2">
              <Shield className="size-5 text-hextech-400" /> Gruppe {g.groupNo}
            </CardTitle>
            {g.full ? (
              <Badge variant="gold">Vollständig</Badge>
            ) : (
              <Badge variant="maybe">{MAX_GROUP_SIZE - g.members.length} frei</Badge>
            )}
          </CardHeader>
          <Progress value={g.members.length} max={MAX_GROUP_SIZE} label={`Gruppe ${g.groupNo} Belegung`} />
          <p className="mb-3 mt-1.5 text-xs text-ice-300/70">
            {g.members.length} / {MAX_GROUP_SIZE} Spieler
            {g.full && " – Die Gruppe ist vollständig."}
          </p>
          <ul className="space-y-2">
            {g.members.map((m) => (
              <PlayerRow
                key={m.player.id}
                view={m}
                eveningId={eveningId}
                manage={manage}
                me={me}
              />
            ))}
          </ul>
        </Card>
      ))}

      {(maybe.length > 0 || declined.length > 0) && (
        <Card>
          <CardHeader className="mb-3">
            <CardTitle className="flex items-center gap-2">
              <Users className="size-5 text-ice-400" /> Weitere Rückmeldungen
            </CardTitle>
          </CardHeader>
          <ul className="space-y-2">
            {[...maybe, ...declined].map((v) => (
              <PlayerRow key={v.player.id} view={v} eveningId={eveningId} manage={manage} me={me} />
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
