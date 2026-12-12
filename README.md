# wafiq. — services portfolio

Personal site for Wafiq: websites, a free YouTube class (WFC), and 1-on-1 classes
(Dev to Production, Jimat Token, Edit Video guna Claude). Every call to action opens
WhatsApp with a ready-made message for that service.

Plain HTML, CSS and JavaScript. No build step, no framework.

## Features

- **BM / EN** toggle (Bahasa Melayu by default), remembered per visitor
- **Light / dark** mode that follows the system, with a manual toggle
- **WhatsApp links** with a pre-filled message per service; the number is never printed on the page
- **Time-limited promo** that removes itself after its end date
- Mobile-first layout, `prefers-reduced-motion` respected throughout
- Three.js scenes for the decorative 3D bits (loaded from a CDN)

## Project structure

```
index.html            all page markup (BM text as the no-JS fallback), meta + JSON-LD
favicon.ico
robots.txt
css/style.css         all styles
js/
  theme.js            light/dark mode, runs before paint
  i18n.js             BM + EN strings and the language toggle
  main.js             nav, reveal, carousel, WhatsApp links, promo expiry…
  scene.js            Three.js knot in the contact section
  mono-particles.js   particle effect in the Hermes section
img/
  bg/                 page backdrop (mountain line art)
  demo/               website showcase screenshots
  favicon/            tab and home-screen icons
  icons/              tool and brand icons
  me/                 profile photo and header avatar
  og.jpg              1200×630 share preview (WhatsApp, Facebook, X)
  wfc/                free class thumbnails
```

## Run locally

Any static server works, for example:

```sh
python3 -m http.server 8765
```

Then open <http://localhost:8765>. Opening `index.html` straight from disk also mostly
works, but the 3D scenes need a server.

## Editing content

| What | Where |
| --- | --- |
| Any text (both languages) | `js/i18n.js`: the `ms` and `en` blocks share the same keys |
| WhatsApp messages | `js/i18n.js`, keys starting with `wa.msg.` |
| WhatsApp number | `data-wa` on `<section id="contact">` in `index.html` (see below) |
| Prices | the `#pricing` section in `index.html` |
| Promo end date | `data-expires` on `#promo` and on the promo line in the Dev to Prod price card |
| Social links | the `.follow__list` in `index.html` |

When you change visible text, change it in `js/i18n.js` **and** in `index.html`.
The HTML copy is what shows before JavaScript runs.

### WhatsApp number

The number is stored base64-encoded so it does not appear as plain text in the page or
in link previews. It is decoded only when a visitor taps a WhatsApp button. To change
it, encode the number (country code, no `+` or spaces):

```sh
printf '60123456789' | base64
```

Then paste the result into `data-wa="…"`. This keeps the number away from casual
scrapers. It is not real secrecy: WhatsApp shows the number once the chat opens.

### Promo

Anything with `data-expires="2027-01-01T00:00:00+08:00"` is removed on page load
once that time has passed. Change the date to run a new promo.

## Deploy

Once the domain is known, finish the SEO bits in `<head>`: uncomment `canonical` and
`og:url`, make `og:image` and `twitter:image` absolute URLs, and add a `Sitemap:` line
to `robots.txt`.


Upload the whole folder to any static host (Netlify, Vercel, Cloudflare Pages, GitHub
Pages, or a VPS with Nginx). No build is needed.

Source material such as references, the original screen recording and full-size photos
lives outside this folder, in `../business-portfolio-assets/`. It is not part of the site.

## Credits

UI pieces adapted from [Uiverse.io](https://uiverse.io) (MIT). Each one keeps its
credit comment in the code.

- File tree by ashif_6672: <https://uiverse.io/ashif_6672/nice-warthog-84>
- Glow card by dylanharriscameron: <https://uiverse.io/dylanharriscameron/stupid-mole-90>
- Cube pattern by mobinkakei: <https://uiverse.io/mobinkakei/loud-parrot-63>
- Social card by aadium: <https://uiverse.io/aadium/foolish-vampirebat-5>

Also used:

- [Three.js](https://threejs.org) 0.160 (MIT)
- Fonts: [Bricolage Grotesque](https://fonts.google.com/specimen/Bricolage+Grotesque)
  and [Inter](https://fonts.google.com/specimen/Inter) (SIL Open Font License),
  served by Google Fonts

## License

The **code** (HTML, CSS, JavaScript) is released under the [MIT License](LICENSE).

The MIT License does **not** cover the content and media in this repo. This includes
photos of Wafiq, the header avatar, the demo screenshots, the copy and the background
illustration. Product names and logos (Claude, Docker, YouTube, TikTok, Instagram,
Threads, Facebook, WhatsApp and others) belong to their owners and appear only to
refer to those products. Please do not reuse these assets without permission.
