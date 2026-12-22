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
    { a: 'Without strength γ', t: 'strength', without: 'No strength.', g: 'strength' },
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

<!-- one vocabulary for all twelve: words are pills, a component is a grey bar (rose when it carries the shortcut),
     reading is a rose arrow in, writing a blue arrow out; one stroke weight, one arrowhead, no math -->
{#snippet ah(x, y, deg, cls)}<path d="M0 0 L-7 -4 L-7 4 Z" class={cls} transform="translate({x} {y}) rotate({deg})" />{/snippet}
{#snippet glyph(g)}
  <svg width="64" height="36" aria-hidden="true">
    {#if g === 'mask'}<rect x="6" y="15" width="13" height="6" rx="3" class="gr" /><rect x="22" y="13" width="20" height="10" rx="2" class="ink" /><rect x="45" y="15" width="13" height="6" rx="3" class="gr" />
    {:else if g === 'filter'}<path d="M26 5 V31" class="ln d" /><circle cx="14" cy="18" r="3.5" class="bs" /><circle cx="38" cy="11" r="3.5" class="co" /><circle cx="50" cy="18" r="3.5" class="co" /><circle cx="38" cy="25" r="3.5" class="co" />
    {:else if g === 'dir'}<circle cx="10" cy="26" r="2.2" class="gr" /><path d="M10 26 L46 12.5" class="lc" />{@render ah(52, 10, -21, 'co')}
    {:else if g === 'strength'}<path d="M8 13 H49" class="li" />{@render ah(56, 13, 0, 'ink')}<path d="M8 24 H21" class="lg" />{@render ah(28, 24, 0, 'gr')}
    {:else if g === 'read'}<path d="M6 18 H24" class="lc" />{@render ah(31, 18, 0, 'co')}<rect x="34" y="6" width="8" height="24" rx="2" class="gr" />
    {:else if g === 'write'}<rect x="22" y="6" width="8" height="24" rx="2" class="gr" /><path d="M33 18 H50" class="lb" />{@render ah(57, 18, 0, 'bl')}
    {:else if g === 'gates'}<rect x="8" y="14" width="48" height="8" rx="4" class="bs" /><path d="M12 14 H41 V22 H12 A4 4 0 0 1 12 14 Z" class="co" />
    {:else if g === 'atoms'}<path d="M17 18 L44 8 M17 18 H44 M17 18 L44 28" class="lbs" /><circle cx="13" cy="18" r="4.5" class="bl" /><circle cx="47" cy="8" r="3" class="bs" /><circle cx="47" cy="18" r="3" class="bs" /><circle cx="47" cy="28" r="3" class="bs" />
    {:else if g === 'only'}<path d="M4 18 H19" class="lc" />{@render ah(26, 18, 0, 'co')}<rect x="28" y="6" width="8" height="24" rx="2" class="gr" /><path d="M39 18 H51" class="lb" />{@render ah(58, 18, 0, 'bl')}
    {:else if g === 'heads'}<rect x="8" y="5" width="48" height="26" rx="5" class="hd" />{#each { length: 6 } as _, c}<rect x={13.2 + c * 6.8} y="9" width="4" height="18" rx="1" class={c === 1 || c === 4 ? 'co' : 'gr'} />{/each}
    {:else if g === 'random'}{#each { length: 9 } as _, c}<rect x={8.2 + c * 5.8} y="12" width="3.6" height="19" rx="1" class={c === 2 || c === 6 ? 'co' : 'gr'} />{/each}{#each [2, 6] as c}<path d="M{7 + c * 5.8} 4 h6 l-3 4.5 z" class="ink" />{/each}
    {:else if g === 'zero'}<path d="M8 31 H56" class="ln" /><path d="M8 17 H56" class="ln d" />{#each [16, 29, 42] as x}<rect {x} y="17" width="7" height="14" class="gr" />{/each}{/if}
  </svg>
{/snippet}

<div class="pp">
  <div class="stage">
    <div class="hdr"><span class="h">Change one part</span><span class="sub">The change in worst-group accuracy for each adjustment, in percentage points.</span></div>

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
  .h { font-family: var(--display); font-size: 22px; line-height: 1.1; color: var(--ink); }
  .sub { font-size: 15px; line-height: 1.4; color: var(--muted); max-width: 760px; }

  .board { --top: 122px; position: relative; display: grid; grid-template-columns: 3fr 6fr 3fr; gap: 12px; margin-top: 18px; padding: 0 0 4px 96px; }
  .st { display: block; font-family: var(--serif); font-size: 13.5px; color: var(--ink); border-bottom: 1px solid var(--line); height: 22px; box-sizing: border-box; }
  .st span { color: var(--faint); margin-right: 4px; }
  .cols { display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); column-gap: 4px; }
  .col { position: relative; z-index: 1; border: 0; background: none; padding: 0 2px; display: flex; flex-direction: column; align-items: center; cursor: pointer; border-radius: 8px; }
  .gl { height: 46px; display: flex; align-items: flex-end; transition: opacity 0.2s; }
  .col.on .gl { opacity: 0.4; }
  .gl :global(.gr) { fill: #c3cad0; } .gl :global(.co) { fill: var(--rose); } .gl :global(.bl) { fill: var(--blue); }
  .gl :global(.bs) { fill: var(--blue-soft); } .gl :global(.ink) { fill: var(--ink-2); }
  .gl :global(.hd) { fill: var(--surface); stroke: #c3cad0; stroke-width: 1.2; }
  .gl :global(.ln) { stroke: #999ea4; stroke-width: 1.4; fill: none; } .gl :global(.ln.d) { stroke-dasharray: 2 3; }
  .gl :global(.lc), .gl :global(.lb), .gl :global(.li), .gl :global(.lg) { stroke-width: 2; fill: none; }
  .gl :global(.lc) { stroke: var(--rose); } .gl :global(.lb) { stroke: var(--blue); } .gl :global(.li) { stroke: var(--ink-2); } .gl :global(.lg) { stroke: #c3cad0; }
  .gl :global(.lbs) { stroke: var(--blue-soft); stroke-width: 1.4; fill: none; }
  .nm { height: 54px; padding-top: 6px; box-sizing: border-box; font-family: var(--serif); font-size: 13px; letter-spacing: -0.005em; line-height: 1.2; color: var(--ink-2); text-align: center; }
  .drop { position: relative; display: block; width: 100%; height: calc(var(--s) * 25.5 + 20px); }
  .drop i { position: absolute; top: 0; left: 50%; width: 14px; margin-left: -7px; height: calc(var(--v) * var(--s)); background: #c2c9d2; border-radius: 0 0 4px 4px; transition: background 0.25s; }
  .drop em { position: absolute; left: 50%; transform: translateX(-50%); padding: 0 4px; background: var(--bg); top: calc(var(--v) * var(--s) + 4px); font-style: normal; font-family: var(--mono); font-size: 11px; color: var(--muted); }
  .col.on .nm { color: var(--ink); text-decoration: line-through; text-decoration-color: var(--rose); text-decoration-thickness: 1.5px; }
  .col.on .drop i { background: var(--rose); }
  .col.on .drop em { color: var(--rose-ink); font-weight: 500; }
  .col:hover .nm { color: var(--ink); }
  .ref { position: absolute; left: 96px; right: 0; top: var(--top); border-top: 1.6px solid var(--blue); pointer-events: none; }
  .ref.un { top: calc(var(--top) + var(--v) * var(--s)); border-top: 1.2px dashed #999ea4; }
  .ref span { position: absolute; right: calc(100% + 10px); top: -8px; width: 86px; font-family: var(--mono); font-size: 10.5px; line-height: 1.4; color: var(--muted); }
  .ref.full span { color: var(--blue); } .ref b { display: block; font-weight: 500; }


  .ft { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px 40px; border-top: 1px solid var(--line); padding-top: 14px; }
  .note { margin: 0; max-width: 560px; font-size: 15px; line-height: 1.4; font-style: italic; color: var(--ink-2); min-height: 4.2em; }
  .note b { font-weight: 600; font-style: normal; }
  dl { margin: 0; display: flex; gap: 28px; flex: none; }
  dt { font-family: var(--serif); font-size: 13px; color: var(--muted); font-variant-numeric: lining-nums; }
  dd { margin: 3px 0 0; font-family: var(--mono); font-size: 15px; line-height: 1.2; color: var(--ink); }
  dd span { font-family: var(--mono); font-size: 11px; color: var(--rose-ink); } dd span.up { color: var(--blue); }

  /* on a phone the pieces are read down the page and their bars grow to the right */
  @container (max-width: 859px) {
    .stage { padding: 14px 12px; }
    .h { font-size: 22px; } .sub { font-size: 14px; }
    .board { grid-template-columns: 1fr; gap: 12px; padding: 0; --s: calc((100% - 46px) / 25) !important; margin-top: 14px; }
    .cols { grid-template-columns: 1fr; }
    .gl { display: none; }
    .col { flex-direction: row; align-items: center; min-height: 36px; padding: 0; width: 100%; }
    .nm { flex: 0 0 160px; height: auto; padding: 0 8px 0 0; text-align: left; font-size: 14px; white-space: nowrap; }
    .drop { flex: 1; width: auto; height: 18px; border-left: 1.6px solid var(--blue); }
    .drop i { left: 0; margin: 0; top: 4px; height: 10px; width: calc(var(--v) * var(--s)); border-radius: 0 4px 4px 0; }
    .drop em { left: calc(var(--v) * var(--s) + 6px); right: auto; top: 1px; transform: none; padding: 0; background: none; }
    .ref { display: none; }
    .ft { flex-direction: column; margin-top: 12px; }
    .note { font-size: 14px; min-height: 5.6em; }
    dl { gap: 18px; }
  }
</style>
