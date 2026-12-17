-- ARAM am Abend – § 7 Neue Spieler in der Lobby
--
-- Tritt nach dem AAA-Sieg einer Gruppe ein neuer Spieler (Status „angemeldet“) dieser Gruppe bei,
-- beginnt das AAA für die ganze Gruppe von vorne (ohne erneutes Warm-ARAM).
-- Nach 0001_init.sql im SQL Editor ausführen. Kann gefahrlos mehrfach ausgeführt werden.

-- Mehrere AAA-Siege pro Gruppe sind jetzt möglich (ein Sieg pro Durchgang).
drop index if exists public.games_one_aaa_win;

-- Aktuelle Mitglieder einer Gruppe – identisch zur Einteilung in der App:
-- alle „angemeldet“-Spieler nach Zeitpunkt der letzten Statusänderung, je 5 pro Gruppe.
create or replace function public.group_roster(p_evening uuid, p_group int) returns uuid[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(player_id order by rn), '{}')
  from (
    select player_id, row_number() over (order by updated_at, id) as rn
    from public.registrations
    where evening_id = p_evening and status = 'angemeldet'
  ) r
  where (rn - 1) / 5 + 1 = p_group
$$;

create or replace function public.enforce_game_insert() returns trigger
language plpgsql as $$
declare
  e public.evenings;
  played int;
  last_game public.games;
  roster uuid[];
begin
  select * into e from public.evenings where id = new.evening_id;
  if e.started_at is null then
    raise exception 'Der Abend wurde noch nicht gestartet.';
  end if;
  if e.closed_at is not null then
    raise exception 'Dieser Abend wurde bereits beendet.';
  end if;

  select count(*) into played from public.games
    where evening_id = new.evening_id and group_no = new.group_no;
  if new.seq <> played + 1 then
    raise exception 'Der Spielstand hat sich geändert. Bitte neu laden.';
  end if;

  roster := public.group_roster(new.evening_id, new.group_no);

  -- § 1 / § 7: Nach einem AAA-Sieg geht es nur weiter, wenn seitdem ein neuer Spieler in der Gruppe ist.
  select * into last_game from public.games
    where evening_id = new.evening_id and group_no = new.group_no
    order by seq desc limit 1;
  if found and last_game.type = 'aaa' and last_game.result = 'win'
     and roster <@ last_game.player_ids then
    raise exception 'Die AAA-Serie ist bereits mit einem Sieg abgeschlossen.';
  end if;

  -- Die Aufstellung wird serverseitig festgehalten (für Statistik und § 7).
  if cardinality(roster) > 0 then
    new.player_ids := roster;
  end if;
  return new;
end $$;
