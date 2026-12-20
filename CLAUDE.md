# Working on this site

Matteo Morellini's personal research portfolio, read mainly by PhD admissions committees and
research-engineer hiring managers. Start with `README.md` for how to run, build and deploy it; this
file records the decisions and preferences behind it, so new work stays consistent.

## Non-negotiable rules

- **Every number and claim must come from a real source**: the WεFix paper, the CV, a project's
  repository or report. Anything illustrative (a toy, a schematic grid, made-up probabilities) is
  labelled as illustrative in the figure caption. When unsure, ask instead of inventing.
- **WεFix is only ever "an arXiv preprint"** (arXiv:2612.18990). Never add a venue, a submission,
  or a review status anywhere: page text, BibTeX, captions, file names, commit messages.
- **No personal email or phone number.** The only public contact is the university address in
  `EMAIL` (`src/data/site.js`).
- **Teammates are credited in a project's byline**, as a `With` row in the frontmatter `meta`
  (Riccardo Benevelli on audio search, Riccardo Miolato on delivery agents, Luca Carpella on sycophancy). Prose stays about the
  work, not who did which part.
- **Don't commit or push unless asked.** When asked, follow Conventional Commits.

## Voice and copy

- First person, plain, concrete; short sentences. No hype words. Contractions ("I’m"), curly
  apostrophes, British spelling (colour, analyse, labelled).
- One term per idea. Methods that know the bias are "given the bias" (not "told", not "bias prior").
  The nine CLIP models are "backbones". GraFPrint is introduced once, then "GraFP".
- Dates: "Oct. 2024 – Sep. 2025", "Since Dec. 2026". Avoid month-precise "now" labels that go stale.
- Arrows: → for links within the site, ↗ for external ones, ↓ for in-page.
- Every named method or tool on a write-up gets a `Cite` and a `references` entry, verified against
  a bibliographic index; never cite from memory.
- Headline (homepage): "Models take *shortcuts.* I trace them to the source, and edit them out."
  An earlier "I find where they live" was rejected as creepy.
- The About page avoids "me in …" captions and anything too intimate (a Steinbeck epigraph line was
  removed). Photo notes name places: "Appennino Reggiano, my local gem", "Snæfellsnes, Iceland, wind
  included", "Catan, everywhere we go".

## Visual language

- Two pillars: elegant and modern ("a fresh breath of air"), and Distill-style write-ups whose
  interactive figures teach the idea. References the owner likes: distill.pub (especially
  distill.pub/2021/gnn-intro), transformer-circuits.pub, goodfire.com.
- **Light mode only. Subtle motion**, always with a `prefers-reduced-motion` fallback.
- **Small designer-portfolio details, never dashboard widgets.** A status pill and a live nav clock
  were rejected for looking "like an update from a weather forecast".
- Tokens live in `src/styles/global.css`. **Colour carries meaning everywhere: coral = the
  shortcut, bias or problem; blue = the model as intended, or our method**; warm greys for context.
  Never use coral or blue decoratively (kickers, thumbnail highlights), and never as the two ends of a
  neutral scale: signed values use ink and warm sand, as in `InflationToy.svelte`.
  No new hues: on the delivery-agents page, Fig. 2 uses coral for the language model (the only
  part that can get a mission wrong) and blue for the agent's own code. Violet and teal were tried and
  rejected as foreign to the site; avoid coloured text inside a `<mark>`.
- Type: Instrument Serif (display), Newsreader (body), Geist Mono (labels, uppercase). Caveat appears
  only in the About page's colored-pencil photo notes. Never uppercase math (σ becomes Σ), or the name
  WεFix (ε becomes Ε): inside an uppercase label, wrap it in `<span class="nocase">` (`<tspan>` in SVG).
  Keep uppercase mono labels short; a full sentence goes in normal case.
  Instrument Serif lacks U+2011, so use `keepHyphens()` (`src/lib/text.ts`) for titles with hyphens.
- Scannable prose: **bold** for the few key words and numbers of a paragraph, and one `<mark>`
  (a warm-sand highlighter stroke) for the sentence per section worth keeping. Started on the
  multi-GPU page.

## Figures

- Each write-up page needs real interactive figures: direct manipulation, linked views, animated
  transitions, a visible cause and effect. "Toggle, then read a number" is not enough.
- Check every figure at 1280 px and at 375 px wide: no horizontal scroll, no overlapping labels, no
  console errors. Respect reduced motion. Make controls keyboard-accessible.
- The homepage hero is `HeroShortcut.svelte` (FIG. 0). The first two images, gradient maps and
  outcomes come from the paper's Fig. 3; the four other photos are Fig. 6 Waterbirds images whose
  outcome is a labelled sketch. It speaks the language of the write-up's Figs. 1 and 2: their words, read by components in
  an encoder. It is an abstraction with a balance the owner asked for: 24 layers and five words felt
  cramped, five bare layers and three words too empty. So eight layers with faint dots for the other components, a faint blue band "searched by WεFix" over the last four (the edit sweeps it and resets each component as it passes), four words,
  space around each part, no label for the layers, no percentages. Keep the hero short: details belong in the explorable.
