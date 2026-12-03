# Ao Cá Vui Vẻ Web

Frontend built with Next.js App Router, React, TypeScript, Tailwind CSS, and Firebase Firestore.

## Project structure

```text
src/
  app/
    (auth)/              Login and registration routes with their shared layout
    (main)/              Main application routes and the shared app shell
    admin/_components/   Admin-only analytics section
  assets/fonts/          Geist font used by next/font/local, with its license
  components/
    shared/              Components reused across routes
    ui/                  Reusable UI primitives
    Blog/, DailyCheckIn/, Hero/, Leaderboards/  Feature components
  config/                Firebase and API configuration
  hooks/                 Reusable React hooks
  interfaces/            Shared TypeScript data types
  layouts/               Application shell and navigation
  services/              API and Firestore operations
  utils/                 Small shared helpers
```

Route groups do not add URL segments. For example, `app/(auth)/login` remains `/login`, and `app/(main)/dashboard` remains `/dashboard`. The marketplace route is `/marketplace`.

Geist is loaded with `next/font/local`, which optimizes a font file supplied by the app; it does not include Geist itself. Set `NEXT_PUBLIC_SITE_URL` to the deployed site's origin (for example, `https://example.com`) so social image URLs resolve absolutely. The site domain is intentionally not guessed in source.

## Development

```bash
bun install
bun run dev
bun run typecheck
bun run test
bun run build
bun run start
```

Firebase analytics schema and Firestore rules deployment notes are in [docs/firebase-analytics.md](docs/firebase-analytics.md).
