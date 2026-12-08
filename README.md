# Dov’s Archive — Childhood Artwork Collection

An editorial web archive for cataloging and sharing Dov’s childhood artwork under a customizable **Archival Taxonomy (`ARC`)**, with client-side binary EXIF/XMP/PNG/WebP/HEIC metadata extraction, automatic age calculation, pigment swatch sampling, and a live **Supabase + Vercel / Netlify** cloud backend.

- **Public Visitors (Anyone with the link):** Browse **Exhibition**, **Index**, **Shelves** (by Age, Subject, or Year), and **Taxonomy**, search/filter, inspect full plates, copy direct share links (`?plate=...`), and download printable archival wall labels (`.png`).
- **Curator Mode (Only you):** Sign in via **Magic Link** or **Email + Password** from the subtle `Curator Sign In` link in the footer (or visit `/?curator=1`) to upload photos directly from your phone or laptop, inspect EXIF metadata, edit notes, star favorites, and customize Archival Taxonomy classes live.

---

## 5-Minute Launch Guide (Supabase + Vercel or Netlify)

### Step 1 — Set up Supabase (Free Tier)
1. Create a free project at [supabase.com](https://supabase.com).
2. In your Supabase dashboard, open **SQL Editor → New query**, paste the full contents of [`supabase/schema.sql`](./supabase/schema.sql), **replace `'you@example.com'` on line 14 with your own email address** (you can list a second parent’s email too), and click **Run**.
   - This creates:
     - `public.archive_curators` (allowlist enforced by Row Level Security so nobody else can upload or edit)
     - `public.archive_settings` (Dov’s name, birthdate, description, and customizable Archival Taxonomy classes)
     - `public.artworks` (catalog entries)
     - Public `artworks` Storage bucket (readable by anyone with the link, writable only by curators)
3. Create your Curator login in **Authentication → Users → Add user → Create new user** (enter the same email you put in `archive_curators`, set a password, and check **Auto Confirm User**).
4. Recommended: In **Authentication → Providers → Email** (or Sign In / Providers settings), disable **Allow new users to sign up** so only accounts you create exist.
5. Copy your project credentials from **Project Settings → API**:
   - **Project URL** (`https://xxxxx.supabase.co`)
   - **anon / publishable key**

### Step 2 — Deploy to Vercel or Netlify (Free Tier)
Push this repository to GitHub (or import the folder directly), then:

**On Vercel:**
1. Click **Add New → Project** and import your repository.
2. Framework Preset is detected automatically as **Vite** (`npm run build`, output `dist`).
3. Under **Environment Variables**, add:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase anon/publishable key
4. Click **Deploy**.

**On Netlify:**
1. Click **Add new site → Import an existing project** and select your repository.
2. Build command `npm run build` and publish directory `dist` are preconfigured in [`netlify.toml`](./netlify.toml).
3. Under **Environment variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Click **Deploy site**.

### Step 3 — Configure Magic Link Redirect URL (Optional, for Passwordless Phone Login)
In Supabase → **Authentication → URL Configuration**:
- Set **Site URL** to your live Vercel/Netlify URL (e.g. `https://dov-archive.vercel.app`)
- Add the same URL to **Redirect URLs**

Now you can open your live URL on your phone, tap **Curator Sign In** in the footer, upload photos straight from your camera roll, and text the site link (or any individual artwork’s **Copy link**) to family!

---

## Local Development

```bash
npm install
cp .env.example .env.local
# Optional: fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local
# (Leaving them unset runs in Local Demo Mode using browser IndexedDB)
npm run dev
```

## Archival Taxonomy Format (`ARC`)
- **Hundreds (`000`–`900`)**: Dov’s completed age in years on the date made (`200s` Age 2, `300s` Age 3, …)
- **Tens (`x00`–`x99`)**: Subject / Theme class (`x10` Creatures & Animals, `x20` Family & People, `x50` Space & Cosmos, … — rename or add custom two-digit classes like `x15` Dinosaurs anytime in **Settings → Taxonomy Classes**)
- **Decimal Cutter (`.YYMM`)**: Year and month extracted automatically from photo EXIF / XMP / PNG metadata or filename timestamps
- **Suffix (`-01`)**: Sequential accession slot within the same age, class, and month
