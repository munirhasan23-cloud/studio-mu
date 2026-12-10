# Studio Mu

Portfolio site for Studio Mu, a web studio building websites, platforms and automation for Arabic-speaking businesses.

Live: https://studio-mu.netlify.app

The site is plain HTML, CSS and JavaScript. There is no build step and there are no dependencies.

## Structure

```
index.html            Markup and meta tags
css/styles.css        All styles, design tokens at the top
js/main.js            Translations (EN / AR / NL) and page behavior
js/mail.js            Contact email address, kept out of the markup
assets/img/           Page images (WebP)
assets/logo/          Favicon
og.jpg                Social preview image (1200×630)
apple-touch-icon.png  iOS home-screen icon
netlify.toml          Security headers
robots.txt, sitemap.xml
```

## Local preview

Serve the folder with any static server, for example:

```sh
python -m http.server 8000
# or
npx serve .
```

Then open http://localhost:8000. The security headers from `netlify.toml` only apply on Netlify.

## Editing content

- Visible text is translated in `js/main.js` (`translations.en`, `.ar`, `.nl`). Elements in `index.html` point to a key with `data-t` (text or HTML) or `data-tp` (placeholder). Change a string in all three languages.
- The language can be forced with `?lang=ar` or `?lang=nl`; the visitor's choice is remembered in `localStorage`.
- Arabic switches the page to `dir="rtl"`. Styles use logical properties (`margin-inline`, `inset-inline-end`, …) so the layout mirrors on its own.
- Colors, fonts and animation durations are CSS custom properties in `:root` at the top of `css/styles.css`.
- The contact form does not send email. It opens WhatsApp with the message prefilled.

## Deployment

Netlify deploys the `main` branch automatically. There is no build command, and the publish directory is the repository root. Pull requests get a deploy preview.

## Content Security Policy

`netlify.toml` sends a strict CSP:

- Scripts, styles and images load only from this site, plus Google Fonts for stylesheets and font files.
- Inline `<script>`, inline `style` attributes, `on*` handler attributes and `data:` images are blocked. JSON-LD data blocks are fine.

A new third-party script, font, image host or embed needs the matching directive in `netlify.toml` extended, otherwise the browser blocks it. Netlify features that inject scripts into the page (snippet injection, some analytics) need the same.

After changing headers, check a deploy preview with `curl -I <preview-url>` and the browser console.
