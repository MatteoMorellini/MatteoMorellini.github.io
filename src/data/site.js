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
      { label: 'Explore the paper →', href: 'research/wefix/' },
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
    blurb: 'When Qwen2.5-VL-7B gave in to a wrong suggestion about an image, could a probe still read the correct answer?',
    metric: '95.6% final-layer probe accuracy',
    thumb: 'syco',
  },
  {
    slug: 'delivery-agents',
    title: 'Autonomous delivery agents',
    blurb: 'A language model interprets each mission. The agents plan the route.',
    metric: '66,473 → 396 nodes on the test map',
    thumb: 'tree',
  },
  {
    slug: 'sparse-matvec',
    title: 'Multi-GPU sparse matrix–vector multiplication',
    blurb: 'I tested CUDA kernels on one GPU, then split the matrices across four.',
    metric: '18× the baseline throughput on FullChip',
    thumb: 'spmv',
  },
  {
    slug: 'audio-search',
    title: 'Audio search engine',
    blurb: 'We tested a learned model and a hand-built recogniser on clips with noise and reverb.',
    metric: 'Adjusted accuracy · 98.0% vs 80.4%',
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
