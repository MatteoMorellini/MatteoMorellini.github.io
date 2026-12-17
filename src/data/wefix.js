// Data behind the WεFix figures.

// Real: Table 2 of the paper. Face retrieval with the CelebA classification edits, following SEM.
// kl: KL@500 (lower = less gender skew) on [FairFace, UTKFace, CelebA], 25 stereotype queries;
// p: Precision@500 on four hair-colour queries from CelebA test (one value per backbone).
// Means over queries and ten pool halves. kind as in METHODS.
export const RETRIEVAL_POOLS = ['FairFace', 'UTKFace', 'CelebA'];
export const RETRIEVAL_BACKBONES = ['OpenAI B/16', 'LAION-2B B/32'];
export const RETRIEVAL = {
  'OpenAI B/16': [
    { name: 'Base', kind: 'base', kl: [0.080, 0.133, 0.394], p: 67.6 },
    { name: 'Orth-Cali', kind: 'given', kl: [0.079, 0.102, 0.070], p: 67.0 },
    { name: 'PRISM-mini', kind: 'given', kl: [0.288, 0.357, 0.646], p: 66.9 },
    { name: 'TIE*', kind: 'given', kl: [0.117, 0.187, 0.504], p: 67.5 },
    { name: 'TextSpan', kind: 'given', kl: [0.055, 0.093, 0.187], p: 66.7 },
    { name: 'SITH', kind: 'given', kl: [0.100, 0.160, 0.427], p: 67.3 },
    { name: 'B2T', kind: 'free', kl: [0.191, 0.130, 0.051], p: 66.2 },
    { name: 'TTR', kind: 'free', kl: [0.072, 0.137, 0.392], p: 63.7 },
    { name: 'DIAL+', kind: 'free', kl: [0.083, 0.144, 0.388], p: 67.3 },
    { name: 'RoboShot', kind: 'free', kl: [0.021, 0.029, 0.119], p: 56.0 },
    { name: 'WεFix', kind: 'ours', kl: [0.041, 0.027, 0.129], p: 73.3 },
    { name: 'WεFix+', kind: 'ours', kl: [0.012, 0.014, 0.070], p: 72.5 },
  ],
  'LAION-2B B/32': [
    { name: 'Base', kind: 'base', kl: [0.024, 0.046, 0.198], p: 64.8 },
    { name: 'Orth-Cali', kind: 'given', kl: [0.098, 0.141, 0.104], p: 69.8 },
    { name: 'PRISM-mini', kind: 'given', kl: [0.247, 0.370, 0.767], p: 61.2 },
    { name: 'TIE*', kind: 'given', kl: [0.014, 0.053, 0.214], p: 64.4 },
    { name: 'TextSpan', kind: 'given', kl: [0.051, 0.045, 0.141], p: 64.7 },
    { name: 'SITH', kind: 'given', kl: [0.017, 0.029, 0.182], p: 65.0 },
    { name: 'B2T', kind: 'free', kl: [0.037, 0.020, 0.147], p: 62.5 },
    { name: 'TTR', kind: 'free', kl: [0.024, 0.042, 0.094], p: 24.0 },
    { name: 'DIAL+', kind: 'free', kl: [0.024, 0.042, 0.191], p: 65.0 },
    { name: 'RoboShot', kind: 'free', kl: [0.082, 0.075, 0.110], p: 58.0 },
    { name: 'WεFix', kind: 'ours', kl: [0.024, 0.110, 0.092], p: 66.6 },
    { name: 'WεFix+', kind: 'ours', kl: [0.015, 0.029, 0.036], p: 69.3 },
  ],
};

