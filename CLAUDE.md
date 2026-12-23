# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Personal portfolio website built with Astro 7, showcasing experiences, projects, and education. Deployed at https://lucasmartinez.xyz.

**Design Philosophy**: Minimalist, monochrome, all-lowercase, JetBrains Mono everywhere. Source of truth for the current design: `design_handoff_portfolio/README.md` (round 3).

## Development Commands

Uses **bun** as package manager:

```bash
bun run dev      # Start dev server
bun run build    # Build for production
bun run check    # Typecheck (astro check) — CI runs this + build
bun run preview  # Preview production build
```

## Architecture

### Framework & Routing
- **Astro 7** with strict TypeScript configuration (`astro/tsconfigs/strict`)
- File-based routing in `src/pages/`
- Static site generation (SSG)
- Pages: `index.astro` (en), `fr/index.astro`, `kr/index.astro`, `now.astro`, `404.astro`

### Internationalization (i18n)
Multi-language support for English (default) and French:
- No Astro `i18n` config: routing is file-based; each page passes `lang` explicitly
- Translations centralized in [src/i18n/translations.ts](src/i18n/translations.ts)
- Helper: `useTranslations(lang)`; `fr` is a `Partial` of `en` keys — missing French keys fall back to English
- Home page is rendered by [src/components/HomePage.astro](src/components/HomePage.astro) for both [src/pages/index.astro](src/pages/index.astro) (en) and [src/pages/fr/index.astro](src/pages/fr/index.astro) (fr)
- Default locale (English) served at root without prefix
- **Language availability by page**:
  - Home page (`/`): Available in English and French (`/fr/`)
  - Now page (`/now`): **English only** (no language links: it uses `SubPageShell`, not `SiteHeader`)
  - 404 page ([src/pages/404.astro](src/pages/404.astro)): English only, `noindex`, served by Cloudflare via `not_found_handling: "404-page"`
  - `/kr/` easter egg: `noindex`, excluded from the sitemap
  - The header `now` link always points to the English `/now` regardless of current language

### Content Management
No Astro Content Collections. The site is fully page-driven; all copy lives in [src/i18n/translations.ts](src/i18n/translations.ts) and [src/data/profile.ts](src/data/profile.ts).

The `stuff-i-like` and `snippets` pages were removed before open-sourcing the repo (commits `7e88c62`, `264dbff`); no leftover translation keys remain.

### Component Architecture
- **Layout**: [src/layouts/BaseLayout.astro](src/layouts/BaseLayout.astro) - SEO, meta tags, global styles, theme system. Props: `title`, `description`, `lang`, `alternates`, `image` (default `/og.png`), `noindex`
- **Shells**: [src/layouts/HomeShell.astro](src/layouts/HomeShell.astro) (home pages) and [src/layouts/SubPageShell.astro](src/layouts/SubPageShell.astro) (`/now`, `404`: non-sticky top bar with BackButton + ThemeToggle) wrap `BaseLayout`
- **Page Sections**: Hero, About, Experiences, Projects, Education, Contact (Contact renders the `Footer` © line)
- **Shared building blocks**: `TimelineRow` (`variant: 'inline' | 'stacked'`, used by Experiences and Education), `ProjectCard` (whole card is the link when the project has a URL), `Footer` (© line + optional slot)
- **UI Components**:
  - SiteHeader - fixed header on the home pages and `/kr/`: name (revealed once scrolled past 70% of `#hero`), `now` link, language links, ThemeToggle
  - ThemeToggle (◐) - shown on all pages
  - BackButton - rendered by `SubPageShell` (so on `/now` and `404`)
  - Home page easter eggs (mounted by `HomeShell`, so not on `/now`, `404` or `/kr/`): [src/components/EasterEggs.astro](src/components/EasterEggs.astro) is the only code loaded with the page and only holds the triggers. Each egg's script, styles and kanji outline are downloaded on first trigger (dynamic `import()`); only one egg plays at a time (`playExclusive` in [src/scripts/easterEggs.ts](src/scripts/easterEggs.ts)), `esc` stops any of them
    - effect run ([src/scripts/effectRun.ts](src/scripts/effectRun.ts)): clicking the `effect` skill pill or typing "effect" runs the project cards as fibers (concurrency 3, one card fails twice and retries with a doubling delay) with a trace panel. Fiber names are read from the rendered cards
    - sword cut ([src/scripts/swordCut.ts](src/scripts/swordCut.ts)): typing "musashi", five quick clicks on the word "reading" of the bio (same counter as the eclipse, `onQuickClicks` in `EasterEggs.astro`), a fast straight mouse drag that does not start on text, or a horizontal swipe on touch screens. An ink stroke crosses the page, two inert copies of the page slip apart along it, then the page gives way to blank paper in the theme colours where 宮本武蔵 (miyamoto musashi) is written, and everything fades back. A tribute to vagabond, never named on screen
    - eclipse ([src/scripts/eclipse.ts](src/scripts/eclipse.ts)): five quick clicks on the theme toggle. It always ends on the dark theme and changes theme by clicking the real toggle (see **Theme** below), which is why the click counter ignores untrusted clicks. Drawn like an ink panel: grey hatched sky, black sun with a thin white fringe, print grain, the kanji 蝕 in a corner. A tribute to berserk, never named on screen
    - Egg styles live in `src/styles/*.css` and are imported with `?inline`, then injected by `addStyles` ([src/scripts/lazyStyles.ts](src/scripts/lazyStyles.ts)): a plain CSS import in a lazy script is hoisted by Astro into every page
    - The kanji (宮本武蔵, miyamoto musashi, and 蝕, the eclipse) are the only mark each egg shows: no title, no logo. They are SVG outlines baked from Yuji Boku (SIL OFL) into `src/scripts/kanji/` by `bun scripts/generate-kanji.ts` (needs network, output committed): the site font is a latin subset. No manga is named on the page; the only hints are three hover effects: the `effect` pill turns into `yield*` (`whisper` in `easterEggs.ts`), the word "reading" of `about.paragraph2` is sliced by an ink line (`.slice`, CSS only, in `About.astro`), and the theme toggle turns into a black sun (CSS only, global styles in `EasterEggs.astro`, so on the home pages only). That translation carries HTML and is rendered with `set:html`
