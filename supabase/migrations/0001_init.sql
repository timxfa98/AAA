-- ARAM am Abend – The AAA Experience
-- Datenbankschema für Supabase (PostgreSQL)
--
-- Die Webseite läuft statisch auf GitHub Pages und spricht direkt mit Supabase (öffentlicher Anon-Key).
-- Deshalb werden ALLE Regeln und Rechte hier in der Datenbank erzwungen:
--   * Lesen:      für alle (öffentliche Übersicht)
--   * Spieler:    nur über die Funktionen sign_up / set_my_status (Geräte-ID statt Login)
--   * Organisator: Supabase-Auth-Konto, eingetragen in der Tabelle staff
--   * Spielregeln: Constraints und Trigger (18-Uhr-Regel, Warm-ARAM, Abschluss nach Sieg)

create extension if not exists pgcrypto;

-- ===========================================================================
-- Tabellen
-- ===========================================================================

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

-- Summoner Name ohne Registrierung, eindeutig unabhängig von Groß-/Kleinschreibung
create table if not exists public.players (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(btrim(name)) between 2 and 32),
  name_key   text generated always as (lower(btrim(name))) stored unique,
  created_at timestamptz not null default now()
);

-- Welche Geräte (gehashte Geräte-ID) dürfen den Status eines Spielers ändern? Nicht öffentlich lesbar.
create table if not exists public.player_devices (
  player_id   uuid not null references public.players(id) on delete cascade,
  device_hash text not null,
  created_at  timestamptz not null default now(),
  primary key (player_id, device_hash)
);

-- Eine Anmeldung pro Spieler und Abend (Schutz vor doppelten Anmeldungen)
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

create table if not exists public.games (
  id         uuid primary key default gen_random_uuid(),
  evening_id uuid not null references public.evenings(id) on delete cascade,
  group_no   int  not null check (group_no between 1 and 20),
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

-- § 1: Höchstens ein AAA-Sieg pro Serie (Gruppe & Abend)
create unique index if not exists games_one_aaa_win
  on public.games(evening_id, group_no) where type = 'aaa' and result = 'win';

-- Organisatoren / Administratoren (Supabase-Auth-Konten)
create table if not exists public.staff (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  role       text not null check (role in ('admin', 'organizer')),
  created_at timestamptz not null default now()
);

-- ===========================================================================
-- Rollen-Hilfsfunktionen
-- ===========================================================================

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.staff where user_id = auth.uid()
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where user_id = auth.uid())
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where user_id = auth.uid() and role = 'admin')
$$;

-- ===========================================================================
-- Regeln als Trigger (Defense in Depth – greifen auch bei direkten Tabellenzugriffen)
-- ===========================================================================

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
    new.started_at := now(); -- Serverzeit statt Gerätezeit
  end if;
  return new;
end $$;

drop trigger if exists evenings_enforce_start on public.evenings;
create trigger evenings_enforce_start
  before update of started_at on public.evenings
  for each row execute function public.enforce_evening_start();

-- Spiele nur an gestarteten, offenen Abenden, lückenlos nummeriert und nicht nach Abschluss der Serie
create or replace function public.enforce_game_insert() returns trigger
language plpgsql as $$
declare
  e public.evenings;
  played int;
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
  select count(*) into played from public.games
    where evening_id = new.evening_id and group_no = new.group_no;
  if new.seq <> played + 1 then
    raise exception 'Der Spielstand hat sich geändert. Bitte neu laden.';
  end if;
  return new;
end $$;

drop trigger if exists games_enforce_insert on public.games;
create trigger games_enforce_insert
  before insert on public.games
  for each row execute function public.enforce_game_insert();

-- Reihenfolge in den Gruppen: Zeitpunkt der letzten Statusänderung
create or replace function public.touch_registration() returns trigger
language plpgsql as $$
begin
  if new.status is distinct from old.status then
    new.updated_at := now();
  else
    new.updated_at := old.updated_at;
  end if;
  return new;