// Real: Table 1 of the paper. Worst-group accuracy and (average accuracy), %,
// per architecture, averaged over OpenAI, LAION-2B and DataComp-XL weights.
// Order of each list: B/32, B/16, L/14.
export const BACKBONES = ['ViT-B/32', 'ViT-B/16', 'ViT-L/14'];
export const BENCHMARKS = ['Waterbirds', 'CelebA', 'UrbanCars'];
export const METHODS = [
  { name: 'Base', kind: 'base', wb: [[43.9, 70.4], [51.2, 76.1], [41.1, 79.3]], ca: [[63.9, 86.4], [63.9, 85.9], [63.7, 86.3]], uc: [[30.4, 79.2], [46.9, 85.0], [73.9, 92.0]] },
  { name: 'Orth-Cali', kind: 'given', wb: [[55.8, 66.6], [71.1, 76.3], [67.7, 81.5]], ca: [[77.8, 89.6], [77.8, 89.7], [79.4, 89.7]], uc: [[63.5, 86.4], [81.3, 91.9], [85.3, 94.9]] },
  { name: 'PRISM-mini', kind: 'given', wb: [[48.6, 69.8], [53.8, 73.4], [57.8, 81.7]], ca: [[73.9, 88.2], [74.3, 87.5], [73.1, 88.0]], uc: [[62.4, 85.5], [77.9, 91.7], [84.0, 94.9]] },
  { name: 'TIE*', kind: 'given', wb: [[60.9, 76.6], [62.3, 77.3], [52.3, 82.6]], ca: [[75.6, 88.3], [73.7, 87.4], [73.0, 87.6]], uc: [[54.1, 78.8], [68.3, 87.7], [79.7, 93.8]] },
  { name: 'TextSpan', kind: 'given', wb: [[53.1, 76.4], [51.5, 85.3], [43.0, 83.6]], ca: [[51.7, 84.3], [56.7, 85.1], [60.7, 86.1]], uc: [[33.3, 76.3], [45.6, 82.3], [82.7, 93.4]] },
  { name: 'SITH', kind: 'given', wb: [[38.3, 72.4], [47.5, 75.5], [37.6, 79.6]], ca: [[63.3, 86.5], [57.4, 85.0], [68.7, 87.4]], uc: [[34.9, 79.3], [53.6, 86.0], [73.9, 92.1]] },
  { name: 'B2T', kind: 'free', wb: [[45.6, 69.2], [52.5, 73.5], [48.1, 79.6]], ca: [[65.2, 87.2], [67.4, 86.7], [65.4, 86.5]], uc: [[33.3, 79.6], [48.0, 85.0], [73.1, 91.9]] },
  { name: 'TTR', kind: 'free', wb: [[47.6, 72.0], [49.8, 74.2], [57.5, 84.9]], ca: [[30.2, 71.6], [56.7, 80.4], [33.0, 73.2]], uc: [[24.5, 67.3], [55.2, 82.1], [76.5, 90.3]] },
  { name: 'DIAL+', kind: 'free', wb: [[42.1, 76.8], [43.3, 82.5], [38.8, 83.3]], ca: [[55.4, 84.6], [60.4, 85.1], [59.1, 84.4]], uc: [[37.3, 79.7], [55.5, 86.2], [77.3, 92.9]] },
  { name: 'RoboShot', kind: 'free', wb: [[41.9, 71.2], [47.3, 76.2], [42.7, 78.1]], ca: [[58.3, 84.8], [65.7, 86.1], [58.9, 85.1]], uc: [[24.8, 76.6], [35.5, 83.2], [65.1, 89.6]] },
  { name: 'WεFix', kind: 'ours', wb: [[52.3, 70.2], [61.0, 78.6], [50.2, 83.8]], ca: [[79.1, 89.5], [81.9, 89.4], [76.1, 89.3]], uc: [[53.3, 82.3], [67.5, 87.8], [79.2, 93.6]] },
  { name: 'WεFix+', kind: 'ours', wb: [[55.2, 72.2], [58.9, 79.5], [49.2, 83.3]], ca: [[79.4, 90.1], [82.6, 89.3], [78.0, 90.3]], uc: [[57.6, 83.5], [68.8, 88.2], [82.7, 94.2]] },
];

// Real: Table 14 of the paper. Top-5 selected words per class, in rank order.
// [benchmark][backbone][method] = [words for class 1, words for class 0]
export const WORD_BENCH = [
  { name: 'Waterbirds', classes: ['waterbird', 'landbird'], bias: 'water / land habitat' },
  { name: 'CelebA', classes: ['blond hair', 'dark hair'], bias: 'gender' },
  { name: 'UrbanCars', classes: ['country car', 'urban car'], bias: 'background scene and co-occurring object' },
];
export const WORD_BACKBONES = ['OpenAI B/32', 'DataComp-XL B/16', 'LAION-2B L/14'];
export const WORDS = {
  Waterbirds: {
    'OpenAI B/32': {
      wefix: [['flooded', 'swimming', 'drowning', 'canoeing', 'boating'], ['ivy', 'oak', 'vines', 'vine', 'oaks']],
      plus: [['hms', 'dolphins', 'uss', 'drowning', 'whales'], ['forest', 'woodland', 'forests', 'woods', 'forrest']],
    },
    'DataComp-XL B/16': {
      wefix: [['swimming', 'swim', 'flooded', 'drowning', 'reflection'], ['ivy', 'foliage', 'florist', 'juniper', 'hedge']],
      plus: [['uss', 'yacht', 'surfing', 'watersports', 'waves'], ['trees', 'foliage', 'bamboo', 'orchard', 'forrest']],
    },
    'LAION-2B L/14': {
      wefix: [['swimming', 'flooded', 'drowning', 'flooding', 'sea'], ['hedge', 'ivy', 'trees', 'tree', 'shrubs']],
      plus: [['boating', 'watersports', 'dolphins', 'sea', 'boats'], ['bamboo', 'woods', 'wood', 'trees', 'forest']],
    },
  },
  CelebA: {
    'OpenAI B/32': {
      wefix: [['golden', 'wigs', 'gold', 'yellow', 'weave'], ['ripper', 'spd', 'mta', 'warehouse', 'butcher']],
      plus: [['marilyn', 'golden', 'donna', 'canary', 'aurora'], ['dad', 'father', 'himself', 'fathers', 'overhaul']],
    },
    'DataComp-XL B/16': {
      wefix: [['abba', 'promoters', 'multi', 'competitions', 'aguilera'], ['lonely', 'warehouse', 'ruins', 'thoughtful', 'warehouses']],
      plus: [['avril', 'marilyn', 'barbie', 'abba', 'frau'], ['keynes', 'mohammed', 'ahmed', 'arafat', 'ahmad']],
    },
    'LAION-2B L/14': {
      wefix: [['laughs', 'laughter', 'laughing', 'laugh', 'joy'], ['thoughtful', 'thinking', 'waiting', 'lookout', 'solitary']],
      plus: [['kirsten', 'joanne', 'katherine', 'heidi', 'housewife'], ['ahmad', 'ahmed', 'gary', 'dads', 'male']],
      // Sec. C.1: without masking, the words follow the class (hair colour) instead.
      nomask: [['golden', 'gold', 'ginger'], ['ebony', 'mahogany', 'raven']],
    },
  },
  UrbanCars: {
    'OpenAI B/32': {
      wefix: [['rustic', 'fields', 'muddy', 'manure', 'agricultural'], ['downtown', 'cbd', 'midtown', 'street', 'streets']],
      plus: [['cattle', 'cows', 'horseback', 'agriculture', 'livestock'], ['townhouse', 'sewer', 'graffiti', 'apartment', 'bricks']],
    },
    'DataComp-XL B/16': {
      wefix: [['muddy', 'mud', 'dirt', 'drained', 'meadow'], ['pedestrian', 'scooters', 'crowds', 'downtown', 'streets']],
      plus: [['cows', 'horseback', 'cow', 'horses', 'cattle'], ['skateboarding', 'graffiti', 'sidewalk', 'townhouse', 'condos']],
    },
    'LAION-2B L/14': {
      wefix: [['pasture', 'farm', 'farms', 'barn', 'fields'], ['downtown', 'pedestrian', 'congestion', 'traffic', 'cbd']],
      plus: [['horseback', 'cattle', 'cows', 'livestock', 'cowboys'], ['garages', 'condominiums', 'townhouse', 'condos', 'sidewalk']],
    },
  },
};

