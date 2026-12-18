<script>
  // Real: Table 14 of the paper (top-5 words per class, in rank order), Sec. C.1 (CelebA without masking),
  // Table 15 (what the top-ranked component writes) and Figs. 6 and 8 (test images that project least and
  // most onto the word direction, cropped per backbone x method block; rows: classes[1] on top, classes[0] below).
  import { flip } from 'svelte/animate';
  import { fade, fly } from 'svelte/transition';
  import { WORD_BENCH, WORD_BACKBONES, WORDS } from '../../data/wefix.js';

  let bench = $state(0);
  let bb = $state(2);
  let method = $state('wefix');
  let nomask = $state(false);

  const B = $derived(WORD_BENCH[bench]);
  const canNomask = $derived(B.name === 'CelebA' && WORD_BACKBONES[bb] === 'LAION-2B L/14' && method === 'wefix');
  const lists = $derived(nomask && canNomask ? WORDS[B.name][WORD_BACKBONES[bb]].nomask : WORDS[B.name][WORD_BACKBONES[bb]][method]);
  $effect(() => { if (!canNomask) nomask = false; });
  function toggleMask() {
    if (nomask) { nomask = false; return; }
    bb = 2; method = 'wefix'; nomask = true;
  }
  const BASE = import.meta.env.BASE_URL;
  const BBKEY = ['openai-b32', 'datacomp-b16', 'laion-l14'];
  const STRIP = { Waterbirds: { fig: 6, pre: 'wb', poles: ['land', 'water'] }, UrbanCars: { fig: 8, pre: 'uc', poles: ['urban', 'country'] } };
  const strip = $derived(STRIP[B.name] && !(nomask && canNomask) ? STRIP[B.name] : null);
  const src = (side) => `${BASE}wefix/${strip.pre}-${BBKEY[bb]}-${method}-${strip.poles[side]}.jpg`;

  const NOTES = {
    Waterbirds: {
      wefix: 'Water activities against vegetation: the habitat, not the bird.',
      plus: 'Ranked against images instead, the words turn to marine scenes and woodland. Same shortcut, different words.',
    },
    CelebA: {
      wefix: 'The words describe expression and setting, not gender. Yet on this backbone the component WεFix ranks first writes women against men (Table 15).',
      wefixB32: 'The words do not name gender, and on this backbone the component ranked first does not write it either (Table 15). The word direction still sorts test images by gender (Sec. C.3).',
      plus: 'With images, the words name gender outright: female first names against dad, father, male.',
      nomask: 'Without masking, the class leaks back in: the words are hair colours, and the edit would aim at the class itself.',
    },
    UrbanCars: {
      wefix: 'Rural against urban scenes, the background shortcut.',
      plus: 'With images, the second shortcut appears: the animals that co-occur with country cars, against city buildings.',
    },
  };
  const note = $derived(
    nomask && canNomask ? NOTES.CelebA.nomask
    : B.name === 'CelebA' && method === 'wefix' && bb === 0 ? NOTES.CelebA.wefixB32
    : NOTES[B.name][method]
  );
</script>