- Svelte 5 runes. Don't name a variable `state` (it clashes with `$state`). Segmented controls
  (`.seg`) mark the selected option with `aria-pressed`. In SVG, write subscripts as `tspan`s.
- Data: `src/data/wefix.js` (Tables 1, 2, 3, 14 of the paper, transcribed and checked),
  `src/data/delivery_bb.js` (the delivery-agents planner's own search trees, exported through its
  validation harness on a map made for the page, since the test map put parcels on delivery cells; the
  exporter reproduces the test's trees exactly), `missions.js` (the evaluation suite's 25 missions, plus
  hand-written arguments in the prompts' format and Table 1 of the report), `src/data/about.js` (the About road), `src/data/spmv1.js`, `spmv2.js` (Tables I–III of the
  SpMV reports) and `spmv3.js` (per-GPU work, traffic and communication share, generated from the
  multi-GPU repository's result CSVs), `src/data/songfinder.js` (Tables 3 and 6 of the SongFinder report,
  plus per-step timings and real misidentifications from its `results/benchmark_*_500songs.json`),
  `src/data/sycophancy.js` (the sycophancy course report's Figs. 1–3, digitised from its vector paths and checked against
  its text, and Tables I–II; the report is the source of every number, the knowledge base only for details it lacks; the
  llama in Fig. 3, `public/sycophancy/llama.webp`, is the owner's own photo, in an illustrative dialogue),
  `src/data/mri.js` (AUROC curves digitised from Fig. 4.3 of the bachelor’s thesis) and `public/mri/*.webp` (six
  384 px tiles per slice: scan, expert mask, then the predictions for 1, 8, 16 and 91 patients, recovered from the
  colours of thesis Figs. 4.4 to 4.7; Fig. 3 of that page computes Dice and AUROC from them). The weight counts on the
  page come from the Weight-Inflation notebook, which trains only the patch embedding and the classifier.
- Size figures in CSS pixels (`bind:clientWidth`), not by scaling a fixed viewBox to the column:
  a figure should fit in one screen at 1280 × 800, with 10–12 px labels.
- Fig. 2 of the WεFix page (`EncoderZoom.svelte`) never cross-fades two levels; the owner asked for seamless
  moves. The clicked element opens into the next level, the objects both levels share travel to their new place,
  and the rest is built around them (`encoder/morph.js`; `data-m`, `data-in` and `data-x` mark the parts). The OV
  matrix and its vectors come from `encoder/ov.js`, so they are the same objects in every level, and head 11’s
  pattern comes from `encoder/attention.js`. Keep it that way. Below 940 px of figure width it stacks into one
  column of at most 460 px.
- Figures of the WεFix page share one shape, set by Figs. 1 and 2: a single calm stage, a serif title with one sentence,
  labels on the marks rather than beside them, one italic line of takeaway, and objects that travel between views.
  Captions stay compact: what to do, where the numbers come from, what is illustrative.
- Fig. 4 (`MethodsExplorer.svelte`) merges classification and retrieval: every method is nine dots that split by setting and
  regroup for retrieval. The reading never changes: right is less shortcut, up is better at the task. `#retrieval` links
  open its last view. Fig. 5 (`PieceByPiece.svelte`) is the ablations. Phone layouts use container queries, so that the
  page is right before the figures load.
- `ResultsExplorer.svelte` is unused, kept from an earlier version of Fig. 4.

## Pages

- `/`: hero with FIG. 0, the contact pill (`ContactCta.svelte`) and live flights behind it, then
  Research and Projects lists.
- `/research/wefix/`: the flagship explorable (Figs. 1 to 5).
- `/projects/*`: sycophancy, delivery agents, multi-GPU SpMV, audio search, brain MRI.
- `/about/`: a road walked by scrolling (`AboutRoad.svelte`), deliberately unlike the lists:
  stops on the road, "Off the road" asides with tilted prints and colored-pencil notes, and a
  marker that shows the place and year being read. It stacks into one column below 900 px.
- Live flights behind the homepage hero (`HeroSky.svelte`): every real airliner within 60 km of Trento whose route is known
  (no cap on the count; the owner prefers a reasonable radius to a hard limit), sped up ×10 and each from its real position flying
  parallel to its route (the great circle between its airports), with one straight line through it to
  both; the owner prefers the plane aligned with its route to ground truth, and the colophon says so.
  Snapping planes onto the great circle was tried and dropped: it moved most of them out of the window. behind the text and Fig. 0, refreshed every 30 s; click one for its route. On a touch phone a compass button at the top right turns the map with the phone (iOS asks for permission, so it needs a tap).
  Not an easter egg (the owner asked for it to be
  visible), and only on the homepage. Data via `sky-relay/` (see README), a Cloudflare Worker on the
  owner's free plan at `trento-sky.trento-sky.workers.dev`; redeploy with `npm run deploy` in
  `sky-relay/` after changing it. The footer's "Trento, Italy" is plain text.

## Open items

- Confirm the degree name for the Pavia stop: the CV says "BSc in Computer Science (AI curriculum)",
  the thesis title page says "Bachelor in Artificial Intelligence".
- Confirm the LessWrong authors named on the About page.
- A coherent README template for the owner's other GitHub repositories (not started).