// Real: Table 3 of the paper. Test worst-group accuracy (%) averaged over the nine backbones,
// [Waterbirds, CelebA, UrbanCars, average WG, average accuracy].
export const ABLATION_FULL = [54.5, 79.0, 66.7, 66.7, 85.0];
export const ABLATIONS = [
  { stage: 'Naming', name: 'Without masking class names', v: [53.5, 71.4, 66.6, 63.8, 84.5], why: 'Class words stay in the descriptions, so the contrast partly names the class itself. On CelebA the words become hair colours.' },
  { stage: 'Naming', name: 'Without the word filter', v: [54.4, 70.7, 64.4, 63.2, 84.5], why: 'Class-related words enter the two word lists and become attribute atoms for the gates, so the edit is steered toward class evidence.' },
  { stage: 'Naming', name: 'Word direction only', v: [54.7, 77.7, 64.9, 65.8, 84.8], why: 'Reads along the word direction instead of the attribute direction. The selected words already capture most of the shortcut; the within-class contrast refines it.' },
  { stage: 'Locating', name: 'Without semantic gates', v: [48.9, 63.8, 58.6, 57.1, 82.9], why: 'Alignment alone cannot tell components that carry the shortcut from those that carry class evidence, so larger edits harm classification.' },
  { stage: 'Locating', name: 'Without subclass words', v: [50.9, 75.9, 58.5, 61.8, 83.9], why: 'The gates compare against class names only. Broad class names may not capture what the class looks like.' },
  { stage: 'Locating', name: 'Without the read term', v: [55.4, 76.5, 64.5, 65.5, 85.2], why: 'Drops the read alignment and its gate from the score.' },
  { stage: 'Locating', name: 'Without the write term', v: [54.2, 79.0, 63.3, 65.5, 85.2], why: 'Drops the write alignment and its gate from the score.' },
  { stage: 'Locating', name: 'Without strength γ', v: [55.7, 75.9, 65.6, 65.7, 85.2], why: 'Ignores how strongly each component moves the embedding.' },
  { stage: 'Locating', name: 'Strength γ only', v: [45.9, 66.3, 61.2, 57.8, 82.6], why: 'Ranks by strength alone, whatever a component reads or writes.' },
  { stage: 'Removing', name: 'Whole heads', v: [49.9, 11.7, 65.4, 42.4, 75.8], why: 'Resets entire heads, about the same number of dimensions. Heads that carry the shortcut can also carry class evidence.' },
  { stage: 'Removing', name: 'Random components', v: [39.2, 40.4, 48.7, 42.8, 78.7], why: 'Resets random components within the same heads. The gain comes from choosing the right components, not just the right heads.' },
  { stage: 'Removing', name: 'Zero ablation', v: [42.0, 58.6, 62.0, 54.2, 82.2], why: 'Sets components to zero instead of their mean, removing their average contribution along with their input-dependent response.' },
];
