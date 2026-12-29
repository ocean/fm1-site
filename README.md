# fm-1.drewr.dev

The site for Drew's M-VAVE FM-1 projects: a static site that `scripts/build.mjs` copies into `dist/` for GitHub Pages.

```
index.html               the index: links to each project
llms.txt, llms-full.txt  what all this is, for language models (each project folder has its own llms-full.txt)
assets/site.css          shared styles (swap the typeface with the --font variable)
assets/flair.css, .js    the index's hover themes, one in each project's look
assets/fonts.css         the projects' typefaces: Silkscreen, Departure Mono, VT323, IM Fell
assets/fonts/            the font files, all SIL OFL 1.1 (licences alongside)
assets/fm-switch-icon.svg  FM-SWITCH's 32 x 32 app icon, from the pixel map in FM-SWITCH's scripts/make-icon.py
fm-switch/               FM-SWITCH, the iOS and macOS app (../FM-SWITCH); fm-switch/retro/ is the 8-bit look
fm1kit/                  FM1Kit, the Swift package under it (../FM1Kit), in the manner of Apple's docs
estampie/                ESTAMPIE, the firmware (../estampie): a placeholder the build replaces
bootloader-check/        the bootloader check, for firmware developers (data.json from the weekly scan)
fm1-moment/              The FM-1 Moment, a history of the custom-firmware boom (its data refreshed weekly)
privacy/                 FM-SWITCH's privacy policy
scripts/                 the build, checks, scanners and update scripts
*.json                   pinned releases (estampie.json, fm1kit.json) and FM-SWITCH's firmwares.json
```

Pointing at a project on the index switches the whole page into that project's look (CSS with
`:has()`, keyed on an `.is-active` class that `assets/flair.js` sets; keyboard focus works without it).
Only fonts, colours and things that don't change the list's size are swapped, so the hovered card never
moves out from under the pointer.

On touch screens, pressing a project previews its look for as long as the finger stays down, and a tap
plays it for about half a second before opening the page. A press that turns
into a scroll cancels the preview.

## Files the projects publish here

Two projects publish their own files into this site, each pinned to a release and checked by SHA-256.
While nothing is pinned, this repository's placeholder files are used.

