-- ตารางของกระดานอันดับ รันซ้ำได้ ไม่ลบข้อมูลเดิม
create table if not exists profiles (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 4 and 30),
  name_key text not null unique,
  token_hash text not null unique,
  recovery_hash text not null unique,
  created_at timestamptz not null default now()
);
create table if not exists builds (
  id bigint generated always as identity primary key,
  profile_id bigint not null references profiles(id) on delete cascade,
  mode text not null check (mode in ('pc', 'lap', 'mac')),
  build jsonb not null check (pg_column_size(build) < 32768),
  score integer not null default 0,
  likes integer not null default 0 check (likes >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id, mode)
);
create index if not exists builds_likes on builds (mode, likes desc, id);
create index if not exists builds_score on builds (mode, score desc, id);
create index if not exists builds_new on builds (mode, updated_at desc, id);
create table if not exists likes (
  build_id bigint not null references builds(id) on delete cascade,
  voter text not null,
  created_at timestamptz not null default now(),
  primary key (build_id, voter)
);
create table if not exists rate (
  k text primary key,
  n integer not null,
  exp timestamptz not null
);
create table if not exists used (
  nonce text primary key,
  exp timestamptz not null
);
