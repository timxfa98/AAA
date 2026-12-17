"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/config";
import { createCommands, type Commands } from "@/lib/data/commands";
import { demoSource } from "@/lib/data/demo";
import { live } from "@/lib/data/live";
import type { DataSource, StaffRole } from "@/lib/data/source";
import { supabaseSource } from "@/lib/data/supabase";
import type { Player, Role } from "@/lib/types";
import { EMPTY_SNAPSHOT, type Snapshot } from "@/lib/views";

const DEVICE_KEY = "aram-night.device";
const PLAYER_KEY = "aram-night.player";
const POLL_MS = 20_000;

const source: DataSource = SUPABASE_URL && SUPABASE_ANON_KEY ? supabaseSource : demoSource;

interface DataContextValue {
  source: DataSource["kind"];
  ready: boolean;
  error: string | null;
  snapshot: Snapshot;
  /** Zeitpunkt des letzten Ladens (für zeitabhängige Regeln wie 18 Uhr) */
  now: Date;
  me: Player | null;
  staffRole: StaffRole | null;
  role: Role;
  commands: Commands;
  refresh: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);


function deviceId(): string {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

/** Lädt alle Daten im Browser, hält sie aktuell und stellt die Befehle bereit. */
export function DataProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [snapshot, setSnapshot] = useState<Snapshot>(EMPTY_SNAPSHOT);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  // Gerätelokal gemerkter Spieler. Beim Prerendern null; "me" bleibt ohnehin null, bis Daten geladen sind.
  const [playerId, setPlayerIdState] = useState<string | null>(() => {
    const id = typeof window === "undefined" ? null : localStorage.getItem(PLAYER_KEY);
    live.setPlayerId(id);
    return id;
  });
  const [staffRole, setStaffRole] = useState<StaffRole | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await source.load();
      live.setSnapshot(data);
      setSnapshot(data);
      setError(null);
    } catch (e) {
      console.error(e);
      setError("Daten konnten nicht geladen werden. Prüfe die Verbindung.");
    } finally {
      setNow(new Date());
      setReady(true);
    }
  }, []);

  useEffect(() => {
    source
      .currentStaffRole()
      .catch(() => null)
      .then((r) => {
        live.setRole(r);
        setStaffRole(r);
      });
    // Daten aus externer Quelle laden (setState erfolgt asynchron nach dem Fetch)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
    const timer = setInterval(() => void refresh(), POLL_MS);
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [refresh]);

  const commands = useMemo(
    () =>
      createCommands({
        source,
        snapshot: live.snapshot,
        deviceId,
        playerId: live.playerId,
        setPlayerId: (id) => {
          if (id) localStorage.setItem(PLAYER_KEY, id);
          else localStorage.removeItem(PLAYER_KEY);
          live.setPlayerId(id);
          setPlayerIdState(id);
        },
        staffRole: live.role,
        setStaffRole: (r) => {
          live.setRole(r);
          setStaffRole(r);
        },
        refresh,
        navigate: (href) => router.push(href),
      }),
    [refresh, router],
  );

  const me = snapshot.players.find((p) => p.id === playerId) ?? null;
  const value: DataContextValue = {
    source: source.kind,
    ready,
    error,
    snapshot,
    now,
    me,
    staffRole,
    role: staffRole ?? (me ? "player" : "guest"),
    commands,
    refresh,
  };
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData muss innerhalb von <DataProvider> verwendet werden.");
  return ctx;
}
