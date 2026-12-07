---
name: reactjs-seo-html
description: Guide to replacing and maintaining SEO meta tags in index.html and PWA manifest.json for the web-reactjs boilerplate. Load when bootstrapping a new app, rebranding, or auditing meta tags (title, description, OG, Twitter Card, itemprop, canonical URL, favicon, theme-color, PWA manifest).
---

# ReactJS SEO — index.html & PWA Manifest Skill

Load this file whenever you need to:

- Bootstrap a new app and replace placeholder values in `index.html`
- Update app name, description, URL, or thumbnail
- Add or fix Open Graph / Twitter Card / Schema.org meta tags
- Change favicon, theme-color, or canonical URL
- Configure or update `manifest.json` for PWA support
- Audit `index.html` or `manifest.json` for missing or stale SEO/PWA fields

---

## File Locations

```
apps/{app}/
├── index.html              ← static SEO meta tags (do NOT use react-helmet for app-level tags)
└── public/
    ├── manifest.json       ← PWA manifest
    ├── favicon.ico
    └── img/
        ├── icon-16x16.png
        ├── icon-32x32.png
        ├── icon-180x180.png
        ├── icon-512x512.png
        └── thumbnail/
            └── share.png  ← OG image (600×400 px)
```

---

## Icon Naming Convention

All icon files live under `public/img/` and follow the pattern `icon-{size}x{size}.png`:

| File                             | Usage                                    |
| -------------------------------- | ---------------------------------------- |
| `public/img/icon-16x16.png`      | Browser tab favicon (16px)               |
| `public/img/icon-32x32.png`      | Browser tab favicon (32px)               |
| `public/img/icon-180x180.png`    | Apple Touch Icon / homescreen            |
| `public/img/icon-512x512.png`    | PWA splash screen & app icon             |
| `public/favicon.ico`             | Legacy fallback (32×32)                  |
| `public/img/thumbnail/share.png` | OG image for social sharing (600×400 px) |

Referenced in `index.html` as `/img/icon-{size}x{size}.png` (absolute from `public/`).
Referenced in `manifest.json` as `img/icon-{size}x{size}.png` (relative from `public/`).

---

## Replaceable Placeholders

When bootstrapping, search-replace all occurrences of these tokens in `index.html` and `manifest.json`:

| Placeholder              | Replace with                                 | Example                                                                            |
| ------------------------ | -------------------------------------------- | ---------------------------------------------------------------------------------- |
| `{{APP_NAME}}`           | Short app/brand name                         | `Acme Monitor`                                                                       |
| `{{APP_TITLE}}`          | Full title shown in browser tab & OG         | `Acme Monitor — Media Monitoring Dashboard`                                       |
| `{{APP_DESCRIPTION}}`    | One-sentence description (≤ 160 chars)       | `Pantau pemberitaan media massa dan media sosial secara real-time.` |
| `{{APP_KEYWORDS}}`       | Comma-separated keywords                     | `media monitoring, dashboard, analytics`                                          |
| `{{APP_AUTHOR}}`         | Brand / company name                         | `Acme Monitor`                                                                       |
| `{{APP_URL}}`            | Canonical production URL (no trailing slash) | `https://app.acme.example`                                                        |
| `{{APP_THEME_COLOR}}`    | Brand primary hex color                      | `#1E3A5F`                                                                          |
| `{{APP_TWITTER_HANDLE}}` | Twitter/X handle (with @)                    | `@acme`                                                                      |
| `{{APP_OG_IMAGE}}`       | Absolute path to OG thumbnail (600×400 px)   | `/img/thumbnail/share.png`                                                         |
| `{{APP_LOCALE}}`         | OG locale                                    | `id_ID`                                                                            |
| `{{APP_LANG}}`           | BCP 47 language tag                          | `id`                                                                               |

---

## Canonical index.html Template

