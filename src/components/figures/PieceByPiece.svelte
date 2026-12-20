<script>
  // Real: Table 3 of the paper, worst-group accuracy averaged over nine backbones, and the unedited model's average
  // over the same 27 settings (Table 1). The small drawings above the columns are schematic.
  import { ABLATIONS, ABLATION_FULL, METHODS } from '../../data/wefix.js';
  const FULL = ABLATION_FULL[3];
  const b0 = METHODS.find((m) => m.kind === 'base');
  const BASE = ['wb', 'ca', 'uc'].flatMap((k) => b0[k].map((v) => v[0])).reduce((s, v) => s + v, 0) / 9;
  // the pieces as they are in the method; `without` says what the ablation does instead
  const PIECES = [
    { a: 'Without masking class names', t: 'class names masked', without: 'Names left in.', g: 'mask' },
    { a: 'Without the word filter', t: 'word filter', without: 'No word filter.', g: 'filter' },
    { a: 'Word direction only', t: 'attribute direction', without: 'Word direction instead.', g: 'dir' },
    { a: 'Without strength γ', t: 'strength', without: 'No strength.', g: 'γ' },
    { a: 'Without the read term', t: 'read term', without: 'No read term.', g: 'read' },
    { a: 'Without the write term', t: 'write term', without: 'No write term.', g: 'write' },
    { a: 'Without semantic gates', t: 'semantic gates', without: 'No gates.', g: 'gates' },
    { a: 'Without subclass words', t: 'subclass names', without: 'Class names only.', g: 'atoms' },
    { a: 'Strength γ only', t: 'all but strength', without: 'Strength alone.', g: 'only' },
    { a: 'Whole heads', t: 'components, not heads', without: 'Whole heads instead.', g: 'heads' },
    { a: 'Random components', t: 'chosen, not random', without: 'Random ones instead.', g: 'random' },
    { a: 'Zero ablation', t: 'mean, not zero', without: 'Zero instead.', g: 'zero' },
  ].map((p) => ({ ...p, ...ABLATIONS.find((x) => x.name === p.a) })).map((p) => ({ ...p, loss: FULL - p.v[3] }));
  const STAGES = ['Naming', 'Locating', 'Removing'];
  const BENCH = ['Waterbirds', 'CelebA', 'UrbanCars'];
  const S = 7.4; // px per point
  let pinned = $state(9), hover = $state(null);
  const P = $derived(PIECES[hover ?? pinned]);
  const sg = (v) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1);
</script>

