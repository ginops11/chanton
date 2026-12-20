-- CHANTÓN rooms. Rows are unowned party state keyed by a short room code.
-- Nicknames and answers expire with the room (24h). No accounts.

create table if not exists rooms (
  code text primary key,
  host_id text not null,
  phase text not null default 'lobby',
  round_num int not null default 0,
  total_rounds int not null default 3,
  seconds int not null default 60,
  end_mode text not null default 'either',
  categories jsonb not null,
  unique_points int not null default 100,
  shared_points int not null default 50,
  avoid_hard boolean not null default true,
  letter text,
  used_letters jsonb not null default '[]'::jsonb,
  ends_at timestamptz,
  stopped_by text,
  revision int not null default 1,
  created_at timestamptz not null default now()
);

create table if not exists players (
  room_code text not null references rooms (code) on delete cascade,
  id text not null,
  name text not null,
  color_idx int not null default 0,
  score int not null default 0,
  draft_seq int not null default 0,
  joined_at timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  primary key (room_code, id)
);

create table if not exists answers (
  room_code text not null references rooms (code) on delete cascade,
  round_num int not null,
  player_id text not null,
  category text not null,
  text text not null default '',
  primary key (room_code, round_num, player_id, category)
);

create table if not exists votes (
  room_code text not null references rooms (code) on delete cascade,
  round_num int not null,
  category text not null,
  target_id text not null,
  voter_id text not null,
  vote text not null,
  primary key (room_code, round_num, category, target_id, voter_id)
);

create table if not exists overrides (
  room_code text not null references rooms (code) on delete cascade,
  round_num int not null,
  category text not null,
  target_id text not null,
  status text not null,
  primary key (room_code, round_num, category, target_id)
);

create table if not exists round_points (
  room_code text not null references rooms (code) on delete cascade,
  round_num int not null,
  player_id text not null,
  category text not null,
  points int not null,
  primary key (room_code, round_num, player_id, category)
);
