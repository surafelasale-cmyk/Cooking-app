-- ============================================================================
-- Cooking App — Security & RLS Hardening Migration (0002)
-- Run this in Supabase SQL Editor after 0001_initial_schema.sql
-- ============================================================================

-- Replace overly broad "any approved user can write" policies on recipe child
-- tables with strict owner-or-admin checks.

drop policy if exists "Approved write dish_ingredients" on public.dish_ingredients;
create policy "Owner or admin write dish_ingredients" on public.dish_ingredients
  for all using (
    public.is_admin()
    or (
      public.is_approved()
      and exists (
        select 1 from public.dishes d
        where d.id = dish_id and d.author_id = auth.uid()
      )
    )
  )
  with check (
    public.is_admin()
    or (
      public.is_approved()
      and exists (
        select 1 from public.dishes d
        where d.id = dish_id and d.author_id = auth.uid()
      )
    )
  );

drop policy if exists "Approved write version_changes" on public.version_ingredient_changes;
create policy "Owner or admin write version_changes" on public.version_ingredient_changes
  for all using (
    public.is_admin()
    or (
      public.is_approved()
      and exists (
        select 1 from public.recipe_versions v
        where v.id = version_id and v.author_id = auth.uid()
      )
    )
  )
  with check (
    public.is_admin()
    or (
      public.is_approved()
      and exists (
        select 1 from public.recipe_versions v
        where v.id = version_id and v.author_id = auth.uid()
      )
    )
  );

drop policy if exists "Approved write steps" on public.recipe_steps;
create policy "Owner or admin write steps" on public.recipe_steps
  for all using (
    public.is_admin()
    or (
      public.is_approved()
      and exists (
        select 1 from public.recipe_versions v
        where v.id = version_id and v.author_id = auth.uid()
      )
    )
  )
  with check (
    public.is_admin()
    or (
      public.is_approved()
      and exists (
        select 1 from public.recipe_versions v
        where v.id = version_id and v.author_id = auth.uid()
      )
    )
  );

drop policy if exists "Approved write step_ingredients" on public.step_ingredients;
create policy "Owner or admin write step_ingredients" on public.step_ingredients
  for all using (
    public.is_admin()
    or (
      public.is_approved()
      and exists (
        select 1 from public.recipe_steps s
        join public.recipe_versions v on v.id = s.version_id
        where s.id = step_id and v.author_id = auth.uid()
      )
    )
  )
  with check (
    public.is_admin()
    or (
      public.is_approved()
      and exists (
        select 1 from public.recipe_steps s
        join public.recipe_versions v on v.id = s.version_id
        where s.id = step_id and v.author_id = auth.uid()
      )
    )
  );

drop policy if exists "Approved write recipe_equipment" on public.recipe_equipment;
create policy "Owner or admin write recipe_equipment" on public.recipe_equipment
  for all using (
    public.is_admin()
    or (
      public.is_approved()
      and exists (
        select 1 from public.recipe_versions v
        where v.id = version_id and v.author_id = auth.uid()
      )
    )
  )
  with check (
    public.is_admin()
    or (
      public.is_approved()
      and exists (
        select 1 from public.recipe_versions v
        where v.id = version_id and v.author_id = auth.uid()
      )
    )
  );

drop policy if exists "Approved write recipe_images" on public.recipe_images;
create policy "Owner or admin write recipe_images" on public.recipe_images
  for all using (
    public.is_admin()
    or (
      public.is_approved()
      and exists (
        select 1 from public.recipe_versions v
        where v.id = version_id and v.author_id = auth.uid()
      )
    )
  )
  with check (
    public.is_admin()
    or (
      public.is_approved()
      and exists (
        select 1 from public.recipe_versions v
        where v.id = version_id and v.author_id = auth.uid()
      )
    )
  );

drop policy if exists "Approved write step_images" on public.step_images;
create policy "Owner or admin write step_images" on public.step_images
  for all using (
    public.is_admin()
    or (
      public.is_approved()
      and exists (
        select 1 from public.recipe_steps s
        join public.recipe_versions v on v.id = s.version_id
        where s.id = step_id and v.author_id = auth.uid()
      )
    )
  )
  with check (
    public.is_admin()
    or (
      public.is_approved()
      and exists (
        select 1 from public.recipe_steps s
        join public.recipe_versions v on v.id = s.version_id
        where s.id = step_id and v.author_id = auth.uid()
      )
    )
  );

drop policy if exists "Approved insert revisions" on public.recipe_revisions;
create policy "Owner or admin insert revisions" on public.recipe_revisions
  for insert with check (
    public.is_admin()
    or (
      public.is_approved()
      and exists (
        select 1 from public.recipe_versions v
        where v.id = version_id and v.author_id = auth.uid()
      )
    )
  );

-- Secure invite-token checker (callable before login without exposing invite_links rows)
create or replace function public.check_invite_token(raw_token_hash text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.invite_links
    where token_hash = raw_token_hash
      and is_active = true
      and (expires_at is null or expires_at > now())
  );
$$;
