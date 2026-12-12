# V7 CAFÉ Menu

A bilingual, interactive café menu built with React, TypeScript, Vite, GSAP, and Motion. The menu has nine full-screen chapters: an introduction, drip coffee, espresso, matcha, acai, V7 cold drinks, water, desserts, and bakery & breakfast coming soon.

## Run locally

```sh
npm ci
npm run dev
```

Vite prints the local URL. Create a production build with `npm run build`; preview it with `npm run preview`.

The menu is a static frontend. Its cart persists in the browser and the order button opens WhatsApp with the item and customization summary for confirmation.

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