end $$;

drop trigger if exists registrations_touch on public.registrations;
create trigger registrations_touch
  before update on public.registrations
  for each row execute function public.touch_registration();

-- ===========================================================================
-- Funktionen für Spieler (ohne Login, mit Geräte-ID)
-- ===========================================================================

create or replace function public.normalize_summoner_name(p_name text) returns text
language plpgsql immutable as $$
declare
  v text := regexp_replace(btrim(coalesce(p_name, '')), '\s+', ' ', 'g');
begin
  if char_length(v) < 2 then raise exception 'Der Spielername muss mindestens 2 Zeichen lang sein.'; end if;
  if char_length(v) > 32 then raise exception 'Der Spielername darf höchstens 32 Zeichen lang sein.'; end if;
  if v !~ '^[[:alnum:] _.#-]+$' then
    raise exception 'Erlaubt sind Buchstaben, Zahlen, Leerzeichen sowie _ . # -';
  end if;
  return v;
end $$;

-- Für einen Abend eintragen. Legt den Spieler bei Bedarf an und merkt sich das Gerät.
create or replace function public.sign_up(p_evening uuid, p_name text, p_status text, p_device uuid)
returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare
  e public.evenings;
  v_name text := public.normalize_summoner_name(p_name);
  v_hash text := encode(digest(p_device::text, 'sha256'), 'hex');
  v_player uuid;
begin
  if p_status not in ('angemeldet', 'vielleicht') then raise exception 'Ungültiger Status.'; end if;
  select * into e from public.evenings where id = p_evening;
  if not found then raise exception 'Dieser ARAM-Abend existiert nicht (mehr).'; end if;
  if e.closed_at is not null or not e.registration_open then
    raise exception 'Die Anmeldung für diesen Abend ist geschlossen.';
  end if;

  select id into v_player from public.players where name_key = lower(v_name);
  if v_player is null then
    insert into public.players(name) values (v_name) returning id into v_player;
  elsif exists (select 1 from public.registrations where evening_id = p_evening and player_id = v_player)
    and not exists (select 1 from public.player_devices where player_id = v_player and device_hash = v_hash) then
    raise exception '„%“ ist für diesen Abend bereits eingetragen. Doppelte Anmeldungen sind nicht möglich.', v_name;
  end if;

  insert into public.player_devices(player_id, device_hash) values (v_player, v_hash)
    on conflict do nothing;
  insert into public.registrations(evening_id, player_id, status) values (p_evening, v_player, p_status)
    on conflict (evening_id, player_id) do update set status = excluded.status;
  return v_player;
end $$;

-- Eigenen Status ändern (ein-/austragen). Nur von einem Gerät, das diesen Spieler eingetragen hat.
create or replace function public.set_my_status(p_evening uuid, p_player uuid, p_status text, p_device uuid)
returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  e public.evenings;
begin
  if p_status not in ('angemeldet', 'vielleicht', 'abgemeldet') then raise exception 'Ungültiger Status.'; end if;
  if not exists (
    select 1 from public.player_devices
    where player_id = p_player and device_hash = encode(digest(p_device::text, 'sha256'), 'hex')
  ) then
    raise exception 'Du kannst nur deinen eigenen Status ändern.';
  end if;
  select * into e from public.evenings where id = p_evening;
  if not found then raise exception 'Dieser ARAM-Abend existiert nicht (mehr).'; end if;
  if e.closed_at is not null or not e.registration_open then
    raise exception 'Die Anmeldung für diesen Abend ist geschlossen.';
  end if;
  insert into public.registrations(evening_id, player_id, status) values (p_evening, p_player, p_status)
    on conflict (evening_id, player_id) do update set status = excluded.status;
end $$;

