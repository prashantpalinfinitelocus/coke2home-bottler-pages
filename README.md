# coke2home bottler pages

Static pages served as folders of www.coke2home.com:

| Path | Page |
|---|---|
| `/mfgaddress/` | CAN bottler QR landing page: bottling plants (search by plant code, View all table), Explore tiles, brand trail, brand information |
| `/mfgaddress/mbl/` | Moon Beverages bottler page (same structure, its own plant list) |
| `/experiences/` | Campaign page: promotion cards and the “Watch. Sip. Repeat.” video carousel |
| `/experiences/terms-and-service/` | Copy of the Coca‑Cola India Terms of Use |

Plain HTML, CSS and JavaScript; no framework, no server-side code. Content lives in JSON (`site/*/data/`).

## Layout

```
site/
  mfgaddress/      index.html, css/, js/, data/plants.json + brands.json, img/, .htaccess
    mbl/           Moon Beverages page (own css/, js/, images/, fonts/)
  experiences/     index.html, css/, js/, data/promos.json + videos.json, img/, .htaccess, terms-and-service/
  shared/          base.css, fonts (TCCC Unity, Lato, Figtree, DM Mono), shared images
bin-build.sh       site/<page>/ + site/shared/ -> dist/<page>/
```

Each folder's `.htaccess` sets the security headers (strict Content-Security-Policy: no inline code, no
third-party requests), the HTTP→HTTPS and trailing-slash redirects, and cache headers. Because of the CSP, all
CSS/JS lives in files and styles set from JavaScript use the CSSOM.

## Build

```bash
./bin-build.sh          # from a clean commit: dist/mfgaddress/ and dist/experiences/, VERSION = <sha>@<UTC time>
./bin-build.sh --dev    # local preview with uncommitted changes (VERSION ends in -dirty…)
```

The build copies `site/shared/` into each page folder and stamps `?v=<sha>` on CSS/JS/JSON for cache busting.
Every deployed folder serves its build at `/<folder>/VERSION`.

## Deploy

The site runs inside the shared coke2home Elastic Beanstalk application, deployed as one source bundle for all
campaigns. A release adds `dist/mfgaddress/` and `dist/experiences/` to the bundle that is currently running and
changes nothing else; coordinate the window with the team that owns the shared bundle. Roll back by redeploying the
previous application version.

## Notes

- Promo card images (`site/experiences/img/promo-*.webp` and `promo-*-8x.webp`) are built from the client artwork;
  the 8x copies load only when the page is zoomed in (`srcset`).
- Source artwork and design exports are not in this repository.
