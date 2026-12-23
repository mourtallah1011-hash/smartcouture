-- Create the initial private workspace schema and enforce ownership at the database layer.
do $$
declare
  conflicts text;
begin
  select pg_catalog.string_agg(name, ', ')
  into conflicts
  from (values
    ('profiles'),
    ('user_roles'),
    ('user_preferences'),
    ('garment_projects'),
    ('library_categories'),
    ('library_items'),
    ('user_files'),
    ('user_workspaces')
  ) as required(name)
  where pg_catalog.to_regclass(pg_catalog.format('public.%I', name)) is not null;

  if conflicts is not null then
    raise exception 'Existing public tables require schema review before this migration: %', conflicts;
  end if;

  if pg_catalog.to_regprocedure('public.is_admin()') is not null then
    raise exception 'public.is_admin() already exists; review its definition before applying this migration.';
  end if;
  if pg_catalog.to_regprocedure('public.get_public_order_tracking(text)') is not null then
    raise exception 'public.get_public_order_tracking(text) already exists; review its definition before applying this migration.';
  end if;
  if pg_catalog.to_regprocedure('public.smartcouture_set_updated_at()') is not null
    or pg_catalog.to_regprocedure('public.smartcouture_create_profile_for_new_user()') is not null then
    raise exception 'A SmartCouture trigger function already exists; review it before applying this migration.';
  end if;

  if exists (
    select 1 from storage.buckets
    where id in ('user-files', 'library-assets') and public
  ) then
    raise exception 'A target Storage bucket is already public; review its existing data and configuration first.';
  end if;

  if exists (
    select 1 from pg_catalog.pg_policies
    where schemaname = 'storage' and tablename = 'objects'
  ) then
    raise exception 'Existing Storage object policies must be reviewed before adding bucket policies.';
  end if;
end;
$$;

create or replace function public.smartcouture_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  locale text not null default 'fr',
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role = 'admin'),
  granted_at timestamptz not null default pg_catalog.now()
);

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferences jsonb not null default '{}'::jsonb check (jsonb_typeof(preferences) = 'object'),
  updated_at timestamptz not null default pg_catalog.now()
);

create table if not exists public.garment_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null default '',
  status text not null default 'draft',
  simulation_params jsonb not null default '{}'::jsonb check (jsonb_typeof(simulation_params) = 'object'),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

create index if not exists garment_projects_owner_updated_idx
  on public.garment_projects (owner_id, updated_at desc);

create table if not exists public.library_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  sort_order integer not null default 0
);

create table if not exists public.library_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.library_categories(id) on delete restrict,
  title text not null,
  storage_path text not null,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  is_published boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default pg_catalog.now()
);

create index if not exists library_items_category_published_idx
  on public.library_items (category_id, is_published);

create table if not exists public.user_files (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.garment_projects(id) on delete set null,
  bucket_id text not null default 'user-files'
    references storage.buckets(id) on delete restrict
    check (bucket_id = 'user-files'),
  object_path text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  created_at timestamptz not null default pg_catalog.now(),
  unique (bucket_id, object_path)
);

create index if not exists user_files_owner_project_idx
  on public.user_files (owner_id, project_id);

-- Existing dashboard state includes atelier details, clients, orders, and notifications.
-- Keep it in one owner-scoped record so current features persist without browser-global data.
create table if not exists public.user_workspaces (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default pg_catalog.now()
);

create index if not exists user_workspaces_orders_gin_idx
  on public.user_workspaces using gin ((data -> 'orders') jsonb_path_ops);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles as roles
    where roles.user_id = (select auth.uid())
      and roles.role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create or replace function public.get_public_order_tracking(p_token text)
returns table (
  atelier_name text,
  order_id text,
  status text,
  model_name text,
  total numeric,
  remaining numeric
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    workspace.data #>> '{atelier,name}',
    order_data.value ->> 'id',
    order_data.value ->> 'statut',
    coalesce(order_data.value ->> 'modelName', order_data.value ->> 'type', ''),
    case
      when order_data.value ->> 'total' ~ '^-?[0-9]+([.][0-9]+)?$'
        then (order_data.value ->> 'total')::numeric
      else 0
    end,
    greatest(
      0,
      (case
        when order_data.value ->> 'total' ~ '^-?[0-9]+([.][0-9]+)?$'
          then (order_data.value ->> 'total')::numeric
        else 0
      end) - coalesce((
        select sum(
          case
            when payment.value ->> 'amount' ~ '^-?[0-9]+([.][0-9]+)?$'
              then (payment.value ->> 'amount')::numeric
            else 0
          end
        )
        from jsonb_array_elements(
          case
            when jsonb_typeof(order_data.value -> 'payments') = 'array'
              then order_data.value -> 'payments'
            else '[]'::jsonb
          end
        ) as payment(value)
      ), 0)
    )
  from public.user_workspaces as workspace
  cross join lateral jsonb_array_elements(
    case
      when jsonb_typeof(workspace.data -> 'orders') = 'array'
        then workspace.data -> 'orders'
      else '[]'::jsonb
    end
  ) as order_data(value)
  where p_token ~ '^trk_[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
    and workspace.data -> 'orders' @> pg_catalog.jsonb_build_array(
      pg_catalog.jsonb_build_object('trackingToken', p_token)
    )
  limit 1;
$$;

revoke all on function public.get_public_order_tracking(text) from public;
grant execute on function public.get_public_order_tracking(text) to anon, authenticated;

create or replace function public.smartcouture_create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(pg_catalog.btrim(new.raw_user_meta_data ->> 'full_name'), ''), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger smartcouture_create_profile_after_signup
  after insert on auth.users
  for each row execute function public.smartcouture_create_profile_for_new_user();

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.smartcouture_set_updated_at();
create trigger user_preferences_set_updated_at before update on public.user_preferences
  for each row execute function public.smartcouture_set_updated_at();
create trigger garment_projects_set_updated_at before update on public.garment_projects
  for each row execute function public.smartcouture_set_updated_at();
create trigger user_workspaces_set_updated_at before update on public.user_workspaces
  for each row execute function public.smartcouture_set_updated_at();

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.garment_projects enable row level security;
alter table public.library_categories enable row level security;
alter table public.library_items enable row level security;
alter table public.user_files enable row level security;
alter table public.user_workspaces enable row level security;

revoke all on public.profiles, public.user_roles, public.user_preferences,
  public.garment_projects, public.library_categories, public.library_items,
  public.user_files, public.user_workspaces from anon, authenticated;
grant select, insert, update, delete on public.profiles, public.user_preferences,
  public.garment_projects, public.user_files, public.user_workspaces to authenticated;
grant select on public.user_roles to authenticated;
grant select, insert, update, delete on public.library_categories, public.library_items to authenticated;

create policy profiles_select_own on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy profiles_insert_own on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));
create policy profiles_update_own on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy profiles_delete_own on public.profiles
  for delete to authenticated using (id = (select auth.uid()));

