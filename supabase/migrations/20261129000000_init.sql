-- Zukko: birinchi versiya sxemasi
-- O'qituvchilar Supabase Auth orqali kiradi. O'quvchilar ro'yxatdan o'tmaydi:
-- ular faqat RPC funksiyalar orqali o'yinga qo'shiladi va javob beradi,
-- shuning uchun to'g'ri javoblar hech qachon o'quvchi brauzeriga yuborilmaydi.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- jadvallar

create table public.quiz_sets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  set_id uuid not null references public.quiz_sets (id) on delete cascade,
  position int not null default 0,
  text text not null check (char_length(text) between 1 and 500),
  image_url text,
  choices text[] not null check (array_length(choices, 1) between 2 and 4),
  correct_index int not null,
  time_limit int not null default 20 check (time_limit between 5 and 120),
  check (correct_index >= 0 and correct_index < array_length(choices, 1))
);
create index questions_set_idx on public.questions (set_id, position);

create table public.games (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references auth.users (id) on delete cascade,
  set_id uuid not null references public.quiz_sets (id) on delete cascade,
  code text not null,
  mode text not null check (mode in ('karvon', 'bozor', 'qala')),
  status text not null default 'lobby' check (status in ('lobby', 'playing', 'ended')),
  goal int not null default 20 check (goal between 5 and 200),
  duration_sec int check (duration_sec is null or duration_sec between 60 and 3600),
  started_at timestamptz,
  ends_at timestamptz,
  winner text,
  created_at timestamptz not null default now()
);
-- Faqat faol o'yinlar orasida kod takrorlanmasin
create unique index games_active_code_idx on public.games (code) where status <> 'ended';

create table public.players (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 24),
  avatar text not null default 'lola',
  team text check (team in ('a', 'b')),
  score int not null default 0,
  correct_count int not null default 0,
  answer_count int not null default 0,
  streak int not null default 0,
  upgrades int not null default 0,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  unique (game_id, nickname)
);
create index players_game_idx on public.players (game_id);

-- O'quvchi tokeni alohida jadvalda: hech kimga select ruxsati yo'q
create table public.player_secrets (
  player_id uuid primary key references public.players (id) on delete cascade,
  token_hash text not null
);

