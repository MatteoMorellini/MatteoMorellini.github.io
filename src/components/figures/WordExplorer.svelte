<script>
  // Real: Table 14 of the paper (top-5 words per class, in rank order), Sec. C.1 (the known shortcuts) and Figs. 6
  // and 8 (test images that project least and most onto the word direction, cropped per backbone x method block;
  // rows: classes[1] on top, classes[0] below; Sec. C.3). The words are the naming stage's lists (Secs. 3.2, A.1, A.3),
  // before the split into the attribute direction. The caption leaves these references out, to stay readable.
  import { flip } from 'svelte/animate';
  import { fade, fly } from 'svelte/transition';
  import { WORD_BENCH, WORD_BACKBONES, WORDS } from '../../data/wefix.js';

  let bench = $state(0);
  let bb = $state(2);
  let method = $state('wefix');

  const B = $derived(WORD_BENCH[bench]);
  const lists = $derived(WORDS[B.name][WORD_BACKBONES[bb]][method]);
  const BASE = import.meta.env.BASE_URL;
  const BBKEY = ['openai-b32', 'datacomp-b16', 'laion-l14'];
  const BBSHORT = ['OpenAI B/32', 'DataComp B/16', 'LAION L/14'];
  const STRIP = { Waterbirds: { pre: 'wb', poles: ['land', 'water'] }, UrbanCars: { pre: 'uc', poles: ['urban', 'country'] } };
  const strip = $derived(STRIP[B.name] ?? null);
  const src = (side) => `${BASE}wefix/${strip.pre}-${BBKEY[bb]}-${method}-${strip.poles[side]}.jpg`;

  // the benchmark's known shortcut, shown between the two lists
  const SHORT = { Waterbirds: 'water vs. land', CelebA: 'gender', UrbanCars: 'scene and co-occurring objects' };

</script>

