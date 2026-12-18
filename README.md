# matteomorellini.github.io

Personal site: research write-ups in the style of an interactive article, plus projects.

Built with [Astro](https://astro.build), MDX and Svelte islands. Fonts are self-hosted, and the output is static, so it runs on any host.

## Run locally

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # static site in dist/
```

## Where things live

| Path | What |
|---|---|
| `src/content/research/*.mdx`, `src/content/projects/*.mdx` | One file per article. The frontmatter fills the header, byline, BibTeX and references. |
| `src/data/site.js` | Lists on the homepage, the public contact address and the sky relay address. |
| `src/data/wefix.js` | Data behind the WεFix figures, copied from the paper's tables. |
| `src/data/about.js` | The stops, asides and photos of the About page. |
| `src/components/figures/` | Interactive figures (Svelte). |
| `src/components/prose/` | Sidenote, Cite (hover card), Figure, Stats, Compare, Ornament. |
| `src/styles/global.css` | Design tokens and article styles. |

Colour carries meaning across the site: **coral** marks a shortcut or bias, **blue** marks the model working as intended.

## Deploy

`.github/workflows/deploy.yml` builds and publishes to GitHub Pages on every push to `main` (*Settings → Pages → Source* is set to *GitHub Actions*).

Notes for anyone (or any coding agent) continuing the work are in `CLAUDE.md`.

## The sky over Trento (footer easter egg)

Clicking "Trento, Italy" in the footer shows the aircraft around Trento right now, from
[adsb.lol](https://adsb.lol), a free and open ADS-B network (data under ODbL). adsb.lol does not let
web pages call it directly, so a tiny Cloudflare Worker in `sky-relay/` fetches the data, keeps only what
the page draws, and caches it for 10 seconds. The site itself stays on GitHub Pages.

The relay runs at `https://trento-sky.trento-sky.workers.dev` (set in `src/data/site.js`). It stays within Cloudflare's free Workers plan; if `SKY_URL` is empty, "Trento, Italy" is plain text.

**Try it locally**

```sh
cd sky-relay && npm install && npm run dev   # relay on http://localhost:8787
npm run dev                                  # in the site folder; .env.development points at the relay
```

**Deploy (once)**

1. Create a free Cloudflare account at https://dash.cloudflare.com/sign-up.
2. Log in from the terminal and deploy:
   ```sh
   cd sky-relay
   npx wrangler login
   npm run deploy
   ```
   Wrangler prints the relay's address, like `https://trento-sky.<your-subdomain>.workers.dev`.
3. Put that address in `src/data/site.js` (`export const SKY_URL = '...'`), then rebuild and push the site.

Only the origins listed in `sky-relay/wrangler.toml` (`ALLOWED_ORIGINS`) can read the relay from a browser.
Add your custom domain there if you get one, and run `npm run deploy` again.
