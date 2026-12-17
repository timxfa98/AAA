import { CalendarPlus, Crown, LogOut, ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { createEveningAction, loginAction, logoutAction } from "@/app/actions";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { PageSkeleton } from "@/components/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { canManage, getSession, loginConfigured } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/db";
import { todayInZone } from "@/lib/time";
import { ROLE_LABEL } from "@/lib/types";

export const metadata: Metadata = { title: "Organisator" };

export default function OrganizerPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="flex items-center gap-3">
        <Crown className="size-8 text-gold-400" />
        <div>
          <h1 className="font-display text-3xl font-bold text-gold-gradient">Organisator-Bereich</h1>
          <p className="text-ice-300/80">Abende planen, Spieler verwalten, Ergebnisse erfassen.</p>
        </div>
      </header>
      <Suspense fallback={<PageSkeleton />}>
        <OrganizerContent />
      </Suspense>
    </div>
  );
}

async function OrganizerContent() {
  const session = await getSession();
  const login = loginConfigured();

  if (!canManage(session)) {
    return (
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Anmelden</CardTitle>
            <CardDescription>Nur für Organisatoren und Administratoren.</CardDescription>
          </div>
        </CardHeader>
        {!login.ok ? (
          <p className="flex items-start gap-2 text-sm text-maybe">
            <ShieldAlert className="size-4 shrink-0" />
            Login ist noch nicht eingerichtet. Setze ORGANIZER_PASSWORD (und/oder ADMIN_PASSWORD) sowie SESSION_SECRET
            als Umgebungsvariablen.
          </p>
        ) : (
          <ActionForm action={loginAction} className="space-y-3">
                <div>
                  <Label htmlFor="password">Passwort</Label>
                  <Input id="password" name="password" type="password" required autoComplete="current-password" />
                </div>
                {login.devFallback && (
                  <p className="text-xs text-ice-300/60">
                    Entwicklungsmodus: Ohne gesetzte Passwörter lautet das Admin-Passwort <code>aram</code>.
                  </p>
                )}
                <SubmitButton variant="gold">
                  <Crown /> Anmelden
                </SubmitButton>
          </ActionForm>
        )}
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="gold">{ROLE_LABEL[session.staffRole!]}</Badge>
          <Badge variant={isSupabaseConfigured() ? "win" : "maybe"}>
            Speicher: {isSupabaseConfigured() ? "Supabase" : "lokale Datei (.data/db.json)"}
          </Badge>
          <form action={logoutAction} className="ml-auto">
            <Button type="submit" variant="ghost" size="sm">
              <LogOut /> Abmelden
            </Button>
          </form>
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarPlus className="size-5 text-hextech-400" /> Neuen ARAM-Abend planen
          </CardTitle>
        </CardHeader>
        <ActionForm action={createEveningAction} className="space-y-4">
              <div>
                <Label htmlFor="title">Titel</Label>
                <Input id="title" name="title" required maxLength={80} defaultValue="ARAM Night" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="date">Datum</Label>
                  <Input id="date" name="date" type="date" required min={todayInZone()} defaultValue={todayInZone()} />
                </div>
                <div>
                  <Label htmlFor="startTime">Startzeit (ab 18:00)</Label>
                  <Input id="startTime" name="startTime" type="time" required min="18:00" defaultValue="18:00" />
                </div>
              </div>
              <div>
                <Label htmlFor="notes">Notizen (optional)</Label>
                <Textarea id="notes" name="notes" maxLength={500} placeholder="Discord-Channel, Snacks, Ausreden …" />
              </div>
              <SubmitButton variant="gold">
                <CalendarPlus /> Abend anlegen
              </SubmitButton>
        </ActionForm>
      </Card>
    </div>
  );
}