```html
<!doctype html>
<html lang="{{APP_LANG}}">
  <head>
    <meta charset="UTF-8" />
    <meta
      name="viewport"
      content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no"
    />
    <meta http-equiv="x-ua-compatible" content="ie=edge" />

    <title>{{APP_NAME}}</title>

    <link
      rel="icon"
      type="image/png"
      sizes="32x32"
      href="/img/icon-32x32.png"
    />
    <link
      rel="icon"
      type="image/png"
      sizes="16x16"
      href="/img/icon-16x16.png"
    />

    <!-- Primary Meta -->
    <meta name="description" content="{{APP_DESCRIPTION}}" />
    <meta name="keywords" content="{{APP_KEYWORDS}}" />
    <meta name="author" content="{{APP_AUTHOR}}" />
    <meta name="theme-color" content="{{APP_THEME_COLOR}}" />
    <meta name="robots" content="index,follow" />
    <meta name="referrer" content="no-referrer" />

    <!-- Canonical -->
    <link rel="canonical" href="{{APP_URL}}" />

    <!-- Open Graph -->
    <meta property="og:site_name" content="{{APP_TITLE}}" />
    <meta property="og:url" content="{{APP_URL}}" />
    <meta property="og:title" content="{{APP_TITLE}}" />
    <meta property="og:description" content="{{APP_DESCRIPTION}}" />
    <meta property="og:image" content="{{APP_OG_IMAGE}}" />
    <meta property="og:image:width" content="600" />
    <meta property="og:image:height" content="400" />
    <meta property="og:locale" content="{{APP_LOCALE}}" />
    <meta property="og:type" content="website" />

    <!-- Schema.org / itemprop -->
    <meta itemprop="name" content="{{APP_TITLE}}" />
    <meta itemprop="description" content="{{APP_DESCRIPTION}}" />
    <meta itemprop="image" content="{{APP_OG_IMAGE}}" />
    <meta itemprop="url" content="{{APP_URL}}" />
    <meta itemprop="author" content="{{APP_AUTHOR}}" />
    <meta itemprop="publisher" content="{{APP_AUTHOR}}" />

    <!-- Twitter Card -->
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:site" content="{{APP_TWITTER_HANDLE}}" />
    <meta name="twitter:title" content="{{APP_TITLE}}" />
    <meta name="twitter:description" content="{{APP_DESCRIPTION}}" />
    <meta name="twitter:url" content="{{APP_URL}}" />
    <meta name="twitter:image" content="{{APP_OG_IMAGE}}" />

    <!-- Phosphor Icons (local CDN) -->
    <link
      rel="stylesheet"
      type="text/css"
      href="/cdn-assets/icons/@phosphor-icons/regular/style.css"
    />
    <link
      rel="stylesheet"
      type="text/css"
      href="/cdn-assets/icons/@phosphor-icons/thin/style.css"
    />
    <link
      rel="stylesheet"
      type="text/css"
      href="/cdn-assets/icons/@phosphor-icons/light/style.css"
    />
    <link
      rel="stylesheet"
      type="text/css"
      href="/cdn-assets/icons/@phosphor-icons/bold/style.css"
    />
    <link
      rel="stylesheet"
      type="text/css"
      href="/cdn-assets/icons/@phosphor-icons/fill/style.css"
    />
    <link
      rel="stylesheet"
      type="text/css"
      href="/cdn-assets/icons/@phosphor-icons/duotone/style.css"
    />

    <!-- PWA Manifest -->
    <link rel="manifest" href="/manifest.json" />
  </head>

  <body>
    <noscript>You need to enable JavaScript to run this app.</noscript>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

---

## Canonical manifest.json Template

```json
{
  "short_name": "{{APP_NAME}}",
  "name": "{{APP_TITLE}}",
  "description": "{{APP_DESCRIPTION}}",
  "icons": [
    {
      "src": "favicon.ico",
      "sizes": "32x32",
      "type": "image/x-icon"
    },
    {
      "src": "img/icon-16x16.png",
      "type": "image/png",
      "sizes": "16x16"
    },
    {
      "src": "img/icon-32x32.png",
      "type": "image/png",
      "sizes": "32x32"
    },
    {
      "src": "img/icon-180x180.png",
      "type": "image/png",
      "sizes": "180x180"
    },
    {
      "src": "img/icon-512x512.png",
      "type": "image/png",
      "sizes": "512x512"
    },
    {
      "src": "img/icon-512x512.png",
      "type": "image/png",
      "sizes": "512x512",
      "purpose": "maskable"
    }
  ],
  "start_url": "/?standalone=true",
  "display": "standalone",
  "theme_color": "{{APP_THEME_COLOR}}",
  "background_color": "#ffffff",
  "lang": "{{APP_LANG}}"
}
```

---

## Rules

- **All values come from the client/project brief** — ask the user if any placeholder is unclear before writing.
- `{{APP_DESCRIPTION}}` must be ≤ 160 characters — Google truncates beyond that.
- `{{APP_OG_IMAGE}}` must be an absolute path to a 600×400 image at `public/img/thumbnail/share.png`.
- Icon files must follow the naming pattern `icon-{size}x{size}.png` under `public/img/`. Do not use `favicon-{size}x{size}.png` or `images/` — use `img/`.
- `manifest.json` icon paths are relative from `public/` (no leading `/`). `index.html` favicon paths are absolute from `public/` (with leading `/`).
- `twitter:card` defaults to `summary_large_image`. Use `summary` only if no large thumbnail is available.
- Do not use `react-helmet`, `react-helmet-async`, or any runtime meta-tag library for the static app-level tags. Those belong in `index.html` only.
- `usePageTitle` in `src/hooks/use-page-title.ts` handles **per-page `document.title`** at runtime — `<title>` in `index.html` is just the initial/fallback. See `reactjs-menu-config` skill § Page Title.
- Duplicate `<meta charset>` and `<meta viewport>` tags must be removed — keep exactly one of each.
- Remove legacy/redundant tags: `meta property="title"`, `meta property="quote"`, `meta property="og:quote"`, `meta property="og:hashtag"`, `meta property="og:site"`, `meta name="googlebot"`, `meta name="msnbot"`, `meta name="next-head-count"`, `meta itemprop="thumbnailUrl"`, `meta itemprop="og:image:*"`, duplicate `meta httpEquiv`.
- When URL is not yet known (pre-production), use `http://localhost:5173` as temporary value and note it must be replaced before go-live.

---

## Checklist — After Replacing

### index.html

- [ ] All `{{PLACEHOLDER}}` tokens replaced — no leftover tokens
- [ ] `<title>` matches `{{APP_NAME}}`
- [ ] `og:title` / `twitter:title` match `{{APP_TITLE}}`
- [ ] `og:description` / `twitter:description` / `name="description"` all use `{{APP_DESCRIPTION}}` (≤ 160 chars)
- [ ] `og:image` and `twitter:image` point to `/img/thumbnail/share.png`
- [ ] Favicon links use `/img/icon-32x32.png` and `/img/icon-16x16.png`
- [ ] `canonical` URL is the correct production URL
- [ ] `theme-color` matches the brand primary color
- [ ] No duplicate `<meta charset>` or `<meta viewport>`
- [ ] No legacy tags from the old boilerplate

### manifest.json

- [ ] `short_name` is the short app name (≤ 12 chars ideal)
- [ ] `name` is the full app title
- [ ] `description` matches `{{APP_DESCRIPTION}}`
- [ ] All icon paths use `img/icon-{size}x{size}.png` convention
- [ ] `theme_color` matches `index.html` theme-color
- [ ] `lang` is set (e.g. `id` for Indonesian apps)
- [ ] `display` is `standalone`
