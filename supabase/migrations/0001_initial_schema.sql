-- ============================================================================
-- Cooking App — Milestone 2 Initial Database Schema & Row Level Security
-- PostgreSQL (Supabase)
-- ============================================================================

-- Extensions
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PEOPLE & ACCESS
-- ----------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text not null default 'Cook',
  role text not null default 'user' check (role in ('user', 'super_admin')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'suspended')),
  unit_system text not null default 'metric' check (unit_system in ('metric', 'imperial')),
  language text not null default 'en',
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.invite_links (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  label text,
  is_active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.registration_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  invite_link_id uuid references public.invite_links(id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

-- Helper functions (SECURITY DEFINER so RLS can safely read profile status/role)
create or replace function public.is_approved(check_uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = check_uid
      and status = 'approved'
      and deleted_at is null
  );
$$;

create or replace function public.is_admin(check_uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = check_uid
      and role = 'super_admin'
      and status = 'approved'
      and deleted_at is null
  );
$$;

-- Prevent users from escalating their own role or approval status
create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin(auth.uid()) then
    new.role := old.role;
    new.status := old.status;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger trg_protect_profile_privileges
before update on public.profiles
for each row execute function public.protect_profile_privileges();

-- Automatically create a pending profile when a user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, role, status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1), 'Cook'),
    'user',
    'pending'
  )
  on conflict (id) do nothing;

  insert into public.registration_requests (user_id, status)
  values (new.id, 'pending');

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. CATEGORIES, INGREDIENTS, EQUIPMENT & GLOSSARY
-- ----------------------------------------------------------------------------

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  description text,
  created_at timestamptz not null default now()
);

