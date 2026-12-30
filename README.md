# Studio Munir

Website of Studio Munir, a web and software company in Enschede, the Netherlands. We design and build websites, online stores and custom software in English, Dutch and Arabic.

Live: https://studio-mu.netlify.app

The site is plain HTML, CSS and JavaScript with no build step. The free site check runs on one Netlify Function, whose only dependency is `node-html-parser`.

## Structure

```
index.html            Markup and meta tags
css/styles.css        All styles, design tokens at the top
js/lang-init.js       Picks the language and direction before the first paint
js/main.js            Translations (EN / AR / NL) and page behavior
js/mail.js            Contact email address, kept out of the markup
js/site-check.js      Site check form and report
netlify/functions/    Site check function and its modules
scripts/              Tests and HTML fixtures
assets/img/           Page images (WebP)
assets/video/         Hero phone preview video (WebM)
assets/logo/          Favicon
og-studio-mu.jpg      Social preview image (1200×630)
apple-touch-icon.png  iOS home-screen icon
netlify.toml          Security headers, 404 rules, functions directory
robots.txt, sitemap.xml
```

## Local preview

Serve the folder with any static server, for example:

```sh
python -m http.server 8000
# or
npx serve .
```

Then open http://localhost:8000. The security headers from `netlify.toml` only apply on Netlify, and the site check needs its function. To run both locally:

```sh
npm ci
npx netlify-cli dev
```

Then open http://localhost:8888/#check.

## Editing content

- Visible text is translated in `js/main.js` (`translations.en`, `.ar`, `.nl`). Elements in `index.html` point to a key with `data-t` (text or HTML), `data-tp` (placeholder) or `data-ta` (`aria-label`). Change a string in all three languages.
- The language can be forced with `?lang=ar` or `?lang=nl`; the visitor's choice is remembered in `localStorage`.
- Arabic switches the page to `dir="rtl"`. Styles use logical properties (`margin-inline`, `inset-inline-end`, …) so the layout mirrors on its own.
- Colors, fonts and animation durations are CSS custom properties in `:root` at the top of `css/styles.css`.
- The contact form does not send email. It opens WhatsApp with the message prefilled.

## Site check

A visitor enters an address, the function opens that page and runs 16 checks, and the browser shows the score with the evidence for each check.

`POST /api/site-check` with `{ "url": "example.com" }` returns:

```
{ url, finalUrl, score, verdict, counts, checks: [{ id, group, weight, title, status, evidence, params }] }
```

`status` is `pass` (full weight), `improve` (half), `fix` (zero) or `unchecked` (left out). The weights add up to 100, and the score is the share earned of the checks that ran. `verdict` is `strong` from 85, `good_base` from 60 and `needs_work` below that. The checks and their weights are in `netlify/functions/lib/checks.js`.

A check whose side request (`robots.txt`, `sitemap.xml`, `favicon.ico` or the `http://` version) ran out of time is `unchecked`, with `params.case` set to `timeout` and no `evidence`: it is unknown, not missing, and does not count in the score.

Errors return `{ error, message }`:

| Code | Status |
|---|---|
| `invalid_url`, `blocked_address`, `bad_request` | 400 |
| `method_not_allowed` | 405 |
| `rate_limited` (with `Retry-After`) | 429 |
| `unreachable`, `too_large`, `not_html` | 502 |
| `timeout` | 504 |

The function opens addresses typed by strangers, so it is deliberately strict:

- Only `http` and `https` on ports 80 and 443. Private, local and reserved addresses are refused, and the address is checked again at the moment of connecting.
- At most 3 redirects, each validated like the first address.
- 8 seconds in total for all requests of one check, 1.5 MB per page, HTML only, and 1.5 seconds for parsing.
- 10 checks an hour per IP address. The counter lives in the memory of one function instance, so it resets on a cold start and is not shared. It is a brake, not a hard quota.
- Reports are not stored. A finished check logs only the domain and the score.

The browser builds the visible text from `id`, `status` and `params`, using the `siteCheck` strings in `js/main.js`. A new check or a new `params.case` needs a string in all three languages; until then the English `title` and `evidence` are shown.

## Tests

```sh
npm ci
npm test
```

The tests use a local server on 127.0.0.1 and do not need internet access.

## Deployment

Netlify deploys the `main` branch automatically. There is no build command, and the publish directory is the repository root. Netlify installs the function's dependency from `package-lock.json`. Because the root is public, `netlify.toml` answers 404 for `/scripts`, `/netlify`, `/node_modules` and the package files. Pull requests get a deploy preview.

## Content Security Policy

`netlify.toml` sends a strict CSP:

- Scripts, styles and images load only from this site, plus Google Fonts for stylesheets and font files.
- Inline `<script>`, inline `style` attributes, `on*` handler attributes and `data:` images are blocked. JSON-LD data blocks are fine.

A new third-party script, font, image host or embed needs the matching directive in `netlify.toml` extended, otherwise the browser blocks it. Netlify features that inject scripts into the page (snippet injection, some analytics) need the same.

After changing headers, check a deploy preview with `curl -I <preview-url>` and the browser console.