<div class="we">
  <div class="controls">
    <div class="grp">
      <div class="seg" role="group" aria-label="Benchmark">
        {#each WORD_BENCH as b, i}<button aria-pressed={bench === i} onclick={() => (bench = i)}>{b.name}</button>{/each}
      </div>
    </div>
    <div class="grp">
      <div class="seg" role="group" aria-label="Method">
        <button aria-pressed={method === 'wefix'} onclick={() => (method = 'wefix')}>WεFix · text</button>
        <button aria-pressed={method === 'plus'} onclick={() => (method = 'plus')}>WεFix+ · images</button>
      </div>
    </div>
    <div class="grp">
      <div class="seg" role="group" aria-label="Backbone">
        {#each WORD_BACKBONES as b, i}<button aria-pressed={bb === i} aria-label={b} onclick={() => (bb = i)}><span class="long">{b}</span><span class="short" aria-hidden="true">{BBSHORT[i]}</span></button>{/each}
      </div>
    </div>
  </div>

  <div class="board">
    <div class="pole left">
      <span class="label">pushes toward</span>
      <span class="cls">{B.classes[1]}</span>
    </div>
    <div class="axis" aria-hidden="true">
      <span class="arr l"></span><span class="mid label">pushes toward</span><span class="arr r"></span>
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
          <span class="rw label r1">{B.classes[1]}</span><span class="rw label r2">{B.classes[0]}</span>
        </div>
      {/each}
    {:else}
      <div class="strip ghost sl" aria-hidden="true"></div>
      <p class="nophoto">CelebA’s terms don’t allow its photos to be republished. Fig. 7 of the paper shows them along this direction.</p>
    {/if}
  </div>
</div>

<style>
  .controls { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px 14px; margin-bottom: 28px; padding-bottom: 16px; border-bottom: 1px solid var(--line-soft); }
  .grp .seg button { padding: 6px 11px; min-height: 34px; font-size: 14px; }
  .short { display: none; }
  /* one grid: poles, words and photos share three columns, with the axis on the centre line */
  .board { --mid: 200px; display: grid; grid-template-columns: 1fr var(--mid) 1fr; grid-template-areas: 'pl ax pr' 'cl md cr' 'sl md sr'; column-gap: 0; row-gap: 14px; position: relative; }
  .board::before { content: ''; position: absolute; left: 50%; top: 52px; bottom: 0; border-left: 1px dashed var(--line); }
  .pole.left { grid-area: pl; } .axis { grid-area: ax; } .pole.right { grid-area: pr; }
  .col.left { grid-area: cl; } .mid-col { grid-area: md; } .col.right { grid-area: cr; }
  .sl { grid-area: sl; } .sr2 { grid-area: sr; }
  .pole { display: flex; flex-direction: column; gap: 4px; }
  .pole.left { align-items: flex-end; text-align: right; padding-right: 10px; }
  .pole.right { align-items: flex-start; padding-left: 10px; }
  .pole .label { font-size: 12.5px; display: none; } /* on the arrows instead; back on a phone, where they are hidden */
  .cls { font-family: var(--display); font-size: 26px; line-height: 1; color: var(--ink); }
  .axis { display: flex; align-items: center; gap: 6px; align-self: end; padding-bottom: 9px; }
  .arr { flex: 1; height: 1px; background: var(--ink-2); position: relative; }
  .arr.l::before, .arr.r::after { content: ''; position: absolute; top: -3.5px; border: 4px solid transparent; }
  .arr.l::before { left: -4px; border-right-color: var(--ink-2); border-left: 0; }
  .arr.r::after { right: -4px; border-left-color: var(--ink-2); border-right: 0; }
  .mid { font-size: 12.5px; white-space: nowrap; background: var(--surface); }
  .col { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; min-height: 178px; }
  .col.left { padding-right: 18px; }
  .col.right { padding-left: 18px; }
  .col li { display: flex; align-items: baseline; gap: 12px; opacity: calc(1 - var(--r) * 0.1); }
  .col.left li { justify-content: flex-end; }
  .w { font-family: var(--serif); font-size: calc(30px - var(--r) * 3px); line-height: 1.2; color: var(--rose-ink); font-style: italic; transition: color 0.3s; }
  .rk { font-family: var(--mono); font-size: 10px; color: var(--faint); width: 12px; }
  .mid-col { display: flex; justify-content: center; align-items: flex-start; position: relative; z-index: 1; }
  .verdict { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 6px; background: var(--surface); padding: 14px 8px; margin-top: 18px; max-width: 184px; }
  .verdict .label { font-size: 12.5px; color: var(--muted); }
  .bias { font-family: var(--display); font-size: 17px; line-height: 1.15; color: var(--ink); }
  .nophoto { grid-column: 1 / -1; grid-row: 3; align-self: center; margin: 0 auto; max-width: 340px; padding: 6px 12px; background: var(--surface); position: relative; z-index: 1; text-align: center; font-size: 13.5px; font-style: italic; color: var(--faint); }
  .strip { position: relative; min-width: 0; border-radius: 8px; aspect-ratio: 5 / 2; background: var(--line-soft); margin-bottom: 20px; }
  .strip.ghost { visibility: hidden; }
  .strip.sl { margin-right: 18px; } .strip.sr2 { margin-left: 18px; }
  .strip img { width: 100%; height: 100%; display: block; object-fit: cover; border-radius: 8px; }
  /* which end of the direction, under the strip; the photo itself carries only the row names */
  .sx { position: absolute; top: calc(100% + 6px); left: 0; font-size: 12.5px; color: var(--muted); }
  .strip.sr2 .sx { left: auto; right: 0; }
  /* the rows: the class on the left on top, as in the paper's figures */
  .rw { position: absolute; left: 6px; font-size: 12px; color: #ffffff; background: rgba(21, 26, 31, 0.55); padding: 2px 5px; border-radius: 4px; letter-spacing: 0.02em; }
  .rw.r1 { top: 6px; } .rw.r2 { top: calc(50% + 4px); }
  .strip.sr2 .rw { left: auto; right: 6px; }


  @media (max-width: 760px) {
    .controls { flex-direction: column; align-items: stretch; gap: 8px; }
    .grp .seg { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; width: 100%; box-sizing: border-box; }
    .long { display: none; }
    .short { display: inline; }
    .grp .seg button { padding: 6px 4px; min-height: 36px; font-size: 13px; }
    .pole .label { display: block; }
    .board { --mid: 14px; grid-template-areas: 'md md md' 'pl ax pr' 'cl ax cr' 'sl ax sr'; row-gap: 10px; }
    .board::before { display: none; }
    .axis { display: none; }
    .cls { font-size: 22px; }
    .col { min-height: 128px; }
    .col.left { padding-right: 4px; } .col.right { padding-left: 4px; }
    .w { font-size: calc(20px - var(--r) * 2px); }
    .strip.sl { margin-right: 4px; } .strip.sr2 { margin-left: 4px; }
    .rw { font-size: 10.5px; padding: 1px 4px; left: 4px; } .strip.sr2 .rw { right: 4px; } .rw.r1 { top: 4px; } .rw.r2 { top: calc(50% + 3px); }
    .mid-col { min-height: 0; }
    .verdict { margin: 0 0 6px; padding: 0; max-width: none; }
    .nophoto { grid-row: 4; } /* the photo row, now that the shortcut sits on top */
  }
</style>
