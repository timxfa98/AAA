"use client";

import { CalendarPlus, Crown, LogOut } from "lucide-react";
import { ActionButton, ActionForm, SubmitButton } from "@/components/action-form";
import { useData } from "@/components/data-provider";
import { WhenReady } from "@/components/session-ui";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { DEMO_PASSWORD } from "@/lib/config";
import { todayInZone } from "@/lib/time";
import { ROLE_LABEL } from "@/lib/types";

export function OrganizerView() {
  return (
    <WhenReady>
      <OrganizerContent />
    </WhenReady>
  );
}

function OrganizerContent() {
  const { staffRole, source, commands, now } = useData();
  const demo = source === "demo";

  if (!staffRole) {
    return (
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Anmelden</CardTitle>
            <CardDescription>Nur für Organisatoren und Administratoren.</CardDescription>
          </div>
        </CardHeader>
        <ActionForm action={commands.login} className="space-y-3">
          {!demo && (
            <div>
              <Label htmlFor="email">E-Mail</Label>
              <Input id="email" name="email" type="email" required autoComplete="username" />
            </div>
          )}
          <div>
            <Label htmlFor="password">Passwort</Label>
            <Input id="password" name="password" type="password" required autoComplete="current-password" />
          </div>
          {demo && (
            <p className="text-xs text-ice-300/60">
              Demo-Modus: Das Organisator-Passwort lautet <code>{DEMO_PASSWORD}</code>.
            </p>
          )}
          <SubmitButton variant="gold">
            <Crown /> Anmelden
          </SubmitButton>
        </ActionForm>
      </Card>
    );
  }

  const today = todayInZone(now);
  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="gold">{ROLE_LABEL[staffRole]}</Badge>
          <Badge variant={demo ? "maybe" : "win"}>
            Speicher: {demo ? "Demo (dieser Browser)" : "Supabase"}
          </Badge>
          <ActionButton action={commands.logout} variant="ghost" size="sm" formClassName="ml-auto">
            <LogOut /> Abmelden
          </ActionButton>
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarPlus className="size-5 text-hextech-400" /> Neuen ARAM-Abend planen
          </CardTitle>
        </CardHeader>
        <ActionForm action={commands.createEvening} className="space-y-4">
          <div>
            <Label htmlFor="title">Titel</Label>
            <Input id="title" name="title" required maxLength={80} defaultValue="ARAM am Abend" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="date">Datum</Label>
              <Input id="date" name="date" type="date" required min={today} defaultValue={today} />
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
