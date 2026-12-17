"use client";

import { CalendarClock, Lock, Play, Unlock, UserPlus } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AaaStatusCard } from "@/components/aaa-status-card";
import { ActionButton, ActionForm, SubmitButton } from "@/components/action-form";
import { useData } from "@/components/data-provider";
import { GamePanel } from "@/components/game-panel";
import { GroupList } from "@/components/group-list";
import { WhenReady } from "@/components/session-ui";
import { SignupPanel } from "@/components/signup-panel";
import { EveningStatusBadge } from "@/components/status-badges";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { formatDateDE, formatTimeDE } from "@/lib/time";
import { buildEveningView, myRegistrationStatus } from "@/lib/views";

export function EveningDetailView() {
  return (
    <WhenReady>
      <EveningDetail />
    </WhenReady>
  );
}

function NotFoundCard() {
  return (
    <Card className="py-10 text-center">
      <p className="font-display text-2xl text-gold-100">Abend nicht gefunden</p>
      <p className="mt-2 text-ice-300/80">Dieser ARAM-Abend existiert nicht (mehr).</p>
      <Link href="/abende/" className={buttonVariants({ variant: "gold", className: "mt-5" })}>
        Alle Abende
      </Link>
    </Card>
  );
}

function EveningDetail() {
  const id = useSearchParams().get("id");
  const { snapshot, now, me, staffRole, commands } = useData();
  const evening = snapshot.evenings.find((e) => e.id === id);
  if (!evening) return <NotFoundCard />;

  const view = buildEveningView(snapshot, evening, now);
  const manage = staffRole !== null;
  const { gate, status } = view;
  const multi = view.series.length > 1;
  const recordBlocked = evening.closedAt
    ? "Der Abend ist beendet."
    : !gate.allowed
      ? gate.reason
      : !evening.startedAt
        ? "Starte zuerst den Abend."
        : null;
  const fields = { eveningId: evening.id };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/abende/" className="text-xs uppercase tracking-widest text-ice-300/60 hover:text-ice-100">
            ← Alle Abende
          </Link>
          <h1 className="mt-1 font-display text-3xl font-bold text-gold-gradient sm:text-4xl">{evening.title}</h1>
          <p className="mt-1 flex items-center gap-2 text-lg text-ice-200">
            <CalendarClock className="size-5 text-hextech-400" />
            {formatDateDE(evening.date, { long: true })} · {evening.startTime} Uhr
          </p>
          {evening.notes && <p className="mt-2 max-w-2xl text-ice-300/80">{evening.notes}</p>}
        </div>
        <EveningStatusBadge status={status} />
      </header>

      {/* 18-Uhr-Regel */}
      {!evening.startedAt && !evening.closedAt && (
        <Card className={gate.allowed ? "border-win/40" : "border-loss/40"}>
          <p className="text-sm">
            <strong className={gate.allowed ? "text-win" : "text-loss"}>
              {gate.allowed ? "AAA darf gestartet werden." : "Noch kein AAA möglich."}
            </strong>{" "}
            <span className="text-ice-300/80">{gate.reason}</span>
          </p>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="space-y-4">
          {status !== "abgeschlossen" && (
            <Card>
              <CardHeader>
                <CardTitle>Einschreibung</CardTitle>
                <Badge variant="muted">{view.confirmedCount} angemeldet</Badge>
              </CardHeader>
              <SignupPanel
                eveningId={evening.id}
                me={me}
                myStatus={myRegistrationStatus(view, me?.id ?? null)}
                open={evening.registrationOpen && !evening.closedAt}
              />
            </Card>
          )}
          <GroupList
            eveningId={evening.id}
            groups={view.groups}
            maybe={view.maybe}
            declined={view.declined}
            manage={manage}
            me={me?.id ?? null}
          />
        </section>

        <section className="space-y-4">
          {view.series.map((s) => (
            <AaaStatusCard key={s.groupNo} series={s} started={Boolean(evening.startedAt)} showGroup={multi} />
          ))}
          {view.series.map((s) => (
            <GamePanel
              key={s.groupNo}
              eveningId={evening.id}
              series={s}
              canRecord={recordBlocked === null}
              blockedReason={recordBlocked}
              manage={manage}
              showGroup={multi}
            />
          ))}

          {manage ? (
            <Card className="border-gold-700/70">
              <CardHeader>
                <CardTitle>Organisator</CardTitle>
                <Badge variant="gold">Verwaltung</Badge>
              </CardHeader>
              <div className="space-y-4">
                {!evening.startedAt && !evening.closedAt && (
                  <ActionButton
                    action={commands.startEvening}
                    fields={fields}
                    variant="gold"
                    size="lg"
                    className="w-full"
                    disabled={!gate.allowed}
                    title={gate.allowed ? undefined : gate.reason}
                  >
                    <Play /> Abend starten
                  </ActionButton>
                )}
                {evening.startedAt && (
                  <p className="text-sm text-ice-300/80">Gestartet um {formatTimeDE(evening.startedAt)} Uhr.</p>
                )}

                <ActionForm action={commands.addPlayer} fields={fields} resetOnSuccess className="space-y-2">
                  <Label htmlFor="add-name">Spieler manuell hinzufügen</Label>
                  <div className="flex gap-2">
                    <Input id="add-name" name="name" required minLength={2} maxLength={32} placeholder="Summoner Name" />
                    <Select name="status" defaultValue="angemeldet" className="w-36" aria-label="Status">
                      <option value="angemeldet">Angemeldet</option>
                      <option value="vielleicht">Vielleicht</option>
                      <option value="abgemeldet">Abgemeldet</option>
                    </Select>
                  </div>
                  <SubmitButton variant="outline">
                    <UserPlus /> Hinzufügen
                  </SubmitButton>
                </ActionForm>

                <div className="flex flex-wrap gap-2 border-t border-abyss-600/60 pt-4">
                  {!evening.closedAt && (
                    <ActionButton
                      action={commands.toggleRegistration}
                      fields={{ ...fields, open: String(!evening.registrationOpen) }}
                      variant="outline"
                      size="sm"
                    >
                      {evening.registrationOpen ? (
                        <>
                          <Lock /> Anmeldung schließen
                        </>
                      ) : (
                        <>
                          <Unlock /> Anmeldung öffnen
                        </>
                      )}
                    </ActionButton>
                  )}
                  {evening.closedAt ? (
                    <ActionButton action={commands.reopenEvening} fields={fields} variant="outline" size="sm">
                      Abend wieder öffnen
                    </ActionButton>
                  ) : (
                    <ActionButton
                      action={commands.closeEvening}
                      fields={fields}
                      variant="outline"
                      size="sm"
                      confirm="Abend wirklich beenden? (§ 1: eigentlich wird bis zum Sieg gespielt …)"
                    >
                      Abend beenden
                    </ActionButton>
                  )}
                  {staffRole === "admin" && (
                    <ActionButton
                      action={commands.deleteEvening}
                      fields={fields}
                      variant="destructive"
                      size="sm"
                      confirm="Abend inkl. aller Anmeldungen und Ergebnisse endgültig löschen?"
                    >
                      Löschen
                    </ActionButton>
                  )}
                </div>
              </div>
            </Card>
          ) : (
            <p className="text-center text-xs text-ice-300/50">
              Ergebnisse werden vom{" "}
              <Link href="/organisator/" className="underline">
                Organisator
              </Link>{" "}
              erfasst.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
