-- 卒業お祝い：写真シェア用の設定（Supabase の SQL Editor に全部貼って「Run」を1回）
-- ※ 控え。実際の合言葉は持ち主だけが持っている（リポジトリに書かない）。

-- 1) 写真の記録と合言葉の置き場所（直接は誰も読めないようにする）
create table if not exists public.party_photos (
  id uuid primary key default gen_random_uuid(),
  path text not null unique,
  width int,
  height int,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.party_secrets (
  name text primary key,
  value text not null
);
alter table public.party_photos enable row level security;
alter table public.party_secrets enable row level security;
revoke all on public.party_photos, public.party_secrets from anon, authenticated;

insert into public.party_secrets (name, value) values
  ('event_key', '＜イベントの合言葉＞'),
  ('admin_key', '＜管理用の合言葉＞')
on conflict (name) do update set value = excluded.value;

-- 2) 合言葉が合っている時だけ使える窓口
create or replace function public.party_add_photo(p_key text, p_path text, p_w int, p_h int)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if p_key is distinct from (select value from party_secrets where name = 'event_key') then
    raise exception 'forbidden';
  end if;
  if p_path !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    raise exception 'bad path';
  end if;
  insert into party_photos (path, width, height) values (p_path, p_w, p_h) returning id into v_id;
  return v_id;
end $$;

create or replace function public.party_list_photos(p_key text)
returns table (id uuid, path text, width int, height int, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.path, p.width, p.height, p.created_at
  from party_photos p
  where not p.hidden
    and exists (select 1 from party_secrets s where s.name = 'event_key' and s.value = p_key)
  order by p.created_at desc
  limit 2000;
$$;

create or replace function public.party_admin_list(p_admin text)
returns table (id uuid, path text, hidden boolean, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if p_admin is distinct from (select value from party_secrets where name = 'admin_key') then
    raise exception 'forbidden';
  end if;
  return query select p.id, p.path, p.hidden, p.created_at from party_photos p order by p.created_at desc;
end $$;

create or replace function public.party_set_hidden(p_admin text, p_id uuid, p_hidden boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_admin is distinct from (select value from party_secrets where name = 'admin_key') then
    raise exception 'forbidden';
  end if;
  update party_photos set hidden = p_hidden where id = p_id;
end $$;

revoke all on function public.party_add_photo(text, text, int, int) from public;
revoke all on function public.party_list_photos(text) from public;
revoke all on function public.party_admin_list(text) from public;
revoke all on function public.party_set_hidden(text, uuid, boolean) from public;
grant execute on function public.party_add_photo(text, text, int, int) to anon, authenticated;
grant execute on function public.party_list_photos(text) to anon, authenticated;
grant execute on function public.party_admin_list(text) to anon, authenticated;
grant execute on function public.party_set_hidden(text, uuid, boolean) to anon, authenticated;

-- 3) 写真ファイルの置き場所（JPEGだけ・1枚5MBまで。一覧は取れず、置き場所の名前を知っている時だけ開ける）
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('party-photos', 'party-photos', true, 5242880, array['image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg'];

drop policy if exists "party photos upload" on storage.objects;
create policy "party photos upload" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'party-photos');
