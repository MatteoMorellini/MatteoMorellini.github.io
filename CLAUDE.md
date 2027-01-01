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
- Section titles are statements, never questions. A results title states its finding ("Worst-group accuracy rises on every benchmark"), so it
  has to be true of the whole section; the stages of a method are named (Naming, Locating, Removing, as in the paper and Fig. 5).
- One term per idea. Methods that know the bias are "given the bias" (not "told", not "bias prior").
  The nine CLIP models are "backbones". GraFPrint is introduced once, then "GraFP".
- Dates: "Oct. 2024 – Sep. 2025", "Since Dec. 2026". Avoid month-precise "now" labels that go stale.
- Arrows only where they say something the words don't: ↗ on a link that leaves the site, ↓ on the CV download, ← on the link
  back to the list, and on arrow-only buttons. None on internal links, "Back to top" or buttons that name their action.
  On links they are drawn by the classes `.out`, `.down` and `.back` (`global.css`), never typed: Newsreader has ↓ but not ↗ or ←, so typed ones
  came from two fonts.
- Every named method or tool on a write-up gets a `Cite` and a `references` entry, verified against
  a bibliographic index; never cite from memory.
- Headline (homepage): "I trace a model’s mistakes to the mechanisms behind them." It covers all the work, not one paper: the earlier
  "Models take shortcuts…" made WεFix look like everything the owner does. "I find where they live" was rejected as creepy. Beside
  Fig. 0 it breaks so that it widens downwards (`br.step`): the natural break narrowed and pushed "mistakes" against the figure. The intro is
  four lines: the field, then the first paper led. The text by the portrait is professional and specific (degree, lab, fellowship and its
  benchmark): hobbies and a personal motto were rejected there. The fellowship runs to March 2027: update that text then.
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
- The palette is the Catinaccio at sunset (*enrosadira*), sampled from photos of it: the pink of the lit rock (`--rose`),
  slate blue from its shadows, a pale sky blue and a cool stone white. It replaced cream, terracotta and warm greys, which
  read as Claude's own look. Keep the pink dusty: a more saturated rose was rejected for not being the pink of the
  Dolomites. `--rose` is for marks and large type (3:1); small text needs `--rose-ink`. The paper's gradient maps keep
  their own orange. Some colours are written in code, not as tokens (canvas and SVG fills, the two grey ramps).
- Tokens live in `src/styles/global.css`. **Colour carries meaning everywhere: rose = the
  shortcut, bias or problem; blue = the model as intended, or our method**; cool greys for context.
  Never use rose or blue decoratively (kickers, thumbnail highlights), and never as the two ends of a
  neutral scale: signed values use ink and warm sand, as in `InflationToy.svelte`.
  No new hues: on the delivery-agents page, Fig. 2 uses rose for the language model (the only
  part that can get a mission wrong) and blue for the agent's own code. Violet and teal were tried and
  rejected as foreign to the site; avoid coloured text inside a `<mark>`.
- Type: **Newsreader for everything that is read**, titles included: its optical size turns it into a display cut when
  large (weight 400, tracking about -0.02em). **Geist Mono only for data drawn in a figure**: axes, values, names of marks,
  code. A sentence, note, legend, control or line of dialogue is in Newsreader, even inside a figure. No uppercase labels
  anywhere, no "01 — Research" or "01 / 05" numbering, no drop caps. This replaced Instrument Serif with uppercase mono
  labels, which read as the usual AI-made look; Schibsted and Hanken Grotesk headlines were compared and looked like a tech
  landing page. No italic word in a headline: "mistakes" is upright, and rose because Fig. 0 uses the same rose for the shortcut
  (in italics it read as the usual AI-made look).
  Caveat appears only in the About page's colored-pencil photo notes. Newsreader lacks U+2011, so use `keepHyphens()`
  (`src/lib/text.ts`) for titles with hyphens; numbers in labels and controls are lining, in prose oldstyle.
- Scannable prose, with little **bold**: labels that structure a list or a run of parallel paragraphs, a term where it is
  defined, and at most the main result of a section. A number gets none when the paragraph has a `<mark>` that says it or a
  chart beside it draws it (WεFix went from 48 bold phrases to 19: when everything is bold, nothing is). One `<mark>` (a
  highlighter stroke) for the sentence per section worth keeping. The highlighter is the palette's pale sky (`--mark`);
  inside a figure it is a neutral grey (`--mark-fig`), since blue there means our method. Pale yellow was dropped as foreign
  to the palette, and apricot looked like terracotta.
