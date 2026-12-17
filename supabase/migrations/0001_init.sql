-- ARAM Night – The AAA Experience
-- Initiales Datenbankschema für Supabase (PostgreSQL)
--
-- Zugriff erfolgt ausschließlich serverseitig über den Service-Role-Key (Next.js Server Actions).
-- RLS ist aktiviert und es gibt bewusst KEINE Policies für anon/authenticated:
-- der öffentliche Anon-Key kann damit nichts lesen oder schreiben.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Abende
-- ---------------------------------------------------------------------------
create table if not exists public.evenings (
  id                uuid primary key default gen_random_uuid(),
  date              date not null unique,
  start_time        text not null default '18:00'
                    check (start_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' and start_time >= '18:00'),
  title             text not null check (char_length(title) between 1 and 80),
  notes             text check (notes is null or char_length(notes) <= 500),
  registration_open boolean not null default true,
  started_at        timestamptz,
  closed_at         timestamptz,
  created_at        timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Spieler (Summoner Name ohne Registrierung, eindeutig unabhängig von Groß-/Kleinschreibung)
-- ---------------------------------------------------------------------------
create table if not exists public.players (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(btrim(name)) between 2 and 32),
  name_key   text generated always as (lower(btrim(name))) stored unique,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Anmeldungen – eine pro Spieler und Abend (Schutz vor doppelten Anmeldungen)
-- ---------------------------------------------------------------------------
create table if not exists public.registrations (
  id         uuid primary key default gen_random_uuid(),
  evening_id uuid not null references public.evenings(id) on delete cascade,
  player_id  uuid not null references public.players(id) on delete cascade,
  status     text not null check (status in ('angemeldet', 'vielleicht', 'abgemeldet')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (evening_id, player_id)
);
create index if not exists registrations_evening_idx on public.registrations(evening_id);

-- ---------------------------------------------------------------------------
-- Spiele
-- ---------------------------------------------------------------------------
create table if not exists public.games (
  id         uuid primary key default gen_random_uuid(),
  evening_id uuid not null references public.evenings(id) on delete cascade,
  group_no   int  not null check (group_no >= 1),
  seq        int  not null check (seq >= 1),
  type       text not null check (type in ('warm', 'aaa')),
  result     text not null check (result in ('win', 'loss')),
  player_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (evening_id, group_no, seq),
  -- § 2: Das erste Spiel ist immer (und nur) das Warm-ARAM
  constraint games_first_is_warm check ((seq = 1) = (type = 'warm'))
);
create index if not exists games_evening_idx on public.games(evening_id);

-- § 1: Höchstens ein AAA-Sieg pro Serie (Gruppe & Abend) – danach ist sie abgeschlossen
create unique index if not exists games_one_aaa_win
  on public.games(evening_id, group_no) where type = 'aaa' and result = 'win';

-- ---------------------------------------------------------------------------
-- Regeln zusätzlich in der Datenbank absichern (Defense in Depth)
-- ---------------------------------------------------------------------------

-- § 6 – Die 18-Uhr-Regel: Ein Abend darf erst ab 18:00 Uhr (Europe/Berlin) gestartet werden.
create or replace function public.enforce_evening_start() returns trigger
language plpgsql as $$
declare
  local_now timestamp := (now() at time zone 'Europe/Berlin');
begin
  if new.started_at is not null and old.started_at is null then
    if local_now::date < new.date
       or (local_now::date = new.date and local_now::time < time '18:00') then
      raise exception 'Vor 18:00 Uhr ist kein Abend und somit kein AAA möglich (§ 6).';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists evenings_enforce_start on public.evenings;
create trigger evenings_enforce_start
  before update of started_at on public.evenings
  for each row execute function public.enforce_evening_start();

-- Spiele nur an gestarteten, nicht beendeten Abenden und nicht nach Abschluss der Serie
create or replace function public.enforce_game_insert() returns trigger
language plpgsql as $$
declare
  e public.evenings;
begin
  select * into e from public.evenings where id = new.evening_id;
  if e.started_at is null then
    raise exception 'Der Abend wurde noch nicht gestartet.';
  end if;
  if e.closed_at is not null then
    raise exception 'Dieser Abend wurde bereits beendet.';
  end if;
  if exists (
    select 1 from public.games g
    where g.evening_id = new.evening_id and g.group_no = new.group_no
      and g.type = 'aaa' and g.result = 'win'
  ) then
    raise exception 'Die AAA-Serie ist bereits mit einem Sieg abgeschlossen.';
  end if;
  return new;
end $$;

drop trigger if exists games_enforce_insert on public.games;
create trigger games_enforce_insert
  before insert on public.games
  for each row execute function public.enforce_game_insert();

-- ---------------------------------------------------------------------------
-- Row Level Security: alles gesperrt außer für den Service-Role-Key
-- ---------------------------------------------------------------------------
alter table public.evenings      enable row level security;
alter table public.players       enable row level security;
alter table public.registrations enable row level security;
alter table public.games         enable row level security;
