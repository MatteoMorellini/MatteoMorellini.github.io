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
    body: 'My internship at the Humanitas AI Center led to my bachelor’s thesis on brain tumour segmentation. I tested CLIP-based methods for detecting brain metastases and co-authored a <i>Journal of Medical Systems</i> paper on anomaly detection in brain MRI. For my thesis, I adapted a 2D vision transformer to read five MRI slices at a time (Dice 0.35 → 0.60).',
    links: [{ label: 'The MRI project', href: 'projects/brain-mri/' }],
  },
  {
    type: 'aside', icon: 'mountain',
    title: 'Travel and hiking',
    body: 'I like travelling outside my comfort zone and hearing about the lives of people I meet. Whenever I can, I go hiking or cycling.',
    h: 720,
    photos: [
      { src: 'about/appennino.jpg', alt: 'Me, a small figure on a grassy ridge above a sea of clouds in the Appennino Reggiano', note: 'Appennino Reggiano, my local gem', at: 'top', x: 28, y: 0, w: 200, rot: -4, nx: 22, ring: [38.3, 72.4, 7, 5.2] },
      { src: 'about/durmitor.jpg', alt: 'Mountain bikers on a dirt trail through a meadow below limestone peaks in Durmitor, Montenegro', note: 'the Durmitor ring, Montenegro, by bike', at: 'top', x: 262, y: 64, w: 188, rot: 3, nx: 6 },
      { src: 'about/iceland.jpg', alt: 'Me on a rocky slope over a green valley with a waterfall on the Snæfellsnes peninsula, Iceland', note: 'Snæfellsnes, Iceland, wind included', at: 'bottom', x: 92, y: 330, w: 214, rot: -2, nx: 56 },
    ],
  },
  {
    type: 'stop', when: '2025', where: 'Trento',
    title: 'A master’s and a few detours',
    body: 'I started an MSc in Artificial Intelligence Systems at the University of Trento. My coursework took me beyond computer vision. I worked on song recognition, multi-GPU computing and autonomous delivery agents. I also like picking up books on unfamiliar subjects. That’s how Judea Pearl’s <i>Causality</i> and Sutton and Barto’s <i>Reinforcement Learning</i> ended up on my desk.',
    links: [{ label: 'The projects', href: '#projects' }],
  },
  {
    type: 'aside', icon: 'books',
    title: 'Reading',
    body: 'I mostly read Russian and American novels. Two favourites are <i>Stoner</i> by John Williams and <i>Demon Copperhead</i> by Barbara Kingsolver.',
  },
  {
    type: 'stop', when: '2026', where: 'FBK, Trento',
    title: 'Why interpretability',
    body: 'At Fondazione Bruno Kessler I met researchers in the <a href="https://dvl.fbk.eu">Deep Visual Learning group</a> who were working on interpretability, just as I was reading LessWrong: Chris Olah and Neel Nanda on circuits, Paul Christiano and Eliezer Yudkowsky on why alignment matters. Asking <i>what</i> a model gets wrong became asking <i>where</i>, and the answer became WεFix, the first paper I led.',
    links: [{ label: 'Explore the paper', href: 'research/wefix/' }],
  },
  {
    type: 'aside', icon: 'board',
    title: 'Board games',
    body: 'I play board games with friends in the evenings, sometimes on a picnic blanket in the afternoon.',
    h: 380,
    photos: [
      { src: 'about/catan.jpg', alt: 'Friends setting up Catan on a picnic blanket', note: 'Catan, everywhere we go', at: 'bottom', x: 16, y: 8, w: 340, rot: 2, nx: 40 },
    ],
  },
  {
    type: 'stop', kind: 'now', pin: 'now', when: 'Since Dec. 2026', where: 'AI Safety for Italy',
    title: 'Now: safety for embodied agents',
    body: 'As a research fellow, I’m co‑developing an open benchmark that tests how demographic traits, urgency and adversarial attacks change the safety of LLM‑controlled robots and vehicles (CARLA, OGBench), supervised by F. Pinto (Google DeepMind), M. Mancini (University of Trento) and F. Pizzati (MBZUAI).',
  },
  {
    type: 'stop', kind: 'next', pin: 'next', when: 'Autumn 2027', where: 'Open to relocating',
    title: 'Where the road goes next',
    body: 'I expect to finish my MSc in October 2027. I’m looking for a PhD position or a research engineer role in computer vision or explainable AI. I want my work to influence how people build models and decide when to trust them.',
    cta: true,
  },
];