- No ornaments between sections (three coloured dots were dropped: they used rose and blue as decoration). A heading and the
  space above it mark the break.

## Figures

- Each write-up page needs real interactive figures: direct manipulation, linked views, animated
  transitions, a visible cause and effect. "Toggle, then read a number" is not enough.
- Check every figure at 1280 px and at 375 px wide: no horizontal scroll, no overlapping labels, no
  console errors. Respect reduced motion. Make controls keyboard-accessible.
- The homepage hero is `HeroShortcut.svelte` (Fig. 0). The first two images, gradient maps and
  outcomes come from the paper's Fig. 3; the four other photos are Fig. 6 Waterbirds images whose
  outcome is a labelled sketch. It speaks the language of the write-up's Figs. 1 and 2: their words, read by components in
  an encoder. It is an abstraction with a balance the owner asked for: 24 layers and five words felt
  cramped, five bare layers and three words too empty. So eight layers with faint dots for the other components, a faint blue band "searched by WεFix" over the last four (the edit sweeps it and resets each component as it passes), four words,
  space around each part, no label for the layers, no percentages. Keep the hero short: details belong in the explorable.
  On the two paper images the photo shows plain, and a lens reveals the paper's gradient map under the mouse
  (`minority-*-photo/base/fix.jpg`, the same 300 px crop). Once a visit, if the reader is still for 3 s with the
  figure in view, it plays its own story: the lens tours the water, the button presses itself, the edit sweeps, the
  bird is called right, and after a pause it returns to rest. It answers "the page looks dead" and shows the blue half
  without a click. A hover over the figure, a click or a key stops it for good, keeping what it has done; leaving the
  view mid-demo resets it unseen; never with reduced motion. One demo only: a looping one would compete with reading. A tap, click or Enter shows the whole map (on a phone the photo is 98 px, too small for a lens under a
  finger), and so does the edit, which crossfades to the edited model's map. The lens never changes the
  figure's text: an extra line made the card jump. Nor does a hover or a single reset: the subtitle changes only
  with the outcome of the whole edit. The Fig. 6 photos have no real map, so no lens. The lens
  glides after the mouse, its ring replaces the cursor, and the rest of the photo mutes slightly while it is open.
- The lede is plain text. Two of its terms used to point at their evidence in Fig. 0 (dotted underline, a hairline to the
  figure, highlights there): they read as glossary links and made the intro busier, and Fig. 0's own demo tells the same story.
- Svelte 5 runes. Don't name a variable `state` (it clashes with `$state`). Segmented controls
  (`.seg`) mark the selected option with `aria-pressed`. In SVG, write subscripts as `tspan`s.
