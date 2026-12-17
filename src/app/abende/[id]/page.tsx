import { CalendarClock, Lock, Play, Unlock, UserPlus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  addPlayerAction,
  closeEveningAction,
  deleteEveningAction,
  reopenEveningAction,
  startEveningAction,
  toggleRegistrationAction,
} from "@/app/actions";
import { AaaStatusCard } from "@/components/aaa-status-card";
import { ActionButton, ActionForm, SubmitButton } from "@/components/action-form";
import { GamePanel } from "@/components/game-panel";
import { GroupList } from "@/components/group-list";
import { PageSkeleton } from "@/components/skeleton";
import { SignupPanel } from "@/components/signup-panel";
import { EveningStatusBadge } from "@/components/status-badges";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { canManage, getSession, isAdmin } from "@/lib/auth";
import { getEveningView, getPlayer } from "@/lib/services";
import { formatDateDE, formatTimeDE } from "@/lib/time";
import { idSchema } from "@/lib/validation";

export default function EveningPage({ params }: PageProps<"/abende/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EveningContent params={params} />
    </Suspense>
  );
}

async function EveningContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const [view, session] = await Promise.all([getEveningView(id), getSession()]);
  if (!view) notFound();
  const me = await getPlayer(session.playerId);
  const manage = canManage(session);
  const { evening, gate, status } = view;
  const myStatus =
    [...view.groups.flatMap((g) => g.members), ...view.maybe, ...view.declined].find(
      (v) => v.player.id === me?.id,
    )?.registration.status ?? null;
  const multi = view.series.length > 1;
  const recordBlocked = evening.closedAt
    ? "Der Abend ist beendet."
    : !gate.allowed
      ? gate.reason
      : !evening.startedAt
        ? "Starte zuerst den Abend."
        : null;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/abende" className="text-xs uppercase tracking-widest text-ice-300/60 hover:text-ice-100">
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
                myStatus={myStatus}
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

          {manage && (
            <Card className="border-gold-700/70">
              <CardHeader>
                <CardTitle>Organisator</CardTitle>
                <Badge variant="gold">Verwaltung</Badge>
              </CardHeader>
              <div className="space-y-4">
                {!evening.startedAt && !evening.closedAt && (
                  <ActionButton
                    action={startEveningAction}
                    fields={{ eveningId: evening.id }}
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

                <ActionForm action={addPlayerAction} fields={{ eveningId: evening.id }} resetOnSuccess className="space-y-2">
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
                      action={toggleRegistrationAction}
                      fields={{ eveningId: evening.id, open: String(!evening.registrationOpen) }}
                      variant="outline"
                      size="sm"
                    >
                      {evening.registrationOpen ? <><Lock /> Anmeldung schließen</> : <><Unlock /> Anmeldung öffnen</>}
                    </ActionButton>
                  )}
                  {evening.closedAt ? (
                    <ActionButton action={reopenEveningAction} fields={{ eveningId: evening.id }} variant="outline" size="sm">
                      Abend wieder öffnen
                    </ActionButton>
                  ) : (
                    <ActionButton
                      action={closeEveningAction}
                      fields={{ eveningId: evening.id }}
                      variant="outline"
                      size="sm"
                      confirm="Abend wirklich beenden? (§ 1: eigentlich wird bis zum Sieg gespielt …)"
                    >
                      Abend beenden
                    </ActionButton>
                  )}
                  {isAdmin(session) && (
                    <ActionButton
                      action={deleteEveningAction}
                      fields={{ eveningId: evening.id }}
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
          )}
          {!manage && (
            <p className="text-center text-xs text-ice-300/50">
              Ergebnisse werden vom <Link href="/organisator" className="underline">Organisator</Link> erfasst.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
