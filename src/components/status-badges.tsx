import { Badge } from "@/components/ui/badge";
import {
  EVENING_STATUS_LABEL,
  STATUS_LABEL,
  type EveningStatus,
  type GameResult,
  type GameType,
  type RegistrationStatus,
} from "@/lib/types";

export function RegistrationBadge({ status }: { status: RegistrationStatus }) {
  const variant = status === "angemeldet" ? "win" : status === "vielleicht" ? "maybe" : "loss";
  return <Badge variant={variant}>{STATUS_LABEL[status]}</Badge>;
}

export function EveningStatusBadge({ status }: { status: EveningStatus }) {
  const variant = {
    geplant: "muted",
    anmeldung_offen: "maybe",
    aktiv: "hextech",
    abgeschlossen: "gold",
  } as const;
  return (
    <Badge variant={variant[status]} pulse={status === "aktiv" || status === "anmeldung_offen"}>
      {EVENING_STATUS_LABEL[status]}
    </Badge>
  );
}

export function GameTypeBadge({ type }: { type: GameType }) {
  return type === "warm" ? (
    <Badge variant="default">Warm-ARAM</Badge>
  ) : (
    <Badge variant="gold">AAA</Badge>
  );
}

export function ResultBadge({ result }: { result: GameResult }) {
  return result === "win" ? <Badge variant="win">Sieg</Badge> : <Badge variant="loss">Niederlage</Badge>;
}
