# Cooking App

Recipe sharing and smart cooking assistant built for **\$0/month** with **Next.js (JavaScript)**, **React**, **Tailwind CSS**, **Supabase (PostgreSQL, Auth, Storage)**, **Vercel**, and **Vitest**.

## Quick start
```powershell
npm.cmd install
Copy-Item .env.local.example .env.local
# Fill in NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
npm.cmd run dev
```

## Scripts
- `npm.cmd run dev` — start local dev server
- `npm.cmd run build` — production build
- `npm.cmd run test:unit` — run Vitest unit tests (`tests/domain.test.js`)
- `npm.cmd run lint` — run ESLint

## Deploying to Vercel (Milestone 14)
1. Push this project to a **private GitHub repository**.
2. Import the repo in [vercel.com](https://vercel.com) (Hobby free tier — personal, non-commercial use).
3. Add environment variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `NEXT_PUBLIC_APP_URL`.
4. Add your Vercel URL to **Supabase → Authentication → URL Configuration → Redirect URLs**.

## Privacy note (share before inviting friends)
We store your display name, username, account email (private, managed by Supabase Auth), recipes, comments, ratings, saved lists (visible only to approved friends), and cooking history. Passwords are never stored in our database. Public pages show display names only — never emails.