-- Organisator trägt einen Spieler manuell ein (legt ihn bei Bedarf an)
create or replace function public.staff_add_player(p_evening uuid, p_name text, p_status text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_name text := public.normalize_summoner_name(p_name);
  v_player uuid;
begin
  if not public.is_staff() then raise exception 'Nur Organisatoren dürfen das.'; end if;
  if p_status not in ('angemeldet', 'vielleicht', 'abgemeldet') then raise exception 'Ungültiger Status.'; end if;
  if not exists (select 1 from public.evenings where id = p_evening) then
    raise exception 'Dieser ARAM-Abend existiert nicht (mehr).';
  end if;
  select id into v_player from public.players where name_key = lower(v_name);
  if v_player is null then
    insert into public.players(name) values (v_name) returning id into v_player;
  elsif exists (select 1 from public.registrations where evening_id = p_evening and player_id = v_player and status = p_status) then
    raise exception '„%“ ist bereits als „%“ eingetragen.', v_name, p_status;
  end if;
  insert into public.registrations(evening_id, player_id, status) values (p_evening, v_player, p_status)
    on conflict (evening_id, player_id) do update set status = excluded.status;
  return v_player;
end $$;

revoke all on function public.sign_up(uuid, text, text, uuid) from public;
revoke all on function public.set_my_status(uuid, uuid, text, uuid) from public;
revoke all on function public.staff_add_player(uuid, text, text) from public;
grant execute on function public.sign_up(uuid, text, text, uuid) to anon, authenticated;
grant execute on function public.set_my_status(uuid, uuid, text, uuid) to anon, authenticated;
grant execute on function public.staff_add_player(uuid, text, text) to authenticated;
grant execute on function public.my_role() to anon, authenticated;

-- ===========================================================================
-- Row Level Security
-- ===========================================================================

alter table public.evenings       enable row level security;
alter table public.players        enable row level security;
alter table public.player_devices enable row level security;
alter table public.registrations  enable row level security;
alter table public.games          enable row level security;
alter table public.staff          enable row level security;

-- Lesen: öffentlich
drop policy if exists "evenings_read" on public.evenings;
create policy "evenings_read" on public.evenings for select using (true);
drop policy if exists "players_read" on public.players;
create policy "players_read" on public.players for select using (true);
drop policy if exists "registrations_read" on public.registrations;
create policy "registrations_read" on public.registrations for select using (true);
drop policy if exists "games_read" on public.games;
create policy "games_read" on public.games for select using (true);
drop policy if exists "staff_read_self" on public.staff;
create policy "staff_read_self" on public.staff for select using (user_id = auth.uid());
-- player_devices: keine Policy → nicht lesbar

-- Schreiben: Organisatoren (Löschen von Abenden nur Admins)
drop policy if exists "evenings_staff_insert" on public.evenings;
create policy "evenings_staff_insert" on public.evenings for insert with check (public.is_staff());
drop policy if exists "evenings_staff_update" on public.evenings;
create policy "evenings_staff_update" on public.evenings for update using (public.is_staff()) with check (public.is_staff());
drop policy if exists "evenings_admin_delete" on public.evenings;
create policy "evenings_admin_delete" on public.evenings for delete using (public.is_admin());

drop policy if exists "registrations_staff_update" on public.registrations;
create policy "registrations_staff_update" on public.registrations for update using (public.is_staff()) with check (public.is_staff());
drop policy if exists "registrations_staff_delete" on public.registrations;
create policy "registrations_staff_delete" on public.registrations for delete using (public.is_staff());

drop policy if exists "games_staff_insert" on public.games;
create policy "games_staff_insert" on public.games for insert with check (public.is_staff());
drop policy if exists "games_staff_delete" on public.games;
create policy "games_staff_delete" on public.games for delete using (public.is_staff());

-- ===========================================================================
-- Organisator anlegen (nach dem Ausführen dieses Skripts):
--   1. Supabase → Authentication → Users → "Add user" (E-Mail + Passwort, "Auto Confirm")
--   2. insert into public.staff (user_id, role)
--        select id, 'admin' from auth.users where email = 'deine@mail.de';
-- ===========================================================================
