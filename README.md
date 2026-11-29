# Developer portfolio

A dark, minimal, scroll-driven portfolio built with Next.js and exported as a static site.

- **Look:** navy base, purple glow, cyan accent. Fonts: Teko, Audiowide, Electrolize.
- **Motion:** a GLSL particle face (Three.js) that reacts to the cursor, Lenis smooth scroll with GSAP ScrollTrigger reveals and parallax, Anime.js text reveals, magnetic buttons, tilt cards, a custom cursor and a CSS-only intro loader.
- **Fast:** Lighthouse 100 / 100 / 100 / 100 (performance, accessibility, best practices, SEO) on mobile and desktop. Three.js, GSAP and Anime.js load after first paint.
- **Readable by machines:** JSON-LD, Open Graph, `robots.txt` (AI crawlers welcome), `sitemap.xml`, and Markdown copies of the content at `/llms.txt`, `/llms-full.txt` and `/portfolio.md`.
- **Respectful:** works without JavaScript, honours `prefers-reduced-motion`, keeps the normal cursor on touch devices, and has a skip link.

## Requirements

- Node.js **22.18 or newer** (the build script imports the TypeScript content directly)
- For `npm run resume`: [Typst](https://typst.app) (`brew install typst`)

## Everyday commands

| Command              | What it does                                                                  |
| -------------------- | ----------------------------------------------------------------------------- |
| `npm install`        | Install dependencies                                                          |
| `npm run dev`        | Start the dev server (Turbopack) at http://localhost:3000                     |
| `npm run build`      | Production build into `out/` (also generates the AI files)                    |
| `npm run serve`      | Serve `out/` with gzip and cache headers, like the real host (port 4173)      |
| `npm test`           | Unit and component tests (Vitest)                                             |
| `npm run test:e2e`   | End-to-end, accessibility (axe) and SEO tests (Playwright). Run `build` first |
| `npm run lighthouse` | Lighthouse on mobile and desktop, median of 3 runs. Run `build` first         |
| `npm run check`      | Everything above, in order                                                    |
| `npm run typecheck`  | TypeScript                                                                    |
| `npm run lint`       | ESLint                                                                        |

The first time you run the end-to-end tests: `npx playwright install chromium`.

## Editing the content

**All copy lives in one file: [`src/content/content.ts`](src/content/content.ts).** The page, the page metadata, the structured data and the Markdown files for AI are all generated from it, so they cannot drift apart. Change a sentence there and everything follows.

- The phone number is intentionally **not** in the content (the site is public).
- `site.url` must match the real address. It is used for canonical links, the Open Graph image and the sitemap.

## Images

Originals go in `source-images/` (git-ignored, never published). Then:

```bash
npm run images
```

This writes AVIF and WebP at several widths to `public/img/` with EXIF and GPS data stripped, applies the navy / purple / cyan tint to the abstract art, and creates `src/content/images.generated.json` (sizes and blur placeholders). Commit the results. File names are mapped in `scripts/optimize-images.mjs`.

## Portraits (cut-outs and effects)

The About portrait and the Moments frames are made from your photos by `npm run portraits`:

1. Each photo is cut out with Apple's on-device Vision model (`scripts/cutout.swift`, the same one behind "Copy Subject" in Photos). Nothing is uploaded. It needs macOS 14 or newer and the Xcode command line tools; the first run compiles the tool.
2. A per-photo treatment from `scripts/make-portraits.mjs` is applied: palette grade, cyan and purple rim lights, particles dissolving off one side, or a black-and-white "sharp subject, smeared crowd" look with grain and vignette.
3. Results land in `source-images/` (git-ignored): `cutouts/` holds the plain transparent PNGs, `processed/` the finished artwork. Then `npm run images` optimises them into `public/img/`.

```bash
npm run portraits              # all of them (a few seconds)
npm run portraits moment-kurta # just one
npm run images                 # optimise the results for the site
```

To add or change a photo, copy the original into `source-images/`, add an entry to `JOBS` in `scripts/make-portraits.mjs` and to `SOURCES` in `scripts/optimize-images.mjs`, then reference it from `content.ts`.

## Resume

The download button serves `public/resume/Aniruddha-Kotal-Resume.pdf`. To publish a new version, either:

```bash
# copy the PDF you already compiled
cp ~/Desktop/resume-typst/resume.pdf public/resume/Aniruddha-Kotal-Resume.pdf

# or compile it from the Typst source (needs `brew install typst` and the Mulish fonts)
npm run resume
python3 scripts/build-resume.py /path/to/resume-folder
```

Your original resume files are never modified. **The PDF is published exactly as written, phone number included.** The page itself, `llms.txt`, `portfolio.md` and the structured data do not contain the number, and tests keep it that way. To publish a copy without the number, use `python3 scripts/build-resume.py --no-phone`.

## Share image (Open Graph)

```bash
npm run build && npm run og
```

Screenshots the real hero (fonts and 3D face included) to `public/og.png` at 1200x630. Re-run it when the hero changes and commit the file.

## Project layout

```
src/app/                 Next.js app: layout, page, robots, sitemap, icon
src/components/          UI: sections/, motion/, Loader/, Nav/, Cursor/, Picture, ...
src/content/             content.ts (all copy) and the generated image manifest
src/lib/                 scroll, ready-gate, tilt and magnetic maths, SEO and AI-file rendering
src/lib/three/           particle scene, GLSL shaders, image sampling
scripts/                 images, resume, og, prebuild (AI files), serve, lighthouse
e2e/                     Playwright tests: site, SEO and AI files, accessibility
public/                  optimized images, resume PDF, og.png (llms.txt etc. are generated)
```

## Deploying to GitHub Pages (free)

The workflow in `.github/workflows/deploy.yml` verifies and deploys on every push to `main`: type check, lint, unit tests, build, end-to-end and accessibility tests, then publish. Lighthouse runs alongside as a report and does not block a release.

One-time setup:

1. Create a **public, empty** repository named exactly `<your-github-username>.github.io` (no README, no licence). That name gives the site the root address `https://<username>.github.io/`.
2. In the repository go to **Settings, Pages, Build and deployment, Source** and choose **GitHub Actions**.
3. Push:

   ```bash
   git remote add origin git@github.com:<your-github-username>/<your-github-username>.github.io.git
   git push -u origin main
   ```

4. Watch the **Actions** tab. When it is green the site is live.

If you use a different repository name, the site is served under `/<repo-name>/`. In that case set `basePath` and `assetPrefix` in `next.config.mjs`, and update `site.url` in `content.ts`.

### Cloudflare Pages instead

Connect the repository, set the build command to `npm run build` and the output directory to `out`. Set `NODE_VERSION=22` as an environment variable. There is no `basePath` to configure.

## Notes

- The intro loader is server-rendered CSS. If JavaScript never runs, it dismisses itself after about 4.6 seconds.
- WebGL failing (old browser, blocked canvas) just leaves the text-only hero in place.
- `llms.txt`, `llms-full.txt` and `portfolio.md` are generated into `public/` by `scripts/prebuild.mjs` and are git-ignored.