{#snippet head(dead, dots)}
  <rect x="8" y="5" width="48" height="27" rx="5" class="hd" />
  {#each { length: 6 } as _, c}<rect x={13 + c * 6.8} y="9" width="4" height="19" rx="1" class="c" class:m={dead.includes(c)} />{#if dots.includes(c)}<circle cx={15 + c * 6.8} cy="1.5" r="1.8" class="co" />{/if}{/each}
{/snippet}
{#snippet glyph(g)}
  <svg width="64" height="36" aria-hidden="true">
    {#if g === 'mask'}<path d="M6 18 H17 M41 18 H58" class="ln" /><rect x="20" y="12" width="18" height="12" rx="2" class="ink" />
    {:else if g === 'filter'}<path d="M26 4 V32" class="ln d" /><circle cx="14" cy="18" r="4" class="cl" /><circle cx="36" cy="11" r="4" class="co" /><circle cx="50" cy="18" r="4" class="co" /><circle cx="37" cy="26" r="4" class="co" />
    {:else if g === 'dir'}<path d="M10 27 L47 11" class="ar" /><path d="M53 8 L44 9 L47.5 15.5 Z" class="co" />
    {:else if g === 'heads'}{@render head([1, 4], [])}
    {:else if g === 'random'}{@render head([1, 4], [1, 4])}
    {:else if g === 'zero'}<path d="M8 20 H56" class="ln d" /><rect x="16" y="20" width="7" height="12" class="c m" /><rect x="29" y="20" width="7" height="12" class="c m" /><rect x="42" y="20" width="7" height="12" class="c m" /><path d="M8 32 H56" class="ln" />
    {:else if g === 'gates'}<rect x="8" y="14" width="33" height="8" class="co" /><rect x="41" y="14" width="15" height="8" class="cl" />
    {:else if g === 'atoms'}<text x="32" y="22" text-anchor="middle" class="wd">gull, wren</text>
    {:else}<text x="32" y="24" text-anchor="middle" class="mt">{#if g === 'γ'}γ<tspan class="sb" dy="4">c</tspan>{:else if g === 'only'}α g α g{:else}α<tspan class="sb" dy="-7">{g}</tspan><tspan dy="7">g</tspan>{/if}</text>{/if}
  </svg>
{/snippet}

<div class="pp">
  <div class="stage">
    <div class="hdr"><span class="h">Take one piece out</span><span class="sub">The method, written out in order, and the points of worst‑group accuracy it loses without each piece.</span></div>

    <div class="board" style:--s="{S}px">
      {#each STAGES as st, si}
        {@const list = PIECES.filter((p) => p.stage === st)}
        <div class="grp" style:--n={list.length}>
          <span class="st"><span>{si + 1}</span> {st}</span>
          <div class="cols">
            {#each list as p}
              {@const i = PIECES.indexOf(p)}
              <button class="col" class:on={P === p} aria-pressed={pinned === i} aria-label="{p.t}: {sg(-p.loss)} points without it"
                onclick={() => (pinned = i)} onpointerenter={(e) => { if (e.pointerType === 'mouse') hover = i; }} onpointerleave={() => (hover = null)} onfocus={() => (hover = i)} onblur={() => (hover = null)}>
                <span class="gl">{@render glyph(p.g)}</span>
                <span class="nm">{p.t}</span>
                <span class="drop" style:--v={p.loss}><i></i><em>{sg(-p.loss)}</em></span>
              </button>
            {/each}
          </div>
        </div>
      {/each}
      <div class="ref full"><span>full method <b>{FULL}</b></span></div>
      <div class="ref un" style:--v={FULL - BASE}><span>unedited CLIP <b>{BASE.toFixed(1)}</b></span></div>
    </div>

    <div class="ft">
      <p class="note" aria-live="polite"><b>{P.without}</b> {P.why}</p>
      <dl>{#each BENCH as b, i}<div><dt>{b}</dt><dd>{P.v[i].toFixed(1)} <span class:up={P.v[i] >= ABLATION_FULL[i]}>{sg(P.v[i] - ABLATION_FULL[i])}</span></dd></div>{/each}</dl>
    </div>
  </div>
</div>

<style>
  .pp { container-type: inline-size; }
  .stage { border-radius: 14px; background: var(--bg); padding: 18px 24px 18px; }
  .hdr { display: flex; flex-direction: column; gap: 3px; }
  .h { font-family: var(--display); font-size: 26px; line-height: 1.1; color: var(--ink); }
  .sub { font-size: 15px; line-height: 1.4; color: var(--muted); max-width: 760px; }

  .board { --top: 122px; position: relative; display: grid; grid-template-columns: 3fr 6fr 3fr; gap: 12px; margin-top: 18px; padding: 0 0 4px 96px; }
  .st { display: block; font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.05em; text-transform: uppercase; color: var(--ink); border-bottom: 1px solid var(--line); height: 22px; box-sizing: border-box; }
  .st span { color: var(--faint); margin-right: 4px; }
  .cols { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); }
  .col { position: relative; z-index: 1; border: 0; background: none; padding: 0 2px; display: flex; flex-direction: column; align-items: center; cursor: pointer; border-radius: 8px; }
  .gl { height: 46px; display: flex; align-items: flex-end; opacity: 0.85; }
  .nm { height: 54px; padding-top: 6px; box-sizing: border-box; font-family: var(--serif); font-size: 13.5px; line-height: 1.2; color: var(--ink-2); text-align: center; }
  .drop { position: relative; display: block; width: 100%; height: calc(var(--s) * 25.5 + 20px); }
  .drop i { position: absolute; top: 0; left: 50%; width: 14px; margin-left: -7px; height: calc(var(--v) * var(--s)); background: #cfc8b8; border-radius: 0 0 4px 4px; transition: background 0.25s; }
  .drop em { position: absolute; left: 50%; transform: translateX(-50%); padding: 0 4px; background: var(--bg); top: calc(var(--v) * var(--s) + 4px); font-style: normal; font-family: var(--mono); font-size: 11px; color: var(--muted); }
  .col.on .nm { color: var(--ink); text-decoration: line-through; text-decoration-color: var(--coral); text-decoration-thickness: 1.5px; }
  .col.on .gl { opacity: 0.35; }
  .col.on .drop i { background: var(--coral); }
  .col.on .drop em { color: var(--coral-ink); font-weight: 500; }
  .col:hover .nm { color: var(--ink); }
  .ref { position: absolute; left: 96px; right: 0; top: var(--top); border-top: 1.6px solid var(--blue); pointer-events: none; }
  .ref.un { top: calc(var(--top) + var(--v) * var(--s)); border-top: 1.2px dashed #a39d93; }
  .ref span { position: absolute; right: calc(100% + 10px); top: -8px; width: 86px; font-family: var(--mono); font-size: 10.5px; line-height: 1.4; color: var(--muted); }
  .ref.full span { color: var(--blue); } .ref b { display: block; font-weight: 500; }

  .hd { fill: var(--surface); stroke: #cfc8bb; } .c { fill: var(--blue-soft); } .c.m { fill: #b8b2a7; }
  .co { fill: var(--coral); } .cl { fill: var(--blue-soft); } .ink { fill: var(--ink-2); }
  .ln { stroke: #a39d93; stroke-width: 1.6; fill: none; } .ln.d { stroke-dasharray: 2 3; } .ar { stroke: var(--coral); stroke-width: 2; }
  .mt { font-family: var(--serif); font-style: italic; font-size: 20px; fill: var(--ink); } .sb { font-family: var(--mono); font-style: normal; font-size: 9px; }
  .wd { font-family: var(--serif); font-style: italic; font-size: 14px; fill: var(--blue); }

  .ft { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px 40px; border-top: 1px solid var(--line); padding-top: 14px; }
  .note { margin: 0; max-width: 560px; font-size: 15px; line-height: 1.4; font-style: italic; color: var(--ink-2); min-height: 4.2em; }
  .note b { font-weight: 600; font-style: normal; }
  dl { margin: 0; display: flex; gap: 28px; flex: none; }
  dt { font-family: var(--mono); font-size: 10.5px; color: var(--muted); }
  dd { margin: 2px 0 0; font-family: var(--display); font-size: 26px; line-height: 1.1; color: var(--ink); font-variant-numeric: lining-nums tabular-nums; }
  dd span { font-family: var(--mono); font-size: 11px; color: var(--coral-ink); } dd span.up { color: var(--blue); }

  /* on a phone the pieces are read down the page and their bars grow to the right */
  @container (max-width: 859px) {
    .stage { padding: 14px 12px; }
    .h { font-size: 22px; } .sub { font-size: 14px; }
    .board { grid-template-columns: 1fr; gap: 12px; padding: 0; --s: calc((100% - 46px) / 25) !important; margin-top: 14px; }
    .cols { grid-template-columns: 1fr; }
    .col { flex-direction: row; align-items: center; min-height: 36px; padding: 0; width: 100%; }
    .gl { display: none; }
    .nm { flex: 0 0 146px; height: auto; padding: 0 8px 0 0; text-align: left; font-size: 14px; }
    .drop { flex: 1; width: auto; height: 18px; border-left: 1.6px solid var(--blue); }
    .drop i { left: 0; margin: 0; top: 4px; height: 10px; width: calc(var(--v) * var(--s)); border-radius: 0 4px 4px 0; }
    .drop em { left: calc(var(--v) * var(--s) + 6px); right: auto; top: 1px; transform: none; padding: 0; background: none; }
    .ref { display: none; }
    .ft { flex-direction: column; margin-top: 12px; }
    .note { font-size: 14px; min-height: 5.6em; }
    dl { gap: 18px; } dd { font-size: 22px; }
  }
</style>