- **Styling**: Global tokens and shared classes (`.container`, `.section-title`, `.page-title`, `.page-subtitle`, `.link`, `.sr-only`, `@keyframes fadeUp`) live in `BaseLayout.astro`. Font: JetBrains Mono via Astro's Fonts API (`fonts` in [astro.config.mjs](astro.config.mjs), exposed as `--font-mono`, self-hosted at build time)

### Theming System
CSS custom properties in BaseLayout:
- Theme variables: `--bg`, `--fg`, `--fg-muted`, `--text-2`, `--text-3`, `--pill-text`, `--border`, `--pill-border`, `--header-border`, `--header-bg`, `--card-bg`
- Theme switcher controlled by `data-theme="dark"` attribute
- Smooth transitions via `--transition` property

### Static Assets
Located in `public/` directory (served at root):
- `favicon.svg` (follows the OS theme) and `apple-touch-icon.png` (180×180, home screen) - "lm" in JetBrains Mono baked as paths; regenerate both with `bun scripts/generate-icons.ts` (needs network, output committed)
- `robots.txt`
- `_headers` - security headers + cache policy (read by Cloudflare at deploy)
- `og.png` - 1200×630 Open Graph image; regenerate with `bun scripts/generate-og.ts` (downloads JetBrains Mono from Google Fonts and renders text as paths with `opentype.js` + `sharp`, so the output doesn't depend on installed fonts; it needs network, so the PNG is committed and NOT regenerated in CI)

### Deployment
Deployed to **Cloudflare Workers** as static assets (Git-connected, auto-deploy on push to `master`):
- Config in [wrangler.jsonc](wrangler.jsonc): `assets.directory` points to `dist/`, no SSR adapter (site stays `output: "static"`); `assets.not_found_handling: "404-page"` serves `dist/404.html`
- Build command: `bun run build`; deploy via `wrangler deploy`
- `public/_headers` reproduces the security headers and asset caching previously handled by nginx

## Key Patterns

**Adding new translations**: Update [src/i18n/translations.ts](src/i18n/translations.ts) for all supported languages (en, fr). English-only keys are allowed (`fr` is `Partial`); `/kr/` has no translations.

**Styling conventions**: Use CSS custom properties for theme-aware colors; maintain minimalist, monochrome, monospace aesthetic throughout

**Language routing**: English at root (`/`), French at `/fr/`. Note: `/kr/` Korean language is just an easter egg (no translations needed)

**Motion**: every animation (hero fade-up, typing, /now fade-up and pulse, card lift) must be neutralised under `@media (prefers-reduced-motion: reduce)` in the component that declares it; the hero typing script shows the full sentence instead. No scroll-reveal: content must be visible without JS (the typed tagline has a `<noscript>` fallback).

**Verification**: `bun run check && bun run build` is the gate; [.github/workflows/ci.yml](.github/workflows/ci.yml) runs it on push/PR. `bun run verify` model checks the easter eggs with TLA-ts (models in `verification/`, see README): a model copies the logic of the functions it names, so update it when you change them, and run it.

**Theme**: applied before first paint by the inline `is:inline` bootstrap in `BaseLayout.astro`; [src/scripts/themePreference.ts](src/scripts/themePreference.ts) only wires the toggle click. Do not duplicate theme resolution.

**BackButton component**: Reusable navigation component at [src/components/BackButton.astro](src/components/BackButton.astro)
- Props: `href` (required), `label` (optional, defaults to "← home")
- Rendered in the `SubPageShell` top bar, so it appears on `/now` and `404`
