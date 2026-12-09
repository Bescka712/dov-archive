-- ============================================================================
-- Dov's Childhood Artwork Archive — Supabase Database & Storage Schema
-- Run this entire script once in your Supabase Dashboard -> SQL Editor.
-- ============================================================================

-- 1. Curator Allowlist
--    Only signed-in users whose email appears here can upload, edit, delete,
--    or modify archive settings and taxonomy classes.
create table if not exists public.archive_curators (
  email text primary key,
  created_at timestamptz not null default now()
);

-- REPLACE THIS WITH YOUR OWN EMAIL ADDRESS (you can add a partner/spouse too!)
insert into public.archive_curators (email)
values ('you@example.com')
on conflict (email) do nothing;

-- Security-definer helper evaluated by every write RLS policy
create or replace function public.is_curator()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.archive_curators
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

alter table public.archive_curators enable row level security;

drop policy if exists "Curators can verify own allowlist status" on public.archive_curators;
create policy "Curators can verify own allowlist status"
  on public.archive_curators
  for select
  to authenticated
  using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- 2. Archive Settings & Customizable Archival Taxonomy (Singleton Row id = 1)
create table if not exists public.archive_settings (
  id integer primary key check (id = 1),
  child_name text not null default 'Dov',
  birthdate date not null default '2021-03-14',
  subtitle text not null default 'Every drawing, painting, and collage filed under a personal Archival Taxonomy — automatically dated from photo metadata and indexed by age and theme.',
  taxonomy jsonb not null default '{
    "systemName": "Archival Taxonomy",
    "codePrefix": "ARC",
    "ageClasses": [
      {"code": 0,   "label": "000s", "title": "Infancy & Early Marks",       "range": "Under 1 yr"},
      {"code": 100, "label": "100s", "title": "First Line & Grasp",          "range": "Age 1"},
      {"code": 200, "label": "200s", "title": "Kinetic Scribble",            "range": "Age 2"},
      {"code": 300, "label": "300s", "title": "Emerging Forms",              "range": "Age 3"},
      {"code": 400, "label": "400s", "title": "Pre-Schematic & Worlds",      "range": "Age 4"},
      {"code": 500, "label": "500s", "title": "Narrative & Invention",       "range": "Age 5"},
      {"code": 600, "label": "600s", "title": "Architecture & Systems",      "range": "Age 6"},
      {"code": 700, "label": "700s", "title": "Observation & Detail",        "range": "Age 7"},
      {"code": 800, "label": "800s", "title": "Composition & Studies",       "range": "Age 8"},
      {"code": 900, "label": "900s", "title": "Late Childhood & Experiments","range": "Age 9+"}
    ],
    "subjects": [
      {"code": "10", "id": "creatures",   "label": "Creatures & Animals"},
      {"code": "20", "id": "people",      "label": "Family & People"},
      {"code": "30", "id": "vehicles",    "label": "Vehicles & Machines"},
      {"code": "40", "id": "nature",      "label": "Nature & Weather"},
      {"code": "50", "id": "space",       "label": "Space & Cosmos"},
      {"code": "60", "id": "places",      "label": "Places & Homes"},
      {"code": "70", "id": "abstract",    "label": "Abstract & Motion"},
      {"code": "80", "id": "stories",     "label": "Stories & Imaginary Worlds"},
      {"code": "90", "id": "experiments", "label": "Experiments & Studies"},
      {"code": "00", "id": "general",     "label": "General & Unsorted"}
    ]
  }'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.archive_settings (id)
values (1)
on conflict (id) do nothing;

alter table public.archive_settings enable row level security;

drop policy if exists "Public can read archive settings" on public.archive_settings;
create policy "Public can read archive settings"
  on public.archive_settings
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Curators can update archive settings" on public.archive_settings;
create policy "Curators can update archive settings"
  on public.archive_settings
  for update
  to authenticated
  using (public.is_curator())
  with check (public.is_curator());

drop policy if exists "Curators can insert archive settings" on public.archive_settings;
create policy "Curators can insert archive settings"
  on public.archive_settings
  for insert
  to authenticated
  with check (public.is_curator());

-- 3. Artworks Catalog Table
create table if not exists public.artworks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  date date not null,
  time text default '',
  subject text not null default 'general',
  medium text default '',
  paper text default '',
  story text default '',
  tags text[] not null default '{}',
  favorite boolean not null default false,
  image_path text not null,
  thumb_path text,
  palette text[] not null default '{}',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists artworks_date_idx on public.artworks (date desc, created_at desc);
create index if not exists artworks_subject_idx on public.artworks (subject);

alter table public.artworks enable row level security;

drop policy if exists "Public can read artworks" on public.artworks;
create policy "Public can read artworks"
  on public.artworks
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Curators can insert artworks" on public.artworks;
create policy "Curators can insert artworks"
  on public.artworks
  for insert
  to authenticated
  with check (public.is_curator());

drop policy if exists "Curators can update artworks" on public.artworks;
create policy "Curators can update artworks"
  on public.artworks
  for update
  to authenticated
  using (public.is_curator())
  with check (public.is_curator());

drop policy if exists "Curators can delete artworks" on public.artworks;
create policy "Curators can delete artworks"
  on public.artworks
  for delete
  to authenticated
  using (public.is_curator());

-- 4. Public Image Storage Bucket ("artworks")
--    Anyone with the link can view artwork images; only curators can upload/delete.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'artworks',
  'artworks',
  true,
  52428800, -- 50 MB max per file (supports high-res images & 3D .glb meshes)
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'model/gltf-binary', 'application/octet-stream']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view artwork images" on storage.objects;
create policy "Public can view artwork images"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'artworks');

drop policy if exists "Curators can upload artwork images" on storage.objects;
create policy "Curators can upload artwork images"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'artworks' and public.is_curator());

drop policy if exists "Curators can update artwork images" on storage.objects;
create policy "Curators can update artwork images"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'artworks' and public.is_curator())
  with check (bucket_id = 'artworks' and public.is_curator());

drop policy if exists "Curators can delete artwork images" on storage.objects;
create policy "Curators can delete artwork images"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'artworks' and public.is_curator());