create policy user_roles_select_own on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));

create policy user_preferences_select_own on public.user_preferences
  for select to authenticated using (user_id = (select auth.uid()));
create policy user_preferences_insert_own on public.user_preferences
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy user_preferences_update_own on public.user_preferences
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy user_preferences_delete_own on public.user_preferences
  for delete to authenticated using (user_id = (select auth.uid()));

create policy garment_projects_select_own on public.garment_projects
  for select to authenticated using (owner_id = (select auth.uid()));
create policy garment_projects_insert_own on public.garment_projects
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy garment_projects_update_own on public.garment_projects
  for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy garment_projects_delete_own on public.garment_projects
  for delete to authenticated using (owner_id = (select auth.uid()));

create policy library_categories_read_authenticated on public.library_categories
  for select to authenticated using (true);
create policy library_categories_admin_insert on public.library_categories
  for insert to authenticated with check ((select public.is_admin()));
create policy library_categories_admin_update on public.library_categories
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy library_categories_admin_delete on public.library_categories
  for delete to authenticated using ((select public.is_admin()));

create policy library_items_read_published on public.library_items
  for select to authenticated using (is_published or (select public.is_admin()));
create policy library_items_admin_insert on public.library_items
  for insert to authenticated with check ((select public.is_admin()));
create policy library_items_admin_update on public.library_items
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy library_items_admin_delete on public.library_items
  for delete to authenticated using ((select public.is_admin()));

create policy user_files_select_own on public.user_files
  for select to authenticated using (owner_id = (select auth.uid()));
create policy user_files_insert_own on public.user_files
  for insert to authenticated with check (
    owner_id = (select auth.uid())
    and (storage.foldername(object_path))[1] = (select auth.uid())::text
    and (
      project_id is null
      or exists (
        select 1 from public.garment_projects as projects
        where projects.id = project_id and projects.owner_id = (select auth.uid())
      )
    )
  );
create policy user_files_update_own on public.user_files
  for update to authenticated using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and (storage.foldername(object_path))[1] = (select auth.uid())::text
    and (
      project_id is null
      or exists (
        select 1 from public.garment_projects as projects
        where projects.id = project_id and projects.owner_id = (select auth.uid())
      )
    )
  );
create policy user_files_delete_own on public.user_files
  for delete to authenticated using (owner_id = (select auth.uid()));

create policy user_workspaces_select_own on public.user_workspaces
  for select to authenticated using (owner_id = (select auth.uid()));
create policy user_workspaces_insert_own on public.user_workspaces
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy user_workspaces_update_own on public.user_workspaces
  for update to authenticated using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
create policy user_workspaces_delete_own on public.user_workspaces
  for delete to authenticated using (owner_id = (select auth.uid()));

insert into storage.buckets (id, name, public)
values ('user-files', 'user-files', false)
on conflict (id) do nothing;
insert into storage.buckets (id, name, public)
values ('library-assets', 'library-assets', false)
on conflict (id) do nothing;

create policy user_files_storage_read_own on storage.objects
  for select to authenticated using (
    bucket_id = 'user-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy user_files_storage_insert_own on storage.objects
  for insert to authenticated with check (
    bucket_id = 'user-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy user_files_storage_update_own on storage.objects
  for update to authenticated using (
    bucket_id = 'user-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  ) with check (
    bucket_id = 'user-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy user_files_storage_delete_own on storage.objects
  for delete to authenticated using (
    bucket_id = 'user-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy library_assets_read_available on storage.objects
  for select to authenticated using (
    bucket_id = 'library-assets'
    and (
      (select public.is_admin())
      or exists (
        select 1 from public.library_items as items
        where items.storage_path = name and items.is_published
      )
    )
  );
create policy library_assets_admin_insert on storage.objects
  for insert to authenticated with check (
    bucket_id = 'library-assets' and (select public.is_admin())
  );
create policy library_assets_admin_update on storage.objects
  for update to authenticated using (
    bucket_id = 'library-assets' and (select public.is_admin())
  ) with check (
    bucket_id = 'library-assets' and (select public.is_admin())
  );
create policy library_assets_admin_delete on storage.objects
  for delete to authenticated using (
    bucket_id = 'library-assets' and (select public.is_admin())
  );