- Data: `src/data/wefix.js` (Tables 1, 2, 3, 14 of the paper, transcribed and checked), `src/data/wefix_components.js`
  (the score of each component and which ones the edit changes, for Waterbirds with LAION-2B ViT-L/14, exported from the paper's run),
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
  pattern comes from `encoder/attention.js`. Keep it that way. The patch-token lanes fade out just past the last
  layer (only CLS is read out); ending them abruptly looked unfinished. In layer 21 the stream is a soft wash with five lanes (CLS on top), no
  outline (it read as ruled paper); each branch reads from a marked point and each ⊕ sits on the stream where its
  arrow lands. In head 11 the softmax is two short steps (s_j = q · k_j / √64, then a = softmax(s)), and a has one
  path: from the QK box onto the photo, then along the rose arrows, labelled Σ_j a_j LN(x_j), into z̄. Below 940 px of figure width it stacks into one
  column of at most 460 px.
- The last level of Fig. 2 (`encoder/EzComponent.svelte`) is a diagram like the other four, read left to right: the photo, the
  component as a band whose thickness is how much it reads, and Fig. 0's landbird–waterbird scale. It replaced a column of text
  beside a line chart, which was convoluted and left the zoom's story. Each text sits with what it describes: what happens to
  the photo under that photo, what the scale shows beside the control at the bottom, both ablations defined in the subtitle
  (on a phone, in the line under the control). Clicking a photo plays one chain (it flies to the input, the band fills, it
  slides out to its place). The rose line, "moved by the water", is the gap between the same kind of bird on land and on water.
  Zero ablation is an alternative to choose ("WεFix doesn’t do this"), never a mark on the scale: a tick "without the component"
  made this discarded technique look like a step of the method.
- The WεFix page opens with a teaser (`WefixTeaser.svelte`), for readers who have never heard of CLIP. It has the first screen to
  itself, under one plain sentence (`hook` in the frontmatter: "Finding a model’s shortcuts, and editing them out."; it says what
  the paper does, where "An AI model can be right for the wrong reason." and "Don’t judge a bird by its background." were slogans), and the paper's title starts the report below it (`#report`).
  With the title first, either the teaser was cut by the screen or the title block had to be squeezed, and the squeeze showed. On a
  laptop nothing is cut at the bottom of that screen, neither the teaser nor the title. The price: the title no longer travels
  from the homepage to this page (`Base.astro` lets nothing travel to a title that is off the screen).
  The picture takes the width of the card: the answers are the largest words in it, in a column as wide as Fix's two bars, and the gaps
  absorb what a short screen takes from the photo. On Land and Water the answers stand level with the middle of the model; from What
  on they rise to make room for their words. With small answers set high, the lower right of the card looked empty.
  Nothing stands under the picture inside the card. One grey note there ("One real example…") stayed for five steps and distracted
  from the story. Only Fix and Faces have a note, under the line of steps, since there the picture simplifies or converts a result.
  The spare space of that screen goes under the headline and under the steps, not above them, and the CLIP block gets lighter towards
  its foot: with the gap at the top and a block that darkened downwards, the whole picture seemed to sink.
  Scrolling stays the reader's own: a soft glide that carried them on to the paper's title was tried and removed.
  It isn't a numbered figure. One sparrow and one word ("lake") go through the paper's title: Land, Water, What, Where, Why, Fix,
  then Faces. Clicks only (the one autoplay is Fig. 0's), and no "Skip to the report": the report is right below. It replaced the
  numbered What/Where/Why/Fix list of the introduction: don't bring the list back. The step names are stops on one line under the
  card, as wide as its content, dark as far as the reader has come; any of them can be clicked. The next stop is the button: it
  opens into an outlined pill that says what will happen there ("Put it on water") and ends in an arrow in a dark disc (without it
  the pill read as a label, not a button; at the end the arrow points down, to the report). Once the step has played a dot runs to it
  a few times and the arrow moves on. A click on the picture moves on too, and lights the pill. This replaced tabs above the card and a black button in
  its corner, which said nothing of a path. On a phone the names stand over a line with a dot each, dark as far as the reader has
  come, and the pill hangs from the next dot by a short line (names without a line, under a centred pill, didn't read as steps). Inside the card, one title, at most one line under it, then the picture as wide as the card. On Land and Water the line
  is only CLIP's question ("a landbird or a waterbird?"), above the picture on a phone too; don't explain in words what it shows.
  Every step plays cause first, effect after (`BEATS`): on Water the photo, its tiles, the layers they go through, then the answer
  and the title that says it; in What the colour goes before the words come; in Why the part opens, then it reads, then it pushes;
  in Fix the model closes with its last layers edited, the photo goes through again, then the answer moves; in Faces the
  search is typed before its photos come. All at once, the ending gave itself away. What waits for a click, so the reader has time to look. The photo changes tile by tile, as CLIP
  reads it, and the bird never moves (a straight wipe looked like a slide). The stream of tiles keeps one speed on every step
  (speeding it up to suit the timing looked like a fault) and thins out after 7 s, for reading.
  The arrow keys work from anywhere in the teaser. A ring in Where
  marks the dot that opens next, and with a mouse any dot of Where says its layer, head and rank in the model's corner label: a
  detail for colleagues, not mentioned (a white box beside the dot was rejected).
  What: the photo loses its colour except the tiles that count most in the answer, those above half of the strongest one (`swayBefore`, read tile by tile from the paper's
  gradient map, whose grid is CLIP's 16 × 16), and each answer gets the words CLIP ties to it, as Fig. 5's pills. Before the edit
  no such tile is inside the bird. This replaced the orange map with four words
  floating in the gap, which belonged to nothing.
  Fix is Water run again: same photo, the model closed with its last four layers lit, another answer. Now the bird is in colour on a
  grey background (`teaser-background-mask.png`) and its tiles are the ones that fly: the mirror image of What, and what the paper
  says ("moves the evidence from the background to the bird"). It is a simplification, and the note says so: on the paper's maps the
  bird's share goes from 0.4% to 21% and holds the strongest point, but most of the total stays in the sky. So no percentages there,
  and keep the note. Tried and dropped, as too precise or hiding the bird: the few strongest tiles, outlines of the old ones, a ring
  on the head, only the water in grey.
  The answer before the edit stays behind the new one, as a pale ribbon and "was 45%", and the result over all tests (53% to 67%) is
  two bars under the answers, not a sentence. Say "the parts that carry the shortcut", never "these parts": after "one part in
  twenty" it sounded as if only those were edited.
  Fix doesn't show or count the edited parts, at the owner's request: how many they are is a weakness of the method. The report
  says "hundreds to thousands of components"; keep that sentence, and never suggest in the teaser that they are few.
  Faces opens on a search, "a photo of a criminal": it says why this matters before any number, since nothing in it says man or woman.
  It reads like the other steps, left to right: the search and the six tests it was run in, then the photos it finds. The search is
  typed, a hundred photos come out of it, a copy slides down, then the edit changes some. That query and the three named under it are
  among the 25 in SEM's public code, whose protocol the paper follows. The counts are averages over all 25, so never write that
  "criminal" itself gives 91, and keep "like this one" in the line; per-query counts would need the paper's own run.
  The skew score (KL@500, natural logarithm, as in SEM's code), which no newcomer can read, is turned into people: of 100 photos found,
  how many show one gender and how many the other, in a collection half women, half men (0.394 is 91 and 9). Two blocks of small
  portraits under two large names, Before in rose and After WεFix+ in blue, with each count over its own end of the block; a list holds
  all six tests and changes the one shown. It opens on CelebA with OpenAI's B/16, the example the paper gives. It is a conversion, not a
  count, and the note says so; the scores themselves are in the report. The paper doesn't say which gender is found more, so never write
  "men" or "women" for the counts, and never colour the two rose and blue, which would read as women and men: they are a dark and a pale
  slate. It replaced six rows of dots with a line at the even split, which looked like a border between two halves.
  CLIP is an object, a stack of 24 sheets on the page's one dark surface (the slate of the mountain in shadow), and "Look inside
  CLIP" turns the last four to face the reader as the dots: shown from the start and labelled "its last four layers", the dots
  weren't clear, and a grey tile with the word CLIP read as a wireframe. No thin arrows between the parts: tiles of the photo
  itself fly into the model (in What and Where, only those that count most; in Fix, the bird's), and two ribbons as thick as the probabilities come out.
  Everything in it is real (sources in its first comment), except how the tiles fly and the shape of the layers, which the
  report’s first side note ("The sparrow above") calls illustrative, and it says the land photo is ours; keep that note: the land photo was made for the page as Waterbirds makes its own, the dots are the 4,096
  scores of the paper's saved run. Claims to keep: the edit changes 2,458 parts of 4,096 in this case, so never "a few parts"; the
  "lake" part ranks 892nd, so it is an example, not the main one; the wrong answer is 55% to 45%, so never "CLIP is sure"; the
  gender result is WεFix+'s. Delays inside a step are timers that the next click cancels, not CSS delays.
- Figures of the WεFix page share one shape, set by Figs. 1 and 2: a single calm stage, a serif title with one sentence,
  labels on the marks rather than beside them, one italic line of takeaway, and objects that travel between views.
  Captions share one pattern, in at most four short sentences: what to do, how to read what the figure doesn't label, and last
  what is illustrative. No section or table numbers, no measurement details: they read as detached, so they live in each
  component's first comment, or in the text if they matter to a reader.
- Fig. 1 (`WordExplorer.svelte`): the result (two classes, the ranked rose words, the photos) leads, so the chrome
  stays quiet: the three controls sit on one line without labels (the buttons name themselves). There is no step rail:
  the prose just above walks the same steps, so a chain of eight named steps (and later numbered dots) repeated it.
  The middle column only names the
  known shortcut: a note on how WεFix+ works and one on a CelebA result shared that slot and read as a comparison, and both are in the
  text. A "Turn off masking" button was dropped too: the paper has those words for one setting only, and Fig. 5's text gives them. CelebA comes last, as the exception: WεFix's words don't name gender there, and
  its photos can't be shown (the dataset's terms forbid republishing them; the figure says so). "pushes toward" is said once, on the arrows (again over each class
  on a phone, where the arrows are hidden). Each photo strip names its rows on the photo (the class on the left on
  top) and its end ("Lowest", "Highest") underneath; a strip needs `min-width: 0`, or its photo widens the column
  past the figure. On a phone the known shortcut comes first, above the words.
- Fig. 3 (`ScoreExplorer.svelte`) shows each value once, as a number only in the product. The circles draw alignment
  (the dark segment on the axis) and the gate (dot sizes). The floor (grey pill) appears only when the alignment
  hits it, with "floor" in 12.5 px on the side of the axis away from the arrow; drawn all the time it was an
  unexplained grey box. The dark segment is the alignment as it counts: within the floor it stays at the floor's length, thinner than the pill.
  The illustrative floor is .14, the most it can be: from .15, "Writes elsewhere" enters the top 5% and stops making
  its point (at .14 its write alignment sits on the floor, which the preset now shows). Each
  direction ends in an arrowhead that is itself the drag handle (a dot plus an arrowhead read as two marks). The right
  column is one product read downwards, like a receipt: strength with its slider, × the four factors the circles set,
  a rule, = score as the one large number in the figure (blue once removed), every number on one right edge; the
  weakest factor, when below .50, is highlighted with "weakest" beside it (unexplained, the highlight read as a warning;
  on the slider's row the note's space is always kept, so the track never jumps mid-drag); the rank comes last. Tried and dropped: five
  symbol-labelled bars with each value printed twice (daunting), separate Strength and Score blocks with the factors
  in a row beneath (no coherence: three layouts in one column), an italic takeaway line (the marked factor says it).
- Fig. 4 (`MethodsExplorer.svelte`) merges classification and retrieval: every method is nine dots that split by setting and
  regroup for retrieval. The reading never changes: right is less shortcut, up is better at the task. `#retrieval` links
  open its last view. The named views above the stage are the only way to change view (Back/Next buttons and dots
  repeated them); subtitles say only what the axes don't; it says "overall accuracy", as the text does, never
  "average accuracy". Fig. 5 (`PieceByPiece.svelte`) is the ablations. Each column has a small schematic drawing; they give the figure
  character (removing them was a loss), so they stay, as one vocabulary: words are pills, a component is a grey bar
  (rose when it carries the shortcut), reading is a rose arrow in, writing a blue arrow out; one stroke weight, one
  arrowhead, no math or text (α, γ and "gull, wren" glyphs were dropped). Hidden on a phone. The per-benchmark numbers
  below are in mono, so the chart stays the largest thing. Phone layouts use container queries, so that the
  page is right before the figures load.
- `ResultsExplorer.svelte` is unused, kept from an earlier version of Fig. 4.
- The reading-progress line at the top of a write-up is sized by a script (`Article.astro`): as a scroll-driven CSS animation it stood
  full at the top of the page in Safari.
- No strip of three big numbers at the top of a write-up: it repeated the text and read as the usual AI-made look. The main
  result is a sentence in the introduction, and the other numbers sit where they are explained. A comparison is drawn in the
  margin (`MarginBars.astro`) only where seeing it teaches something the next figure doesn't show. `Stats.astro`, the old
  strip, is now unused.
- Projects are an open list in Research's own layout (`ProjectCard.astro`): title, blurb and result, with the live thumbnail
  at the end of the line. Blurb and result take one line each at 1280 px: the question or the comparison, then its answer, in words a
  newcomer knows ("neural network", not "learned"). The rounded, outlined cards they replaced looked generic and left
  the fifth alone on its row. No box, lift or shadow; on hover the title turns blue. On a phone the thumbnail comes first.
- Each entry shows `LiveThumb.svelte`: a small live version of one of the project's own figures, from the same data
  (the planner's bounded search growing over the exhaustive tree; nlpkkt240's work and traffic per GPU, cyclic → 1D
  block → 1D graph; queries missed by the hand-built and learned fingerprints, one dot per 1%; the MRI slice segmented
  by models trained on 1 to 91 patients; every edit of the sycophancy Fig. 2 leaving Gemma today). Each rests on the
  result, and plays (rewind, then forward) while the entry is hovered or focused; on a touch screen once, when it comes
  into view; never with reduced motion. `Thumb.astro`, the earlier drawn sketches, is now unused.

## Pages

- The first screen's proportions (from 960 px wide): 600 px for the text, 40 between, 520 for Fig. 0, and the same shares on
  a smaller laptop or a tablet, so the figure is never a small card beside an empty half. "Get in touch" is level with Fig. 0's buttons and
  outlined, since the solid button is the figure's: two black pills side by side competed. Its circled arrow and shadow were
  dropped as ornaments. The first screen of a laptop (1470 × 830) ends on the word "Research", so the page shows it goes on.
  Fig. 0's photo grows with the card (128 to 176 px; 98 on a phone), and its caption stays at three lines there.
- `/`: hero with Fig. 0, the contact pill (`ContactCta.svelte`) and live flights behind it, then
  Research and Projects lists. The intro has three layers only: the headline, the text (the lede and the
  availability line, in the same voice) and the contact. The topic tags above the headline ("Interpretability ·
  Vision-language models · AI safety") and the italic availability line were removed: on a phone they made five
  differently formatted layers. The role in the availability line ("a PhD position or a research engineer role") carries the
  site's highlighter (`mark.keep`), drawn once left to right after the line appears: the phrase a committee
  scans for. It is the only highlight in the intro; rose and blue stay with the shortcut and the fix. On a phone the whole intro, Get in touch and the address included, fits
  the first screen down to an iPhone SE: type and gaps scale with `svh`, and in dev the console warns
  when a copy change breaks that.
- Homepage motion: the surprise belongs to Fig. 0's lens, so the rest stays still. The one other effect:
  moving between a homepage entry and its write-up, the title travels with the browser's own view
  transitions (off with reduced motion). The script in `Base.astro`'s head names only the title in use
  (`data-vt` on the homepage, `data-vt-self` on the write-up), never every card, and only if it is on screen.
  The new title starts where the old one was, scaled to its type size, and grows into place; the browser's own
  move slid the full-size title in from the bottom right. The dev server can't show these transitions (it
  injects the CSS after first paint): check them on `astro build` + `astro preview`, with the Browser pane shown. Tried and dropped, as
  generic or forcing: scroll snapping (it pulled readers back from the footer and caught them mid-list),
  a sticky "01 — Research" label, the hero fading as it scrolls out, and list items rising into view.
- The residual stream (homepage, from 900 px wide): a hairline down the left margin (34 px from the text, or halfway
  to the window's edge when the margin is narrow) from the headline to the footer's name. Each research entry and each project writes into it
  through a ⊕ with a faint branch from its title; a ⊕, and the stream above it, darken once the entry has been read.
  Cool greys only, never undone by scrolling back.
- A line across the homepage always opens a section (Research, Projects, who I am), and nothing else: entries are set apart by
  space. With hairlines between entries too, Research and Projects ran into each other.
- The homepage ends in two parts. First, who I am: portrait, name, story and links, with the name on the same edge as the
  Research and Projects entries. Then the mountain its colours come from, the Catinaccio at sunset (`Enrosadira.astro`), its sky
  fading up into the page. The photo is the last thing on the page, always: a caption below it was rejected. The word
  *enrosadira* and its Ladin origin (De Mauro dictionary) are one small white sentence on the darkened foot of the mountain,
  with ©, "Back to top" and the photo credit opposite. Above the photo, in the story's column, the definition merged with the
  story; as a second large title it made three sections in little space. No effects here: the owner finds the site already
  full enough. The margin line ends at `footer h2`.
  The photo is by Anna Marchenkova (Wikimedia Commons, CC BY-SA 4.0): keep the credit, its two links and "cropped".
- `/research/wefix/`: the flagship explorable (a teaser, then Figs. 1 to 5), and the paper's project page. The paper links to `/WeFix/`, which
  the WeFix repository serves (`docs/index.html`) as a redirect here: keep that page, and update it if this address changes.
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
