<script>
  // Real: Table 14 of the paper (top-5 words per class, in rank order), Sec. C.1 (CelebA without masking, and
  // which methods name the known shortcut), Sec. C.2 (on DataComp-XL B/16 and LAION-2B L/14 the component ranked
  // first writes women against men) and Figs. 6 and 8 (test images that project least and most onto the word
  // direction, cropped per backbone x method block; rows: classes[1] on top, classes[0] below).
  // The step rail follows Sec. 3.2 and Secs. A.1 and A.3 of the paper.
  import { flip } from 'svelte/animate';
  import { fade, fly } from 'svelte/transition';
  import { WORD_BENCH, WORD_BACKBONES, WORDS } from '../../data/wefix.js';

  let bench = $state(0);
  let bb = $state(2);
  let method = $state('wefix');
  let nomask = $state(false);

  const B = $derived(WORD_BENCH[bench]);
  const canNomask = $derived(B.name === 'CelebA' && WORD_BACKBONES[bb] === 'LAION-2B L/14' && method === 'wefix');
  const leak = $derived(nomask && canNomask);
  const lists = $derived(leak ? WORDS[B.name][WORD_BACKBONES[bb]].nomask : WORDS[B.name][WORD_BACKBONES[bb]][method]);
  $effect(() => { if (!canNomask) nomask = false; });
  function toggleMask() {
    if (nomask) { nomask = false; return; }
    bb = 2; method = 'wefix'; nomask = true;
  }
  const BASE = import.meta.env.BASE_URL;
  const BBKEY = ['openai-b32', 'datacomp-b16', 'laion-l14'];
  const BBSHORT = ['OpenAI B/32', 'DataComp B/16', 'LAION L/14'];
  const STRIP = { Waterbirds: { pre: 'wb', poles: ['land', 'water'] }, UrbanCars: { pre: 'uc', poles: ['urban', 'country'] } };
  const strip = $derived(STRIP[B.name] && !leak ? STRIP[B.name] : null);
  const src = (side) => `${BASE}wefix/${strip.pre}-${BBKEY[bb]}-${method}-${strip.poles[side]}.jpg`;

  // the benchmark's known shortcut, shown between the two lists
  const SHORT = { Waterbirds: 'water vs. land', CelebA: 'gender', UrbanCars: 'scene and co-occurring objects' };
  const aside = $derived(
    B.name === 'CelebA' && method === 'wefix' && !leak
      ? bb === 0 ? 'The top component shows no clear gender distinction here.' : 'The top component still distinguishes female from male concepts.'
      : leak ? 'top 3 per class (Sec. C.1)' : null
  );

  const STEPS = $derived([
    { k: 'desc', t: method === 'plus' ? 'task images' : 'scenes', d: method === 'plus' ? 'Unlabelled task images, each assigned to the class the unedited classifier predicts.' : 'Qwen3‑8B describes 1,000 scenes per class; the prompt never mentions biases.' },
    { k: 'mask', t: 'mask names', d: method === 'plus' ? 'Images contain no class names, so WεFix+ masks nothing.' : leak ? 'Turned off here: the class names stay in the descriptions.' : 'Words that tell the two class names apart are deleted, so spelling cannot drive the contrast.', off: method === 'plus' || leak },
    { k: 'ctx', t: 'context direction', d: 'The normalised difference of the two classes’ mean embeddings.' },
    { k: 'score', t: 'score 19,393 words', d: 'Each word, put next to every subclass name in four templates, is scored by how far its effect points along the context direction.' },
    { k: 'filter', t: 'filter', d: 'Sentence‑BERT drops words too close to the class names, such as bird species or car brands.' },
    { k: 'lists', t: 'word lists', d: leak ? 'Showing three words per class.' : 'Showing the top five of 30 per class.', on: true },
    { k: 'split', t: 'split each class', d: 'Group the examples in each class by their projection onto the word direction. Compare the two groups.' },
    { k: 'attr', t: 'attribute direction', d: 'The shortcut with the class held fixed: what the read alignment of Fig. 3 measures against.' },
  ]);
  let step = $state(null);
  const tip = $derived(STEPS.find((x) => x.k === step) ?? null);
  let tipX = $state(0);
  let rail = $state();
  function show(k, e) {
    step = k;
    const r = e.currentTarget.getBoundingClientRect(), p = rail.getBoundingClientRect();
    tipX = Math.max(140, Math.min(p.width - 140, r.left + r.width / 2 - p.left));
  }
