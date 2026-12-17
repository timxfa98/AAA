"use client";

import { LogIn, UserCheck } from "lucide-react";
import { useData } from "@/components/data-provider";
import { ActionButton, ActionForm, SubmitButton } from "@/components/action-form";
import { RegistrationBadge } from "@/components/status-badges";
import { Input, Label, Select } from "@/components/ui/input";
import type { Player, RegistrationStatus } from "@/lib/types";

/**
 * Einschreibung für Spieler:
 * - Unbekanntes Gerät: Spielername + Status eingeben.
 * - Bekannter Spieler: Ein-Klick-Einschreibung / Status ändern / austragen.
 */
export function SignupPanel({
  eveningId,
  me,
  myStatus,
  open,
}: {
  eveningId: string;
  me: Player | null;
  myStatus: RegistrationStatus | null;
  open: boolean;
}) {
  const { commands } = useData();
  if (!open) {
    return <p className="text-sm text-ice-300/70">Die Anmeldung für diesen Abend ist geschlossen.</p>;
  }

  if (me) {
    const others = (["angemeldet", "vielleicht", "abgemeldet"] as const).filter((s) => s !== myStatus);
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <UserCheck className="size-4 text-hextech-400" />
          <span>
            Du bist <strong className="text-gold-100">{me.name}</strong>
          </span>
          {myStatus ? <RegistrationBadge status={myStatus} /> : <span className="text-ice-300/60">– noch nicht eingetragen</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          {others.map((s) => (
            <ActionButton
              key={s}
              action={commands.quickJoin}
              fields={{ eveningId, status: s }}
              variant={s === "angemeldet" ? "gold" : s === "abgemeldet" ? "destructive" : "outline"}
              size={s === "angemeldet" ? "lg" : "default"}
            >
              {s === "angemeldet" ? (
                <>
                  <LogIn /> Mit einem Klick einschreiben
                </>
              ) : s === "vielleicht" ? (
                "Vielleicht"
              ) : (
                "Austragen"
              )}
            </ActionButton>
          ))}
        </div>
        <ActionButton action={commands.forgetMe} variant="ghost" size="sm">
          Nicht {me.name}?
        </ActionButton>
      </div>
    );
  }

  return (
    <ActionForm action={commands.signUp} fields={{ eveningId }} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
            <div>
              <Label htmlFor={`name-${eveningId}`}>Summoner Name</Label>
              <Input
                id={`name-${eveningId}`}
                name="name"
                required
                minLength={2}
                maxLength={32}
                placeholder="z. B. PentaStealer#EUW"
                autoComplete="nickname"
              />
            </div>
            <div>
              <Label htmlFor={`status-${eveningId}`}>Status</Label>
              <Select id={`status-${eveningId}`} name="status" defaultValue="angemeldet">
                <option value="angemeldet">Angemeldet</option>
                <option value="vielleicht">Vielleicht</option>
              </Select>
            </div>
          </div>
          <SubmitButton variant="gold" size="lg" className="w-full sm:w-auto" pendingText="Wird eingetragen…">
            <LogIn /> Für den Abend einschreiben
          </SubmitButton>
    </ActionForm>
  );
}
