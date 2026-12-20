// Address of the sky relay (sky-relay/, a Cloudflare Worker) behind the live flights on the homepage.
// If empty, no flights are drawn. Override locally with PUBLIC_SKY_URL.
export const SKY_URL = 'https://trento-sky.trento-sky.workers.dev';

// Public contact address (university), used by the "Get in touch" buttons.
export const EMAIL = 'matteo.morellini@studenti.unitn.it';

// Lists shown on the homepage. Long-form pages live in src/content/.
export const research = [
  {
    kind: 'featured',
    kicker: 'Featured · arXiv preprint',
    title: 'What, Where, Why: Explainable Weight‑Space Debiasing of Vision‑Language Models',
    authors: [['M. Morellini', true], ['F. Gentile'], ['D. Talon'], ['E. Ricci'], ['L. Vaquero']],
    summary: 'We name the shortcuts CLIP relies on, trace them to read–write components inside its attention heads, and remove them with one closed-form weight edit, without being given the bias.',
    links: [
      { label: 'Read the explorable →', href: 'research/wefix/' },
      { label: 'arXiv ↗', href: 'https://arxiv.org/abs/2612.18990' },
      { label: 'Project page ↗', href: 'https://matteomorellini.github.io/WeFix/' },
      { label: 'Code ↗', href: 'https://github.com/MatteoMorellini/WeFix' },
    ],
  },
  {
    kind: 'paper',
    title: 'Generalist Models in Specialized Domains: Evaluating Contrastive Language‑image Pre‑training for Zero‑shot Anomaly Detection in Brain MRI',
    authors: [['A. Marzullo'], ['N. Cappa'], ['M. Morellini', true], ['M. B. M. Ranzini']],
    venue: 'Journal of Medical Systems, 2025',
    links: [{ label: 'Paper ↗', href: 'https://doi.org/10.1007/s10916-025-02272-2' }],
  },
  {
    kind: 'progress',
    kicker: 'In progress',
    title: 'Safety benchmark for LLM-controlled robots and vehicles',
    summary: 'How demographic traits, urgency and adversarial attacks change the safety of embodied LLM agents (CARLA, OGBench). AI Safety for Italy fellowship.',
  },
];

export const projects = [
  {
    slug: 'sycophancy',
    title: 'When should a model change its mind?',
    blurb: 'Why language and vision-language models give in to a wrong user, measured together with the corrections they accept.',
    metric: 'Answer still readable in 95.6% of caves',
    thumb: 'syco',
  },
  {
    slug: 'delivery-agents',
    title: 'Autonomous delivery agents',
    blurb: 'Planning agents that turn free-text missions into actions, with the LLM outside the control loop.',
    metric: '168× fewer search nodes',
    thumb: 'tree',
  },
  {
    slug: 'sparse-matvec',
    title: 'Multi-GPU sparse matrix–vector multiply',
    blurb: 'CUDA kernels for one GPU, then graph-partitioned across four.',
    metric: '18× on the FullChip matrix',
    thumb: 'spmv',
  },
  {
    slug: 'audio-search',
    title: 'Audio search engine',
    blurb: 'Song recognition with a hand-built fingerprint and a learned one, compared under noise and reverb.',
    metric: 'Learned 98% vs hand-built 80%',
    thumb: 'audio',
  },
  {
    slug: 'brain-mri',
    title: '3D brain‑tumour segmentation',
    blurb: 'A 2D-pretrained vision transformer inflated to read volumetric MRI.',
    metric: 'Dice 0.35 → 0.60',
    thumb: 'mri',
  },
];
