# V7 CAFÉ Menu

A bilingual, interactive café menu built with React, TypeScript, Vite, GSAP, and Motion. The menu has nine full-screen chapters: an introduction, drip coffee, espresso, matcha, acai, V7 cold drinks, water, desserts, and bakery & breakfast coming soon.

The visual palette follows the brand board: espresso brown `#1F0B04`, warm ivory `#F8EADC`, charcoal black `#111316`, muted cocoa `#5A4034`, warm taupe `#A58C7A`, and soft sand `#D8C6B3`.

## Run locally

```sh
npm ci
npm run dev
```

Vite prints the local URL. Create a production build with `npm run build`; preview it with `npm run preview`.

The cart persists in the browser and the order button opens WhatsApp with the item and customization summary for confirmation. Use the sun/moon control in the top bar to switch between dark and light themes; the choice is remembered in the browser. Published menu edits are shared through Supabase.

On phones, the chapter picker jumps smoothly between categories while the menu scrolls continuously.

## Menu administration

Open `/menu-admin.html` and enter the shared administrator access code. The code is validated by a Supabase Edge Function and is not included in the public site bundle. The editor supports bilingual item names/descriptions, AED prices, small sizes, serving details, allergens, tasting notes, image URLs, and item customizations. Edits are drafts until **Publish menu** is selected.

For an existing Supabase project, run the SQL migrations in `supabase/migrations/` in order in the Supabase SQL Editor. Deploy the `menu-admin` Edge Function and set the Supabase Function secrets `ADMIN_ACCESS_CODE` and `MENU_ADMIN_SESSION_SECRET` (at least 32 random characters). Set `ALLOWED_ORIGINS` to the exact site origin(s), comma-separated. Do not put these secrets in the repository or frontend environment. Use a unique, high-entropy access code; short/common codes can be guessed even with server-side validation. Failed logins are limited to five attempts per IP per 15 minutes.

The function uses the Supabase service role to read and publish the menu only after validating a short-lived signed session. Public menu reads remain protected by the existing RLS policies. `supabase/functions/menu-admin/README.md` documents the deployment steps.

The loading screen uses an animated CSS coffee pour and works without external image assets.

## Deploy to Netlify

Connect the repository to Netlify and use:

- **Build command:** `npm run build`
- **Publish directory:** `dist`

The Vite build defaults to `/` for Netlify, including custom domains and root URLs.

## Deploy to GitHub Pages

The workflow in `.github/workflows/deploy-pages.yml` builds the Vite app with the project path and publishes `dist` whenever changes are pushed to `main`. In **Settings → Pages**, set the source to **GitHub Actions**. The project site is `https://m6-fxd.github.io/chocolate-brand-store/`.

## Menu content and imagery

Menu names, bilingual descriptions, prices, allergens, serving sizes, and options are in `src/data.ts`. The interface and responsive styling are in `src/App.tsx` and `src/app.css`. Product photography loads from Unsplash when available, with original local SVG artwork in `public/menu-art` as an offline fallback.

The previous Cacao & Co. static-storefront files remain in the repository for reference; they are not included in the Vite build or the published menu.