- ESTAMPIE's site (its front page, browser emulator, installer, sound editor, guide, firmware and llms
  files) is built and released from the [estampie repository](https://github.com/ocean/estampie): each
  release attaches the whole site as `estampie-site-X.Y.zip`. `estampie.json` pins one:
  `{ "version", "url", "sha256" }`. The build downloads the zip, checks it and unpacks it into
  `dist/estampie/`, and the checks then cover ESTAMPIE's guide, installer, editor and emulator too.
  Before a new release is pinned, its zip's build attestation must verify (`gh attestation verify`): built
  on GitHub's runners from `ocean/estampie` at the release's tag, by a version of the FM-1 Firmware Hub's
  shared workflow (`zvenson/fm1-build`) listed in `trustedSignerDigests` in `scripts/update-estampie.mjs`.
  That workflow lives in a repository this site doesn't control, so when it releases a new version,
  review it and add its digest there; until then, releases built with it aren't pinned.
- FM1Kit's `llms.txt` and `llms-full.txt` are kept by the [FM1Kit repository](https://github.com/ocean/FM1Kit)
  alongside its README and DocC. `fm1kit.json` pins a release tag and each file's SHA-256:
  `{ "tag", "files": { "llms.txt": "...", "llms-full.txt": "..." } }`. The build fetches them from that
  tag (never `main`, which can describe unreleased features) into `dist/fm1kit/`.

Downloads are cached in `.artifacts/cache/`. The "Update projects" workflow
(`.github/workflows/update-projects.yml`) looks for newer releases every day, or when run by hand, and
opens a pull request updating the pin (`npm run update:estampie` and `npm run update:fm1kit` do the same
locally). CI checks the pull request, and merging it deploys. Opening the pull request needs Settings ›
Actions › General › "Allow GitHub Actions to create and approve pull requests"; without it the workflow
pushes the branch and leaves opening the pull request to you.

## The firmware list

`firmwares.json` (served at https://fm-1.drewr.dev/firmwares.json, open to any site)
is the FM-1 firmware list FM-SWITCH downloads. FM-SWITCH's `fm1-catalogue` tool builds it from the firmware
hub, fm1-editor.com, aroum's FM1 Resource Hub and mutant.cloud. The "Update the firmware list" workflow
(`.github/workflows/update-firmwares.yml`) runs it on macOS every 12 hours, reading The Firmware Hub's
catalog.json only at 20:41 UTC, as the hub's terms allow it once a day; the 08:41 run keeps the hub's
firmwares from the last list (`--without-hub`). Then a separate job running only this
repository's code checks the result (`scripts/validate-firmwares.mjs`: the format the app reads, https for
anything it downloads, real SHA-256 values, sane sizes) and commits it to `main` only when the list itself
has changed. CI then checks and deploys it. FM-SWITCH's code never gets a token that can write here.

The hub's list is CC BY 4.0, and its terms ask for this credit wherever it's passed on, which
firmwares.json carries in its `credit` field and the FM-SWITCH page shows: "Firmware list: The Firmware
Hub – thefirmwarehub.com" (https://thefirmwarehub.com), under CC BY 4.0
(https://creativecommons.org/licenses/by/4.0/). FM-SWITCH changes it: it adds the firmwares on
fm1-editor.com, aroum's FM1 Resource Hub and mutant.cloud, and downloads each firmware from its maker, not
from the hub.

## The FM-1 Moment's figures

The FM-1 Moment's charts, its table of daily counts and its table of what each directory counts are
drawn at build time (`scripts/fm1-moment/render.mjs`) from three files in `fm1-moment/`: `releases.csv`
(one row per firmware, by first public release), `fm1-editor-daily.csv` (fm1-editor.com's count at its
last update of each day in October 2026) and `directories.json`. The page's source has a marker comment
where each one goes, and `<span data-fill>` for each figure inside a sentence, such as the range of
counts and how many appeared from 13 to 20 October. The growth chart runs from 27 September to the day
the site is built, Melbourne time, until its cut-off on 30 November (`window` in
`scripts/fm1-moment/data.mjs`); the fm1-editor.com chart stays on October.

The "Refresh the FM-1 Moment" workflow (`.github/workflows/refresh-fm1-moment.yml`) runs
`scripts/fm1-moment/refresh.mjs` every Monday morning, Melbourne time. It counts what aroum's FM1
Resource Hub, fm1-editor.com, Leo Kuroshita's FM-1 CFW Database, FMDB and The Firmware Hub (from
`firmwares.json`) list, and adds firmwares new to aroum's list to `releases.csv`, dated by their earliest
GitHub release, or else their author's first commit. A sound firmware's family follows Leo Kuroshita's
lineage where it places one. altstrument publishes no data, so its count is checked by hand, and the
prose is never changed. Every change goes into one pull request for review, whose description lists as
many as fit, with a link to the full report when some don't. While that's open, later refreshes wait. A
firmware a review turns down goes in `fm1-moment/not-counted.json`, with a reason, so the refresh doesn't
propose it again.

## Working on it

Needs Node 24 (`.nvmrc`).

```bash
npm install
npx playwright install chromium   # once, for the checks
npm run lint      # ESLint, Stylelint and html-validate
npm run build     # copies the public files into dist/
npm run check     # accessibility, contrast, links and console errors, in a real browser
npm run ci        # all three, as CI runs them
npm run dev       # build, serve dist/ at http://localhost:8788, rebuild and reload on every change
npm run preview   # build once, then serve dist/ at http://localhost:8788
```

`npm run check` loads every page in headless Chromium: the index plain and in each project's theme, at
desktop and phone sizes, FM1Kit's page in light and dark, and the 404 page. In each it runs axe (WCAG 2.2
A and AA, and best practice), measures text contrast itself wherever axe can't (text over the themes'
gradients and textures), and fails on any file that doesn't load, any broken link inside the site
(including those in `llms.txt` and `llms-full.txt`) and any console error. Screenshots of each state go to
`.artifacts/check/`.

## Deploying

The site is served by GitHub Pages: just the files in `dist/`, with `404.html` for unknown paths, on
the custom domain `fm-1.drewr.dev` (set in the repository's Pages settings). Its DNS record at Cloudflare
is a DNS-only (grey-cloud) CNAME to `ocean.github.io`, so Cloudflare's bot protection, which is on for
the rest of drewr.dev and can't be turned off for one host, doesn't challenge agents and scripts
fetching the site from data centres. Pages sets the headers itself: every file is cached for ten
minutes and open to any site (`Access-Control-Allow-Origin: *`), which `firmwares.json` and ESTAMPIE's
words files need.

GitHub Actions (`.github/workflows/ci.yml`) lints, builds and checks every push and pull request, and
deploys `main` once the checks pass, then checks the live site (`scripts/check-live.mjs`: content types,
CORS and the 404 page). Screenshots from the checks are kept as a build artefact. No secrets are needed.