<div class="we">
  <div class="controls">
    <div class="seg" role="group" aria-label="Benchmark">
      {#each WORD_BENCH as b, i}<button aria-pressed={bench === i} onclick={() => (bench = i)}>{b.name}</button>{/each}
    </div>
    <div class="seg" role="group" aria-label="Method">
      <button aria-pressed={method === 'wefix'} onclick={() => (method = 'wefix')}><span class="nocase">WεFix</span> · text</button>
      <button aria-pressed={method === 'plus'} onclick={() => (method = 'plus')}><span class="nocase">WεFix+</span> · images</button>
    </div>
    <span class="bbs" role="group" aria-label="Backbone">
      {#each WORD_BACKBONES as b, i}<button class="bb" aria-pressed={bb === i} onclick={() => (bb = i)}>{b}</button>{/each}
    </span>
  </div>

  <div class="poles">
    <div class="pole left">
      <span class="label">pushes toward</span>
      <span class="cls">{B.classes[1]}</span>
    </div>
    <div class="axis" aria-hidden="true">
      <span class="arr l"></span><span class="mid label">attribute direction</span><span class="arr r"></span>
    </div>
    <div class="pole right">
      <span class="label">pushes toward</span>
      <span class="cls">{B.classes[0]}</span>
    </div>
  </div>

  <div class="cols" class:leak={nomask && canNomask}>
    <ol class="col left" aria-label="Words for {B.classes[1]}">
      {#each lists[1] as w, i (w)}
        <li animate:flip={{ duration: 400 }} in:fade={{ duration: 300, delay: 60 * i }} out:fade={{ duration: 120 }} style:--r={i}>
          <span class="w">{w}</span><span class="rk num">{i + 1}</span>
        </li>
      {/each}
    </ol>
    <ol class="col right" aria-label="Words for {B.classes[0]}">
      {#each lists[0] as w, i (w)}
        <li animate:flip={{ duration: 400 }} in:fade={{ duration: 300, delay: 60 * i }} out:fade={{ duration: 120 }} style:--r={i}>
          <span class="rk num">{i + 1}</span><span class="w">{w}</span>
        </li>
      {/each}
    </ol>
  </div>

  {#if nomask && canNomask}<p class="top3 label">Top 3 per class, Sec. C.1</p>{/if}

  {#if strip}
    <div class="strips">
      {#each [0, 1] as side}
        <div class="strip" class:right={side === 1}>
          {#key src(side)}
            <img src={src(side)} alt="Five {B.classes[1]} and five {B.classes[0]} test images that project {side ? 'most' : 'least'} onto the word direction" in:fly={{ x: side ? 24 : -24, duration: 450, delay: 120 }} />
          {/key}
        </div>
      {/each}
    </div>
    <p class="scap">Test images that project least (left) and most (right) onto this direction, embedded by the unedited model: top row {B.classes[1]}s, bottom row {B.classes[0]}s (Fig. {strip.fig} of the paper).</p>
  {/if}

  <div class="foot">
    <p class="note">
      <span class="label bias">known bias · {B.bias}</span>
      {note}
    </p>
    {#if B.name === 'CelebA'}
      <span class="maskw">
        <button class="mask" aria-pressed={nomask && canNomask} onclick={toggleMask}>
          {nomask && canNomask ? 'Mask class names again' : 'Turn off masking'}
        </button>
        <span class="mnote">available for LAION‑2B L/14, WεFix (Sec. C.1)</span>
      </span>
    {/if}
  </div>
</div>

<style>
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 18px; margin-bottom: 30px; }
  .bbs { display: inline-flex; flex-wrap: wrap; gap: 4px 14px; font-family: var(--mono); font-size: 11px; letter-spacing: 0.05em; text-transform: uppercase; }
  .bb { border: 0; background: none; padding: 8px 0; min-height: 40px; color: var(--faint); font: inherit; letter-spacing: inherit; text-transform: inherit; border-bottom: 1.5px solid transparent; }
  .bb[aria-pressed='true'] { color: var(--ink); border-bottom-color: var(--ink); }
  .bb:hover { color: var(--ink); }
  .top3 { margin: 4px 0 0; text-align: center; font-size: 10px; }
  .strips { display: grid; grid-template-columns: 1fr 1fr; gap: 0 132px; margin-top: 22px; }
  .strip { overflow: hidden; border-radius: 8px; aspect-ratio: 5 / 2; background: var(--line-soft); }
  .strip img { width: 100%; height: 100%; display: block; object-fit: cover; }
  .scap { margin: 8px 0 0; font-size: 13.5px; line-height: 1.4; color: var(--muted); }
  .maskw { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; flex: none; }
  .mnote { font-family: var(--mono); font-size: 9.5px; color: var(--faint); }
  .poles { display: grid; grid-template-columns: 1fr 120px 1fr; align-items: end; gap: 12px; }
  .pole { display: flex; flex-direction: column; gap: 4px; }
  .pole.left { align-items: flex-end; text-align: right; }
  .pole .label { font-size: 9.5px; }
  .cls { font-family: var(--display); font-size: 30px; line-height: 1; color: var(--ink); }
  .axis { display: flex; align-items: center; gap: 6px; padding-bottom: 6px; }
  .arr { flex: 1; height: 1px; background: var(--ink-2); position: relative; }
  .arr.l::before, .arr.r::after { content: ''; position: absolute; top: -3.5px; border: 4px solid transparent; }
  .arr.l::before { left: -4px; border-right-color: var(--ink-2); border-left: 0; }
  .arr.r::after { right: -4px; border-left-color: var(--ink-2); border-right: 0; }
  .mid { font-size: 10px; text-transform: none; }
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 0 132px; margin-top: 18px; min-height: 230px; position: relative; }
  .cols::before { content: ''; position: absolute; left: 50%; top: 0; bottom: 0; border-left: 1px dashed var(--line); }
  .col { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
  .col li { display: flex; align-items: baseline; gap: 12px; opacity: calc(1 - var(--r) * 0.1); }
  .col.left li { justify-content: flex-end; }
  .w { font-family: var(--serif); font-size: calc(30px - var(--r) * 3px); line-height: 1.2; color: var(--coral-ink); font-style: italic; transition: color 0.3s; }
  .leak .w { color: var(--blue); }
  .rk { font-family: var(--mono); font-size: 10px; color: var(--faint); width: 12px; }
  .col.left .rk { text-align: left; }
  .foot { display: flex; align-items: flex-end; justify-content: space-between; gap: 20px; margin-top: 22px; padding-top: 16px; border-top: 1px solid var(--line-soft); }
  .note { margin: 0; font-size: 15px; color: var(--ink-2); max-width: 560px; line-height: 1.5; }
  .bias { display: block; font-size: 10px; margin-bottom: 4px; color: var(--muted); }
  .mask { flex: none; border: 1px solid var(--ink); background: transparent; border-radius: 999px; padding: 9px 16px; min-height: 40px; font-family: var(--mono); font-size: 11.5px; letter-spacing: 0.04em; text-transform: uppercase; }
  .mask[aria-pressed='true'] { background: var(--ink); color: #fff; }
  @media (max-width: 640px) {
    .poles { grid-template-columns: 1fr 40px 1fr; }
    .mid { display: none; }
    .cls { font-size: 22px; }
    .cols { gap: 0 40px; }
    .w { font-size: calc(21px - var(--r) * 2px); }
    .foot { flex-direction: column; align-items: flex-start; }
    .maskw { align-items: flex-start; }
    .strips { gap: 0 40px; }
  }
</style>