</script>

<div class="we">
  <div class="controls">
    <div class="grp">
      <span class="label">Benchmark</span>
      <div class="seg" role="group" aria-label="Benchmark">
        {#each WORD_BENCH as b, i}<button aria-pressed={bench === i} onclick={() => (bench = i)}>{b.name}</button>{/each}
      </div>
    </div>
    <div class="grp">
      <span class="label">Method</span>
      <div class="seg" role="group" aria-label="Method">
        <button aria-pressed={method === 'wefix'} onclick={() => (method = 'wefix')}><span class="nocase">WεFix</span> · text</button>
        <button aria-pressed={method === 'plus'} onclick={() => (method = 'plus')}><span class="nocase">WεFix+</span> · images</button>
      </div>
    </div>
    <div class="grp">
      <span class="label">Backbone</span>
      <div class="seg" role="group" aria-label="Backbone">
        {#each WORD_BACKBONES as b, i}<button aria-pressed={bb === i} aria-label={b} onclick={() => (bb = i)}><span class="long">{b}</span><span class="short" aria-hidden="true">{BBSHORT[i]}</span></button>{/each}
      </div>
    </div>
  </div>

  <div class="railw" bind:this={rail}>
    <ol class="rail" aria-label="The naming stage, step by step">
      {#each STEPS as x, i}
        <li class:on={x.on} class:off={x.off}>
          <button onpointerenter={(e) => show(x.k, e)} onpointerleave={() => (step = null)} onfocus={(e) => show(x.k, e)} onblur={() => (step = null)} aria-describedby="we-tip-{x.k}">
            <span class="sn num">{i + 1}</span><span class="tt">{x.t}</span>
          </button>
          <span class="sr" id="we-tip-{x.k}">{x.d}</span>
        </li>
      {/each}
    </ol>
    {#if tip}
      <p class="tip" style:left="{tipX}px" aria-hidden="true" transition:fade={{ duration: 120 }}><span class="tipt">{tip.t}</span>{tip.d}</p>
    {/if}
  </div>

  <div class="board" class:leak class:nostrip={!strip}>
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

    <ol class="col left" aria-label="Words for {B.classes[1]}">
      {#each lists[1] as w, i (w)}
        <li animate:flip={{ duration: 400 }} in:fade={{ duration: 300, delay: 60 * i }} out:fade={{ duration: 120 }} style:--r={i}>
          <span class="w">{w}</span><span class="rk num">{i + 1}</span>
        </li>
      {/each}
    </ol>

    <div class="mid-col">
      <div class="verdict" aria-live="polite">
        <span class="label">known shortcut</span>
        <span class="bias">{SHORT[B.name]}</span>
        {#if aside}<span class="aside">{aside}</span>{/if}
        {#if B.name === 'CelebA'}
          <button class="mask" aria-pressed={leak} onclick={toggleMask} title={canNomask ? 'Compare the words with and without masking (Sec. C.1)' : 'Switches to WεFix on LAION‑2B ViT‑L/14'}>
            {leak ? 'Mask names again' : 'Turn off masking'}
          </button>
        {/if}
      </div>
    </div>

    <ol class="col right" aria-label="Words for {B.classes[0]}">
      {#each lists[0] as w, i (w)}
        <li animate:flip={{ duration: 400 }} in:fade={{ duration: 300, delay: 60 * i }} out:fade={{ duration: 120 }} style:--r={i}>
          <span class="rk num">{i + 1}</span><span class="w">{w}</span>
        </li>
      {/each}
    </ol>

    {#if strip}
      {#each [0, 1] as side}
        <div class="strip" class:sl={side === 0} class:sr2={side === 1}>
          {#key src(side)}
            <img src={src(side)} alt="Five {B.classes[1]} and five {B.classes[0]} test images that project {side ? 'most' : 'least'} onto the word direction" in:fly={{ x: side ? 24 : -24, duration: 450, delay: 120 }} />
          {/key}
          <span class="sx label">{side ? 'Highest' : 'Lowest'}</span>
        </div>
      {/each}
    {:else}
      <div class="strip ghost sl" aria-hidden="true"></div>
      {#if !leak}<p class="nophoto">Fig. 7 of the paper shows the CelebA faces along this direction; they are not reproduced here.</p>{/if}
    {/if}
  </div>
</div>

<style>
  .controls { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 14px 18px; margin-bottom: 18px; }
  .grp { display: flex; flex-direction: column; gap: 6px; }
  .grp > .label { font-size: 9.5px; color: var(--muted); padding-left: 14px; }
  .grp .seg button { padding: 8px 13px; min-height: 38px; font-size: 11px; }
  .short { display: none; }
  .railw { position: relative; z-index: 6; margin-bottom: 26px; }
  .rail { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 0; border-top: 1px solid var(--line-soft); border-bottom: 1px solid var(--line-soft); padding: 4px 0; }
  .rail li { display: flex; align-items: center; }
  .rail li:not(:last-child)::after { content: '→'; color: var(--faint); font-size: 12px; margin: 0 0 0 6px; }
  .rail button { border: 1px solid transparent; background: none; border-radius: 999px; padding: 4px 8px; min-height: 30px; font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.03em; color: var(--muted); display: inline-flex; align-items: center; gap: 6px; cursor: help; }
  .rail button:hover, .rail button:focus-visible { border-color: var(--line); color: var(--ink); }
  .rail .sn { color: var(--faint); }
  .rail li.on button { background: var(--ink); color: #fff; }
  .rail li.on .sn { color: var(--line); }
  .rail li.off button { text-decoration: line-through; text-decoration-color: var(--coral); color: var(--faint); }
  .tipt { display: block; font-family: var(--mono); font-size: 10px; letter-spacing: 0.05em; text-transform: uppercase; color: var(--ink); margin-bottom: 3px; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .tip { position: absolute; top: calc(100% + 6px); transform: translateX(-50%); z-index: 5; width: 280px; margin: 0; padding: 9px 12px; background: var(--surface); border: 1px solid var(--line); border-radius: 8px; box-shadow: 0 6px 20px rgba(26, 25, 22, 0.08); font-size: 14px; line-height: 1.4; color: var(--ink-2); pointer-events: none; }

  /* one grid: poles, words and photos share three columns, with the axis on the centre line */
  .board { --mid: 200px; display: grid; grid-template-columns: 1fr var(--mid) 1fr; grid-template-areas: 'pl ax pr' 'cl md cr' 'sl md sr'; column-gap: 0; row-gap: 14px; position: relative; }
  .board::before { content: ''; position: absolute; left: 50%; top: 52px; bottom: 0; border-left: 1px dashed var(--line); }
  .pole.left { grid-area: pl; } .axis { grid-area: ax; } .pole.right { grid-area: pr; }
  .col.left { grid-area: cl; } .mid-col { grid-area: md; } .col.right { grid-area: cr; }
  .sl { grid-area: sl; } .sr2 { grid-area: sr; }
  .pole { display: flex; flex-direction: column; gap: 4px; }
  .pole.left { align-items: flex-end; text-align: right; padding-right: 10px; }
  .pole.right { align-items: flex-start; padding-left: 10px; }
  .pole .label { font-size: 9.5px; }
  .cls { font-family: var(--display); font-size: 30px; line-height: 1; color: var(--ink); }
  .axis { display: flex; align-items: center; gap: 6px; align-self: end; padding-bottom: 9px; }
  .arr { flex: 1; height: 1px; background: var(--ink-2); position: relative; }
  .arr.l::before, .arr.r::after { content: ''; position: absolute; top: -3.5px; border: 4px solid transparent; }
  .arr.l::before { left: -4px; border-right-color: var(--ink-2); border-left: 0; }
  .arr.r::after { right: -4px; border-left-color: var(--ink-2); border-right: 0; }
  .mid { font-size: 9.5px; white-space: nowrap; background: var(--surface); }
  .col { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; min-height: 178px; }
  .col.left { padding-right: 18px; }
  .col.right { padding-left: 18px; }
  .col li { display: flex; align-items: baseline; gap: 12px; opacity: calc(1 - var(--r) * 0.1); }
  .col.left li { justify-content: flex-end; }
  .w { font-family: var(--serif); font-size: calc(30px - var(--r) * 3px); line-height: 1.2; color: var(--coral-ink); font-style: italic; transition: color 0.3s; }
  .leak .w { color: var(--blue); }
  .rk { font-family: var(--mono); font-size: 10px; color: var(--faint); width: 12px; }
  .mid-col { display: flex; justify-content: center; align-items: flex-start; position: relative; z-index: 1; }
  .verdict { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 6px; background: var(--surface); padding: 14px 8px; margin-top: 18px; max-width: 184px; }
  .verdict .label { font-size: 9.5px; color: var(--muted); }
  .bias { font-family: var(--display); font-size: 19px; line-height: 1.1; color: var(--ink); }
  .aside { font-size: 13px; line-height: 1.35; color: var(--muted); font-style: italic; }
  .mask { margin-top: 4px; border: 1px solid var(--ink); background: transparent; border-radius: 999px; padding: 6px 12px; min-height: 34px; font-family: var(--mono); font-size: 10px; letter-spacing: 0.04em; text-transform: uppercase; color: var(--ink); }
  .mask[aria-pressed='true'] { background: var(--ink); color: #fff; }
  .nophoto { grid-column: 1 / -1; grid-row: 3; align-self: center; margin: 0 auto; max-width: 340px; padding: 6px 12px; background: var(--surface); position: relative; z-index: 1; text-align: center; font-size: 13.5px; font-style: italic; color: var(--faint); }
  .strip { position: relative; overflow: hidden; border-radius: 8px; aspect-ratio: 5 / 2; background: var(--line-soft); }
  .strip.ghost { visibility: hidden; }
  .strip.sl { margin-right: 18px; } .strip.sr2 { margin-left: 18px; }
  .strip img { width: 100%; height: 100%; display: block; object-fit: cover; }
  .sx { position: absolute; bottom: 6px; left: 6px; font-size: 9px; color: #fff; background: rgba(26, 25, 22, 0.55); padding: 3px 6px; border-radius: 4px; }
  .strip.sr2 .sx { left: auto; right: 6px; }

  @media (max-width: 760px) {
    .controls { flex-direction: column; align-items: stretch; }
    .grp .seg { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; width: 100%; box-sizing: border-box; }
    .long { display: none; }
    .short { display: inline; }
    .grp .seg button { padding: 6px 4px; min-height: 36px; font-size: 10px; letter-spacing: 0.02em; }
    .rail { justify-content: space-between; align-items: center; }
    .rail li:not(:last-child)::after { display: none; }
    .rail li:not(.on) .tt { display: none; }
    .rail button { min-width: 26px; min-height: 28px; justify-content: center; padding: 3px 5px; border-color: var(--line-soft); font-size: 10px; }
    .tip { width: 240px; }
    .board { --mid: 14px; grid-template-areas: 'pl ax pr' 'cl ax cr' 'sl ax sr' 'md md md'; row-gap: 10px; }
    .board::before { display: none; }
    .axis { display: none; }
    .cls { font-size: 22px; }
    .col { min-height: 128px; }
    .col.left { padding-right: 4px; } .col.right { padding-left: 4px; }
    .w { font-size: calc(20px - var(--r) * 2px); }
    .strip.sl { margin-right: 4px; } .strip.sr2 { margin-left: 4px; }
    .mid-col { min-height: 0; }
    .verdict { margin-top: 4px; max-width: none; }
  }
</style>
