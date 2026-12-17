// The /about page: a road through the last few years, walked top to bottom.
// Facts come from the CV and from Matteo's own notes. `stop` items sit on the road; `aside` items are
// roadside signs (life outside research), optionally with photos annotated by sketched notes.
// Bodies are HTML. Photo notes: `at` = 'top' | 'bottom'; `ring` = [x%, y%, rx%, ry%] circles a detail.

export const ROAD = [
  {
    type: 'stop', when: '2022', where: 'Pavia',
    title: 'Starting out',
    body: 'A bachelor’s in Computer Science at the University of Pavia, on the AI curriculum. I graduated with 110/110 in 2025.',
  },
  {
    type: 'stop', when: '2024', where: 'Milan',
    title: 'A first look at vision‑language models',
    body: 'An internship at the Humanitas AI Center, inside a research hospital, that became my bachelor’s thesis: <i>From 2D to 3D: Adapting Foundation Models for Brain Tumour Segmentation</i>. I tested CLIP‑based anomaly detectors on brain metastases, work that fed into a co‑authored <i>Journal of Medical Systems</i> paper, and stretched a 2D vision transformer to 3D MRI (Dice 0.35 → 0.60). Vision‑language models have been my subject ever since.',
    links: [{ label: 'The MRI project', href: 'projects/brain-mri/' }],
  },
  {
    type: 'aside', icon: 'mountain',
    title: 'Travel and hiking',
    body: 'I travel to uncomfortable places, to meet people and hear about their lives, and I hike or ride whenever I can.',
    h: 720,
    photos: [
      { src: 'about/appennino.jpg', alt: 'Me, a small figure on a grassy ridge above a sea of clouds in the Appennino Reggiano', note: 'Appennino Reggiano, my local gem', at: 'top', x: 28, y: 0, w: 200, rot: -4, nx: 22, ring: [38.3, 72.4, 7, 5.2] },
      { src: 'about/durmitor.jpg', alt: 'Mountain bikers on a dirt trail through a meadow below limestone peaks in Durmitor, Montenegro', note: 'the Durmitor ring, Montenegro, by bike', at: 'top', x: 262, y: 64, w: 188, rot: 3, nx: 6 },
      { src: 'about/iceland.jpg', alt: 'Me on a rocky slope over a green valley with a waterfall on the Snæfellsnes peninsula, Iceland', note: 'Snæfellsnes, Iceland, wind included', at: 'bottom', x: 92, y: 330, w: 214, rot: -2, nx: 56 },
    ],
  },
  {
    type: 'stop', when: '2025', where: 'Trento',
    title: 'A master’s, and a habit of detours',
    body: 'An MSc in Artificial Intelligence Systems at the University of Trento, where coursework took me well beyond vision: a song‑recognition engine, a multi‑GPU sparse kernel in CUDA and MPI, a team of autonomous delivery agents. Outside class, I like walking into topics I know nothing about. That is how Judea Pearl’s <i>Causality</i> and Sutton and Barto’s <i>Reinforcement Learning</i>, among others, ended up on my desk.',
    links: [{ label: 'The projects', href: '#projects' }],
  },
  {
    type: 'aside', icon: 'books',
    title: 'Reading',
    body: 'Mostly Russian and American novels. Two recent favourites: <i>Stoner</i> by John Williams and <i>Demon Copperhead</i> by Barbara Kingsolver.',
  },
  {
    type: 'stop', when: '2026', where: 'FBK, Trento',
    title: 'Why interpretability',
    body: 'At Fondazione Bruno Kessler I met researchers in the <a href="https://dvl.fbk.eu">Deep Visual Learning group</a> who were working on interpretability, just as I was reading LessWrong: Chris Olah and Neel Nanda on circuits, Paul Christiano and Eliezer Yudkowsky on why alignment matters. My habit of picking up new topics did the rest. Asking <i>what</i> a model gets wrong became asking <i>where</i>, and the answer became WεFix, my first paper as first author.',
    links: [{ label: 'Read the explorable', href: 'research/wefix/' }],
  },
  {
    type: 'aside', icon: 'board',
    title: 'Board games',
    body: 'Evenings, or the odd afternoon on a picnic blanket, around a board game with friends.',
    h: 380,
    photos: [
      { src: 'about/catan.jpg', alt: 'Friends setting up Catan on a picnic blanket', note: 'Catan, everywhere we go', at: 'bottom', x: 16, y: 8, w: 340, rot: 2, nx: 40 },
    ],
  },
  {
    type: 'stop', kind: 'now', pin: 'now', when: 'Dec 2026', where: 'AI Safety for Italy',
    title: 'Now: safety for embodied agents',
    body: 'As a research fellow, I am co‑developing an open benchmark that tests how demographic traits, urgency and adversarial attacks change the safety of LLM‑controlled robots and vehicles (CARLA, OGBench), supervised by F. Pinto (Google DeepMind), M. Mancini (University of Trento) and F. Pizzati (MBZUAI).',
  },
  {
    type: 'stop', kind: 'next', pin: 'next', when: 'Autumn 2027', where: 'Open to relocating',
    title: 'Where the road goes next',
    body: 'I finish my MSc in October 2027 and I am looking for a PhD or a research engineer role in computer vision or explainable AI. I am still new to interpretability and safety, and I would rather not pretend to have a niche yet: what draws me is impact, work that changes how models are built and trusted.',
    cta: true,
  },
];
