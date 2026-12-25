do $$
begin
  if pg_catalog.to_regclass('public.library_items') is null
    or pg_catalog.to_regclass('public.library_categories') is null then
    raise exception 'The existing SmartCouture library tables are missing; review the deployed schema before applying this migration.';
  end if;

  if pg_catalog.to_regprocedure('public.smartcouture_set_updated_at()') is null then
    raise exception 'The existing SmartCouture updated_at trigger function is missing; review the deployed schema before applying this migration.';
  end if;

  if exists (
    select 1 from pg_catalog.pg_class
    where oid in ('public.library_items'::regclass, 'public.library_categories'::regclass)
      and not relrowsecurity
  ) then
    raise exception 'RLS must remain enabled on the existing library tables; review the deployed schema before applying this migration.';
  end if;

  if not exists (
    select 1 from storage.buckets where id = 'library-assets' and public = false
  ) then
    raise exception 'The existing private library-assets bucket is missing or public; review it before applying this migration.';
  end if;

  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'library_assets_read_available'
  ) then
    raise exception 'The existing private library asset read policy is missing; review Storage RLS before applying this migration.';
  end if;

  if pg_catalog.to_regclass('public.library_favorites') is not null then
    raise exception 'A library_favorites table already exists; review and reuse it rather than replacing its schema or policies.';
  end if;

  if exists (
    select 1 from pg_catalog.pg_trigger
    where tgrelid = 'public.library_items'::regclass
      and tgname = 'library_items_set_updated_at'
      and not tgisinternal
  ) then
    raise exception 'The library_items updated_at trigger name is already in use; review it before applying this migration.';
  end if;
end;
$$;

alter table public.library_items
  add column if not exists style text not null default '',
  add column if not exists description text not null default '',
  add column if not exists reference text not null default '',
  add column if not exists occasion text not null default '',
  add column if not exists image_source text not null default '',
  add column if not exists image_license text not null default '',
  add column if not exists sort_order integer not null default 0,
  add column if not exists updated_at timestamptz not null default pg_catalog.now();

alter table public.library_categories
  add column if not exists audience text;

do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'public.library_categories'::regclass
      and conname = 'library_categories_audience_check'
  ) then
    alter table public.library_categories
      add constraint library_categories_audience_check
      check (audience is null or audience in ('Homme', 'Femme', 'Enfant'));
  end if;
end;
$$;

update public.library_items
set
  style = coalesce(nullif(style, ''), nullif(pg_catalog.btrim(metadata ->> 'style'), ''), ''),
  description = coalesce(nullif(description, ''), nullif(pg_catalog.btrim(metadata ->> 'description'), ''), ''),
  reference = coalesce(nullif(reference, ''), nullif(pg_catalog.btrim(metadata ->> 'reference'), ''), nullif(pg_catalog.btrim(metadata ->> 'ref'), ''), ''),
  occasion = coalesce(nullif(occasion, ''), nullif(pg_catalog.btrim(metadata ->> 'occasion'), ''), ''),
  image_source = coalesce(nullif(image_source, ''), nullif(pg_catalog.btrim(metadata ->> 'image_source'), ''), ''),
  image_license = coalesce(nullif(image_license, ''), nullif(pg_catalog.btrim(metadata ->> 'image_license'), ''), '')
where metadata <> '{}'::jsonb;

create index if not exists library_items_published_sort_idx
  on public.library_items (sort_order, created_at desc)
  where is_published;

create trigger library_items_set_updated_at
  before update on public.library_items
  for each row execute function public.smartcouture_set_updated_at();

create table public.library_favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id uuid not null references public.library_items(id) on delete cascade,
  created_at timestamptz not null default pg_catalog.now(),
  primary key (user_id, item_id)
);

create index if not exists library_favorites_item_idx
  on public.library_favorites (item_id);

alter table public.library_favorites enable row level security;
revoke all on public.library_favorites from anon, authenticated;
grant select, insert, delete on public.library_favorites to authenticated;

create policy library_favorites_select_own on public.library_favorites
  for select to authenticated using (user_id = (select auth.uid()));

create policy library_favorites_insert_own on public.library_favorites
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.library_items as items
      where items.id = item_id and items.is_published
    )
  );

create policy library_favorites_delete_own on public.library_favorites
  for delete to authenticated using (user_id = (select auth.uid()));
