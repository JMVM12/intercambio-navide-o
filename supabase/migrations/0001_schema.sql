-- Intercambio Navideño — esquema inicial
-- Regla de oro: los usuarios solo LEEN (con RLS). Todas las escrituras las hace
-- el backend con la service role. Nadie, ni el admin, puede leer asignaciones ajenas.

create extension if not exists pgcrypto;

-- ───────────────────────── Tablas ─────────────────────────

create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  avatar_url   text,
  created_at   timestamptz not null default now()
);

create table public.exchanges (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 80),
  code       char(6) not null unique,
  admin_id   uuid not null references public.profiles(id) on delete cascade,
  min_price  integer check (min_price is null or min_price >= 0),
  max_price  integer not null check (max_price > 0),
  currency   text not null default 'MXN',
  event_at   timestamptz,
  location   text check (location is null or char_length(location) <= 120),
  status     text not null default 'open' check (status in ('open', 'drawn')),
  drawn_at   timestamptz,
  created_at timestamptz not null default now(),
  constraint price_range check (min_price is null or min_price < max_price)
);

create table public.participants (
  exchange_id  uuid not null references public.exchanges(id) on delete cascade,
  user_id      uuid not null references public.profiles(id) on delete cascade,
  joined_at    timestamptz not null default now(),
  has_wishlist boolean not null default false,
  primary key (exchange_id, user_id)
);

create table public.wishlists (
  exchange_id      uuid not null,
  user_id          uuid not null,
  likes            text not null default '',
  dislikes         text not null default '',
  size_shirt       text not null default '',
  size_pants       text not null default '',
  size_shoes_socks text not null default '',
  size_other       text not null default '',
  notes            text not null default '',
  updated_at       timestamptz not null default now(),
  primary key (exchange_id, user_id),
  foreign key (exchange_id, user_id)
    references public.participants(exchange_id, user_id) on delete cascade
);

create table public.assignments (
  exchange_id uuid not null references public.exchanges(id) on delete cascade,
  giver_id    uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  revealed_at timestamptz,
  primary key (exchange_id, giver_id),
  unique (exchange_id, receiver_id),
  check (giver_id <> receiver_id)
);

create index participants_user_idx on public.participants(user_id);

-- ───────────────────────── Perfil automático ─────────────────────────

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name',
      split_part(new.email, '@', 1)
    ),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────────────────── Helpers ─────────────────────────

create or replace function public.is_member(p_exchange uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.participants
    where exchange_id = p_exchange and user_id = auth.uid()
  );
$$;

create or replace function public.shares_exchange_with(p_user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.participants me
    join public.participants other on other.exchange_id = me.exchange_id
    where me.user_id = auth.uid() and other.user_id = p_user
  );
$$;

-- ───────────────────────── RLS ─────────────────────────

alter table public.profiles     enable row level security;
alter table public.exchanges    enable row level security;
alter table public.participants enable row level security;
alter table public.wishlists    enable row level security;
alter table public.assignments  enable row level security;

create policy "ver mi perfil y el de mis compañeros" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.shares_exchange_with(id));

create policy "ver intercambios donde participo" on public.exchanges
  for select to authenticated
  using (public.is_member(id));

create policy "ver participantes de mis intercambios" on public.participants
  for select to authenticated
  using (public.is_member(exchange_id));

create policy "ver solo mis gustos" on public.wishlists
  for select to authenticated
  using (user_id = auth.uid());

create policy "ver solo mi asignación" on public.assignments
  for select to authenticated
  using (giver_id = auth.uid());

-- Sin políticas de insert/update/delete: solo la service role (backend) escribe.

-- ───────────────────────── Funciones para el frontend ─────────────────────────

-- A quién le regalo yo (nombre + foto).
create or replace function public.my_assignment(p_exchange uuid)
returns table (receiver_id uuid, display_name text, avatar_url text, revealed_at timestamptz)
language sql stable security definer set search_path = public as $$
  select a.receiver_id, p.display_name, p.avatar_url, a.revealed_at
  from public.assignments a
  join public.profiles p on p.id = a.receiver_id
  where a.exchange_id = p_exchange and a.giver_id = auth.uid();
$$;

-- Gustos de la persona que me tocó (solo la mía).
create or replace function public.my_receiver_wishlist(p_exchange uuid)
returns setof public.wishlists
language sql stable security definer set search_path = public as $$
  select w.*
  from public.assignments a
  join public.wishlists w on w.exchange_id = a.exchange_id and w.user_id = a.receiver_id
  where a.exchange_id = p_exchange and a.giver_id = auth.uid();
$$;

-- Quién ya vio su resultado (sin revelar a quién le tocó).
create or replace function public.exchange_reveal_status(p_exchange uuid)
returns table (user_id uuid, has_revealed boolean)
language sql stable security definer set search_path = public as $$
  select a.giver_id, a.revealed_at is not null
  from public.assignments a
  where a.exchange_id = p_exchange and public.is_member(p_exchange);
$$;

-- Aplica el sorteo de forma atómica. Solo la llama el backend (service role).
create or replace function public.apply_draw(p_exchange uuid, p_pairs jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_status text;
begin
  select status into v_status from public.exchanges where id = p_exchange for update;
  if v_status is null then
    raise exception 'not_found';
  end if;
  if v_status <> 'open' then
    raise exception 'already_drawn';
  end if;

  insert into public.assignments (exchange_id, giver_id, receiver_id)
  select p_exchange, (x->>'giver_id')::uuid, (x->>'receiver_id')::uuid
  from jsonb_array_elements(p_pairs) as x;

  update public.exchanges set status = 'drawn', drawn_at = now() where id = p_exchange;
end $$;

revoke all on function public.apply_draw(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.apply_draw(uuid, jsonb) to service_role;
grant execute on function public.my_assignment(uuid) to authenticated;
grant execute on function public.my_receiver_wishlist(uuid) to authenticated;
grant execute on function public.exchange_reveal_status(uuid) to authenticated;