create table public.ingredients (
  id uuid primary key default gen_random_uuid(),
  canonical_name text not null unique,
  default_unit text not null default 'g',
  density_g_per_ml numeric(10,4),
  avg_piece_weight_g numeric(10,2),
  allergen_tags text[] not null default '{}',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.ingredient_aliases (
  id uuid primary key default gen_random_uuid(),
  ingredient_id uuid not null references public.ingredients(id) on delete cascade,
  alias text not null,
  unique (ingredient_id, alias)
);

create table public.substitutions (
  id uuid primary key default gen_random_uuid(),
  ingredient_id uuid not null references public.ingredients(id) on delete cascade,
  substitute_id uuid not null references public.ingredients(id) on delete cascade,
  ratio numeric(10,4) not null default 1,
  notes text,
  check (ingredient_id <> substitute_id),
  unique (ingredient_id, substitute_id)
);

create table public.equipment (
  id uuid primary key default gen_random_uuid(),
  name text not null unique
);

create table public.glossary_terms (
  id uuid primary key default gen_random_uuid(),
  term text not null unique,
  beginner_explanation text not null,
  language text not null default 'en'
);

-- ----------------------------------------------------------------------------
-- 3. DISHES, VERSIONS, STEPS, IMAGES & REVISIONS
-- ----------------------------------------------------------------------------

create table public.dishes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text,
  category_id uuid references public.categories(id) on delete set null,
  author_id uuid references public.profiles(id) on delete set null,
  language text not null default 'en',
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.dish_ingredients (
  id uuid primary key default gen_random_uuid(),
  dish_id uuid not null references public.dishes(id) on delete cascade,
  ingredient_id uuid not null references public.ingredients(id) on delete restrict,
  amount numeric(10,3),
  unit text not null default 'g',
  is_optional boolean not null default false,
  preparation text,
  scaling_rule text not null default 'proportional'
    check (scaling_rule in ('proportional', 'whole_units', 'min_amount', 'optional', 'custom')),
  min_amount numeric(10,3),
  notes text,
  unique (dish_id, ingredient_id)
);

create table public.recipe_versions (
  id uuid primary key default gen_random_uuid(),
  dish_id uuid not null references public.dishes(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  version_name text not null,
  uses_shared_ingredients boolean not null default true,
  uses_shared_steps boolean not null default false,
  servings numeric(6,2) not null default 4 check (servings > 0),
  prep_time_min integer not null default 0 check (prep_time_min >= 0),
  cook_time_min integer not null default 0 check (cook_time_min >= 0),
  difficulty text not null default 'easy' check (difficulty in ('easy', 'medium', 'hard')),
  language text not null default 'en',
  current_revision_id uuid,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.version_ingredient_changes (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.recipe_versions(id) on delete cascade,
  ingredient_id uuid not null references public.ingredients(id) on delete restrict,
  change_type text not null check (change_type in ('add', 'override', 'remove')),
  amount numeric(10,3),
  unit text,
  is_optional boolean not null default false,
  preparation text,
  scaling_rule text default 'proportional'
    check (scaling_rule in ('proportional', 'whole_units', 'min_amount', 'optional', 'custom')),
  min_amount numeric(10,3),
  notes text,
  unique (version_id, ingredient_id)
);

create table public.recipe_steps (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.recipe_versions(id) on delete cascade,
  step_number integer not null check (step_number > 0),
  instruction text not null,
  duration_min integer check (duration_min >= 0),
  has_timer boolean not null default false,
  beginner_tip text,
  unique (version_id, step_number)
);

create table public.step_ingredients (
  step_id uuid not null references public.recipe_steps(id) on delete cascade,
  ingredient_id uuid not null references public.ingredients(id) on delete restrict,
  amount numeric(10,3),
  unit text,
  primary key (step_id, ingredient_id)
);

create table public.recipe_equipment (
  version_id uuid not null references public.recipe_versions(id) on delete cascade,
  equipment_id uuid not null references public.equipment(id) on delete restrict,
  primary key (version_id, equipment_id)
);

create table public.recipe_images (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.recipe_versions(id) on delete cascade,
  storage_path text not null,
  thumb_path text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.step_images (
  id uuid primary key default gen_random_uuid(),
  step_id uuid not null references public.recipe_steps(id) on delete cascade,
  storage_path text not null,
  thumb_path text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.recipe_revisions (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.recipe_versions(id) on delete cascade,
  revision_number integer not null check (revision_number > 0),
  snapshot jsonb not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (version_id, revision_number)
);

alter table public.recipe_versions
  add constraint fk_current_revision
  foreign key (current_revision_id) references public.recipe_revisions(id)
  on delete set null;

create table public.recipe_copies (
  id uuid primary key default gen_random_uuid(),
  source_version_id uuid references public.recipe_versions(id) on delete set null,
  copied_version_id uuid not null references public.recipe_versions(id) on delete cascade,
  copied_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 4. COMMUNITY, COOKING HISTORY & ADMIN LOGS
-- ----------------------------------------------------------------------------

create table public.ratings (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.recipe_versions(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  stars smallint not null check (stars between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (version_id, user_id)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.recipe_versions(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  parent_comment_id uuid references public.comments(id) on delete cascade,
  body text not null,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.saved_recipes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  version_id uuid not null references public.recipe_versions(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, version_id)
);

create table public.cooking_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  version_id uuid references public.recipe_versions(id) on delete set null,
  revision_id uuid references public.recipe_revisions(id) on delete set null,
  servings numeric(6,2) not null default 1 check (servings > 0),
  notes text,
  cooked_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text,
  target_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.invite_links enable row level security;
alter table public.registration_requests enable row level security;
alter table public.categories enable row level security;
alter table public.ingredients enable row level security;
alter table public.ingredient_aliases enable row level security;
alter table public.substitutions enable row level security;
alter table public.equipment enable row level security;
alter table public.glossary_terms enable row level security;
alter table public.dishes enable row level security;
alter table public.dish_ingredients enable row level security;
alter table public.recipe_versions enable row level security;
alter table public.version_ingredient_changes enable row level security;
alter table public.recipe_steps enable row level security;
alter table public.step_ingredients enable row level security;
alter table public.recipe_equipment enable row level security;
alter table public.recipe_images enable row level security;
alter table public.step_images enable row level security;
alter table public.recipe_revisions enable row level security;
alter table public.recipe_copies enable row level security;
alter table public.ratings enable row level security;
alter table public.comments enable row level security;
alter table public.saved_recipes enable row level security;
alter table public.cooking_sessions enable row level security;
alter table public.audit_logs enable row level security;

-- Profiles: public read (never store emails here), owner/admin update
create policy "Profiles readable by all" on public.profiles
  for select using (true);
create policy "Users update own profile" on public.profiles
  for update using (auth.uid() = id or public.is_admin());

-- Invite links & registration requests: admin only
create policy "Admin manages invite links" on public.invite_links
  for all using (public.is_admin());
create policy "Admin manages registration requests" on public.registration_requests
  for all using (public.is_admin());
create policy "User reads own registration request" on public.registration_requests
  for select using (auth.uid() = user_id);

-- Taxonomy: public read, approved/admin write
create policy "Public read categories" on public.categories for select using (true);
create policy "Admin manage categories" on public.categories for all using (public.is_admin());

create policy "Public read ingredients" on public.ingredients for select using (true);
create policy "Approved insert ingredients" on public.ingredients for insert with check (public.is_approved());
create policy "Admin manage ingredients" on public.ingredients for update using (public.is_admin());
create policy "Admin delete ingredients" on public.ingredients for delete using (public.is_admin());

create policy "Public read aliases" on public.ingredient_aliases for select using (true);
create policy "Approved insert aliases" on public.ingredient_aliases for insert with check (public.is_approved());
create policy "Admin manage aliases" on public.ingredient_aliases for all using (public.is_admin());

create policy "Public read substitutions" on public.substitutions for select using (true);
create policy "Admin manage substitutions" on public.substitutions for all using (public.is_admin());

create policy "Public read equipment" on public.equipment for select using (true);
create policy "Approved insert equipment" on public.equipment for insert with check (public.is_approved());
create policy "Admin manage equipment" on public.equipment for all using (public.is_admin());

create policy "Public read glossary" on public.glossary_terms for select using (true);
create policy "Admin manage glossary" on public.glossary_terms for all using (public.is_admin());

-- Dishes & versions: public read (non-deleted), owner/admin write
create policy "Public read active dishes" on public.dishes
  for select using (deleted_at is null or author_id = auth.uid() or public.is_admin());
create policy "Approved create dishes" on public.dishes
  for insert with check (public.is_approved() and author_id = auth.uid());
create policy "Owner or admin update dishes" on public.dishes
  for update using ((public.is_approved() and author_id = auth.uid()) or public.is_admin());

create policy "Public read active versions" on public.recipe_versions
  for select using (deleted_at is null or author_id = auth.uid() or public.is_admin());
create policy "Approved create versions" on public.recipe_versions
  for insert with check (public.is_approved() and author_id = auth.uid());
create policy "Owner or admin update versions" on public.recipe_versions
  for update using ((public.is_approved() and author_id = auth.uid()) or public.is_admin());

-- Recipe child tables: public read, approved write (server actions verify ownership)
create policy "Public read dish_ingredients" on public.dish_ingredients for select using (true);
create policy "Approved write dish_ingredients" on public.dish_ingredients for all using (public.is_approved());

create policy "Public read version_changes" on public.version_ingredient_changes for select using (true);
create policy "Approved write version_changes" on public.version_ingredient_changes for all using (public.is_approved());

create policy "Public read steps" on public.recipe_steps for select using (true);
create policy "Approved write steps" on public.recipe_steps for all using (public.is_approved());

create policy "Public read step_ingredients" on public.step_ingredients for select using (true);
create policy "Approved write step_ingredients" on public.step_ingredients for all using (public.is_approved());

create policy "Public read recipe_equipment" on public.recipe_equipment for select using (true);
create policy "Approved write recipe_equipment" on public.recipe_equipment for all using (public.is_approved());

create policy "Public read recipe_images" on public.recipe_images for select using (true);
create policy "Approved write recipe_images" on public.recipe_images for all using (public.is_approved());

create policy "Public read step_images" on public.step_images for select using (true);
create policy "Approved write step_images" on public.step_images for all using (public.is_approved());

create policy "Public read revisions" on public.recipe_revisions for select using (true);
create policy "Approved insert revisions" on public.recipe_revisions for insert with check (public.is_approved());

create policy "Public read copies" on public.recipe_copies for select using (true);
create policy "Approved insert copies" on public.recipe_copies for insert with check (public.is_approved());

-- Ratings & comments
create policy "Public read ratings" on public.ratings for select using (true);
create policy "Approved insert own rating" on public.ratings
  for insert with check (public.is_approved() and user_id = auth.uid());
create policy "Owner update own rating" on public.ratings
  for update using (public.is_approved() and user_id = auth.uid());
create policy "Owner or admin delete rating" on public.ratings
  for delete using (user_id = auth.uid() or public.is_admin());

create policy "Public read active comments" on public.comments
  for select using (deleted_at is null or user_id = auth.uid() or public.is_admin());
create policy "Approved insert own comment" on public.comments
  for insert with check (public.is_approved() and user_id = auth.uid());
create policy "Owner or admin update comment" on public.comments
  for update using (user_id = auth.uid() or public.is_admin());

-- Saved recipes: FRIENDS-ONLY (approved users) — never visible to visitors or pending users
create policy "Approved friends read saved recipes" on public.saved_recipes
  for select using (public.is_approved());
create policy "Owner insert saved recipe" on public.saved_recipes
  for insert with check (public.is_approved() and user_id = auth.uid());
create policy "Owner delete saved recipe" on public.saved_recipes
  for delete using (user_id = auth.uid());

-- Cooking sessions: owner only
create policy "Owner read cooking sessions" on public.cooking_sessions
  for select using (user_id = auth.uid() or public.is_admin());
create policy "Approved insert cooking session" on public.cooking_sessions
  for insert with check (public.is_approved() and user_id = auth.uid());
create policy "Owner update cooking session" on public.cooking_sessions
  for update using (user_id = auth.uid());

-- Audit logs: admin only
create policy "Admin read audit logs" on public.audit_logs
  for select using (public.is_admin());
create policy "Admin insert audit logs" on public.audit_logs
  for insert with check (public.is_admin());