create table public.answers (
  id bigint generated always as identity primary key,
  game_id uuid not null references public.games (id) on delete cascade,
  player_id uuid not null references public.players (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  choice int not null,
  correct boolean not null,
  created_at timestamptz not null default now()
);
create index answers_game_idx on public.answers (game_id);

-- ---------------------------------------------------------------- RLS

alter table public.quiz_sets enable row level security;
alter table public.questions enable row level security;
alter table public.games enable row level security;
alter table public.players enable row level security;
alter table public.player_secrets enable row level security;
alter table public.answers enable row level security;

create policy "egasi to'plamni boshqaradi" on public.quiz_sets
  for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "egasi savollarni boshqaradi" on public.questions
  for all to authenticated
  using (exists (select 1 from public.quiz_sets s where s.id = set_id and s.owner_id = auth.uid()))
  with check (exists (select 1 from public.quiz_sets s where s.id = set_id and s.owner_id = auth.uid()));

-- O'yin holati (kod, rejim, status) hamma uchun ochiq: o'quvchilar kuzatib turadi
create policy "o'yinni hamma ko'radi" on public.games
  for select to anon, authenticated using (true);
-- Yaratish va holatni o'zgartirish faqat create_game/start_game/finish_game orqali
create policy "o'qituvchi o'yinni o'chiradi" on public.games
  for delete to authenticated using (host_id = auth.uid());

-- Reyting jadvali uchun o'yinchilar ro'yxati ochiq (faqat taxallus va ball)
create policy "o'yinchilarni hamma ko'radi" on public.players
  for select to anon, authenticated using (true);
create policy "o'qituvchi o'yinchini chiqaradi" on public.players
  for delete to authenticated
  using (exists (select 1 from public.games g where g.id = game_id and g.host_id = auth.uid()));

create policy "o'qituvchi javoblarni ko'radi" on public.answers
  for select to authenticated
  using (exists (select 1 from public.games g where g.id = game_id and g.host_id = auth.uid()));

-- ---------------------------------------------------------------- yordamchi

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger quiz_sets_touch before update on public.quiz_sets
  for each row execute function public.touch_updated_at();

-- Tasodifiy 6 xonali kod bilan o'yin yaratish
create or replace function public.create_game(
  p_set_id uuid, p_mode text, p_goal int default 20, p_duration_sec int default null
) returns public.games
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_game public.games;
  v_code text;
  v_try int := 0;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  if not exists (select 1 from quiz_sets where id = p_set_id and owner_id = auth.uid()) then
    raise exception 'set_not_found';
  end if;
  if not exists (select 1 from questions where set_id = p_set_id) then
    raise exception 'set_empty';
  end if;
  loop
    v_try := v_try + 1;
    v_code := lpad((floor(random() * 1000000))::int::text, 6, '0');
    begin
      insert into games (host_id, set_id, code, mode, goal, duration_sec)
      values (auth.uid(), p_set_id, v_code, p_mode, coalesce(p_goal, 20), p_duration_sec)
      returning * into v_game;
      return v_game;
    exception when unique_violation then
      if v_try > 20 then raise; end if;
    end;
  end loop;
end $$;

create or replace function public.start_game(p_game_id uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  update games
     set status = 'playing',
         started_at = now(),
         ends_at = case when duration_sec is null then null else now() + make_interval(secs => duration_sec) end
   where id = p_game_id and host_id = auth.uid() and status = 'lobby';
  if not found then raise exception 'game_not_startable'; end if;
end $$;

-- O'yinni tugatish va g'olibni yozish (o'qituvchi yoki vaqt tugaganda)
create or replace function public.finish_game(p_game_id uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_game games;
  v_a int; v_b int;
begin
  select * into v_game from games where id = p_game_id for update;
  if v_game.id is null or v_game.status = 'ended' then return; end if;
  if v_game.host_id is distinct from auth.uid()
     and not (v_game.ends_at is not null and v_game.ends_at <= now()) then
    raise exception 'not_allowed';
  end if;
  if v_game.mode = 'qala' then
    select coalesce(sum(score) filter (where team = 'a'), 0),
           coalesce(sum(score) filter (where team = 'b'), 0)
      into v_a, v_b from players where game_id = p_game_id;
    v_game.winner := case when v_a > v_b then 'a' when v_b > v_a then 'b' else 'draw' end;
  else
    select nickname into v_game.winner from players where game_id = p_game_id
      order by score desc, finished_at asc nulls last, created_at asc limit 1;
  end if;
  update games set status = 'ended', winner = v_game.winner, ends_at = coalesce(ends_at, now())
   where id = p_game_id;
end $$;

-- O'quvchi kod orqali qo'shiladi. Token faqat bir marta qaytariladi.
create or replace function public.join_game(p_code text, p_nickname text, p_avatar text)
returns json
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_game games;
  v_player players;
  v_token text := encode(gen_random_bytes(24), 'hex');
  v_team text;
  v_nick text := btrim(p_nickname);
begin
  select * into v_game from games where code = btrim(p_code) and status <> 'ended'
    order by created_at desc limit 1;
  if v_game.id is null then raise exception 'game_not_found'; end if;
  if char_length(v_nick) < 1 or char_length(v_nick) > 24 then raise exception 'bad_nickname'; end if;
  if (select count(*) from players where game_id = v_game.id) >= 200 then
    raise exception 'game_full';
  end if;
  if v_game.mode = 'qala' then
    select case when count(*) filter (where team = 'a') <= count(*) filter (where team = 'b')
                then 'a' else 'b' end
      into v_team from players where game_id = v_game.id;
  end if;
  begin
    insert into players (game_id, nickname, avatar, team)
    values (v_game.id, v_nick, coalesce(nullif(p_avatar, ''), 'lola'), v_team)
    returning * into v_player;
  exception when unique_violation then
    raise exception 'nickname_taken';
  end;
  insert into player_secrets (player_id, token_hash)
  values (v_player.id, encode(digest(v_token, 'sha256'), 'hex'));
  return json_build_object('player_id', v_player.id, 'game_id', v_game.id, 'token', v_token, 'team', v_team);
end $$;

create or replace function public._check_player(p_player_id uuid, p_token text)
returns public.players
language plpgsql security definer set search_path = public, extensions as $$
declare v_player players;
begin
  select p.* into v_player from players p
    join player_secrets s on s.player_id = p.id
   where p.id = p_player_id and s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
  if v_player.id is null then raise exception 'bad_player'; end if;
  return v_player;
end $$;

-- Savollarni to'g'ri javobsiz qaytaradi
create or replace function public.get_player_questions(p_player_id uuid, p_token text)
returns table (id uuid, text text, image_url text, choices text[], time_limit int)
language plpgsql security definer set search_path = public, extensions as $$
declare v_player players;
begin
  v_player := _check_player(p_player_id, p_token);
  return query
    select q.id, q.text, q.image_url, q.choices, q.time_limit
      from questions q join games g on g.set_id = q.set_id
     where g.id = v_player.game_id
     order by q.position, q.id;
end $$;

-- Javobni tekshiradi va rejimga qarab ball beradi
create or replace function public.submit_answer(
  p_player_id uuid, p_token text, p_question_id uuid, p_choice int
) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_player players;
  v_game games;
  v_q questions;
  v_correct boolean;
  v_gain int := 0;
begin
  v_player := _check_player(p_player_id, p_token);
  select * into v_game from games where id = v_player.game_id;
  if v_game.status <> 'playing' then raise exception 'game_not_playing'; end if;
  if v_game.ends_at is not null and v_game.ends_at <= now() then
    perform finish_game(v_game.id);
    raise exception 'game_not_playing';
  end if;
  if v_player.finished_at is not null then raise exception 'already_finished'; end if;

  select q.* into v_q from questions q where q.id = p_question_id and q.set_id = v_game.set_id;
  if v_q.id is null then raise exception 'bad_question'; end if;

  -- Bir xil savolga juda tez qayta javob berishni cheklash (1 soniya)
  if exists (select 1 from answers where player_id = v_player.id and created_at > now() - interval '1 second') then
    raise exception 'too_fast';
  end if;

  v_correct := (p_choice = v_q.correct_index);
  insert into answers (game_id, player_id, question_id, choice, correct)
  values (v_game.id, v_player.id, v_q.id, p_choice, v_correct);

  if v_correct then
    v_player.streak := v_player.streak + 1;
    v_player.correct_count := v_player.correct_count + 1;
    if v_game.mode = 'karvon' then
      -- Har to'g'ri javob 1 qadam, har 3 ketma-ket javobga +1 bonus
      v_gain := 1 + case when v_player.streak % 3 = 0 then 1 else 0 end;
    elsif v_game.mode = 'bozor' then
      -- Har bir do'kon daromadni oshiradi
      v_gain := 10 * (1 + v_player.upgrades) + least(v_player.streak, 5) * 2;
    else
      v_gain := 1 + least(v_player.streak / 3, 2);
    end if;
  else
    v_player.streak := 0;
  end if;

  v_player.score := v_player.score + v_gain;
  if v_game.mode = 'karvon' and v_player.score >= v_game.goal then
    v_player.score := v_game.goal;
    v_player.finished_at := now();
  end if;

  update players set score = v_player.score, streak = v_player.streak,
         correct_count = v_player.correct_count, answer_count = answer_count + 1,
         finished_at = v_player.finished_at
   where id = v_player.id;

  -- Karvon: birinchi bo'lib manzilga yetgan g'olib, o'yin tugaydi
  if v_game.mode = 'karvon' and v_player.finished_at is not null then
    update games set status = 'ended', winner = v_player.nickname, ends_at = now()
     where id = v_game.id and status = 'playing';
  end if;
  -- Qal'a: jamoa qal'asi maqsadga yetsa, o'yin tugaydi
  if v_game.mode = 'qala' and v_correct then
    if (select coalesce(sum(score), 0) from players where game_id = v_game.id and team = v_player.team) >= v_game.goal then
      update games set status = 'ended', winner = v_player.team, ends_at = now()
       where id = v_game.id and status = 'playing';
    end if;
  end if;

  return json_build_object(
    'correct', v_correct,
    'correct_index', v_q.correct_index,
    'gain', v_gain,
    'score', v_player.score,
    'streak', v_player.streak,
    'upgrades', v_player.upgrades
  );
end $$;

-- Bozor rejimi: tangaga yangi do'kon sotib olish
create or replace function public.buy_upgrade(p_player_id uuid, p_token text)
returns json
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_player players;
  v_game games;
  v_price int;
begin
  v_player := _check_player(p_player_id, p_token);
  select * into v_game from games where id = v_player.game_id;
  if v_game.mode <> 'bozor' or v_game.status <> 'playing' then raise exception 'not_allowed'; end if;
  v_price := 50 * (v_player.upgrades + 1) * (v_player.upgrades + 1);
  if v_player.upgrades >= 5 then raise exception 'max_upgrades'; end if;
  if v_player.score < v_price then raise exception 'not_enough_coins'; end if;
  update players set score = score - v_price, upgrades = upgrades + 1
   where id = v_player.id
   returning * into v_player;
  return json_build_object('score', v_player.score, 'upgrades', v_player.upgrades);
end $$;

-- Ruxsatlar: ichki funksiyalarni yashirish
revoke all on function public._check_player(uuid, text) from public, anon, authenticated;
revoke all on function public.create_game(uuid, text, int, int) from public, anon;
revoke all on function public.start_game(uuid) from public, anon;
grant execute on function public.create_game(uuid, text, int, int) to authenticated;
grant execute on function public.start_game(uuid) to authenticated;
grant execute on function public.finish_game(uuid) to anon, authenticated;
grant execute on function public.join_game(text, text, text) to anon, authenticated;
grant execute on function public.get_player_questions(uuid, text) to anon, authenticated;
grant execute on function public.submit_answer(uuid, text, uuid, int) to anon, authenticated;
grant execute on function public.buy_upgrade(uuid, text) to anon, authenticated;

-- Jonli yangilanishlar
alter publication supabase_realtime add table public.games, public.players;
