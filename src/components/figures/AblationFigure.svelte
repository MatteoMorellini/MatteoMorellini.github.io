<script>
  // Real: Table 3 of the paper. Test worst-group accuracy averaged over nine backbones.
  import { ABLATIONS, ABLATION_FULL } from '../../data/wefix.js';

  const STAGES = ['Naming', 'Locating', 'Removing'];
  const COLS = ['Waterbirds', 'CelebA', 'UrbanCars', 'Average'];
  // terms of the score S_c that map to a row of the table
  const TERM = { gamma: 'Without strength γ', read: 'Without the read term', write: 'Without the write term', gates: 'Without semantic gates' };
  let sel = $state('Without semantic gates');
  let hoverName = $state(null);
  const shown = $derived(ABLATIONS.find((a) => a.name === (hoverName ?? sel)));
  const off = (t) => (hoverName ?? sel) === TERM[t] || (t !== 'gamma' && (hoverName ?? sel) === 'Strength γ only');
  const X = (v) => (v / 90) * 100;
  let pipe;
  // on narrow screens the options scroll sideways: keep the selected one in view
  $effect(() => {
    sel;
    if (!pipe || pipe.scrollWidth <= pipe.clientWidth) return;
    const b = pipe.querySelector('.opt.on');
    if (!b) return;
    const left = b.getBoundingClientRect().left - pipe.getBoundingClientRect().left + pipe.scrollLeft - 12;
    pipe.scrollTo({ left, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  const f1 = (v) => v.toFixed(1);
  const sgn = (d) => (d >= 0 ? '+' : '−') + Math.abs(d).toFixed(1);
  // Removing stage, schematic: three heads of six components each. Coral dots mark the components that
  // carry the shortcut (the ones WεFix selects). Illustrative layout.
  const SEL = [[1, 4], [2], [0, 3, 5]];
  const RAND = [[0, 5], [3], [1, 2, 4]];
  const mode = $derived(
    shown.name === 'Whole heads' ? 'whole' : shown.name === 'Random components' ? 'random' : shown.name === 'Zero ablation' ? 'zero' : 'wefix'
  );
  const reset = (h, c) => mode === 'whole' ? h === 2 : mode === 'random' ? RAND[h].includes(c) : SEL[h].includes(c);
  const MODE_TXT = {
    wefix: 'WεFix resets the selected components to their mean.',
    whole: 'Whole heads: as many dimensions, but whole heads, which can also carry class evidence.',
    random: 'Random components: the right heads, the wrong components.',
    zero: 'Zero ablation: the same components, set to zero instead of their mean.',
  };
</script>

<div class="ab">
  <div class="pipe" bind:this={pipe}>
    {#each STAGES as st, si}
      <div class="stage">
        <span class="label sn"><span class="num">{si + 1}</span> {st}</span>
        <div class="opts">
          {#each ABLATIONS.filter((a) => a.stage === st) as a}
            <button class="opt" class:on={sel === a.name} onclick={() => (sel = a.name)}
              onpointerenter={() => (hoverName = a.name)} onpointerleave={() => (hoverName = null)}>
              {a.name}
              <span class="dl num">{sgn(a.v[3] - ABLATION_FULL[3])}</span>
            </button>
          {/each}
        </div>
      </div>
    {/each}
  </div>

  <div class="formula" aria-label="Component score">
    <span class="lhs">S<sub>c</sub> =</span>
    <button class="term" class:off={off('gamma')} onclick={() => (sel = TERM.gamma)}><span class="tx">γ<sub>c</sub></span><span class="tl">strength</span></button>
    <span class="op">·</span>
    <button class="term" class:off={off('read')} onclick={() => (sel = TERM.read)}><span class="tx">α<sup>read</sup><sub>c</sub></span><span class="tl">reads the attribute</span></button>
    <button class="term g" class:off={off('read') || off('gates')} onclick={() => (sel = TERM.gates)}><span class="tx">g(r<sub>c</sub>)</span><span class="tl">gate</span></button>
    <span class="op">·</span>
    <button class="term" class:off={off('write')} onclick={() => (sel = TERM.write)}><span class="tx">α<sup>write</sup><sub>c</sub></span><span class="tl">writes the decision</span></button>
    <button class="term g" class:off={off('write') || off('gates')} onclick={() => (sel = TERM.gates)}><span class="tx">g(w<sub>c</sub>)</span><span class="tl">gate</span></button>
  </div>

  <div class="rm" aria-label="Removing stage, schematic">
    <span class="label rml">Removing · schematic</span>
    <svg viewBox="0 0 300 74" role="img" aria-label={MODE_TXT[mode]}>
      {#each [0, 1, 2] as h}
        <g transform="translate({8 + h * 100} 14)">
          <rect width="84" height="46" rx="7" class="hd" />
          {#each Array(6) as _, c}
            {@const r = reset(h, c)}
            <rect x={8 + c * 12.4} y="8" width="8" height="30" rx="2" class="cp" class:mean={r && mode !== 'zero'} class:zero={r && mode === 'zero'} />
            {#if SEL[h].includes(c)}<circle cx={12 + c * 12.4} cy="-5" r="2.6" class="sc" />{/if}
          {/each}
        </g>
      {/each}
    </svg>
    <span class="rmt">{MODE_TXT[mode]}</span>
  </div>

  <div class="bars">
    {#each COLS as c, i}
      {@const v = shown.v[i]}
      {@const f = ABLATION_FULL[i]}
      <div class="row" class:avg={i === 3}>
        <span class="rl">{c}</span>
        <div class="track">
          <div class="fill" style:width="{X(v)}%"></div>
          <div class="lost" style:left="{X(Math.min(v, f))}%" style:width="{X(Math.abs(f - v))}%" class:gain={v > f}></div>
          <div class="full" style:left="{X(f)}%"><span class="label">{f1(f)}</span></div>
        </div>
        <span class="rv num">{v.toFixed(1)}<span class="d" class:gain={v >= f}>{sgn(v - f)}</span></span>
      </div>
    {/each}
  </div>

  <p class="why"><b>{shown.name}.</b> {shown.why} <span class="acc">Average accuracy {f1(shown.v[4])}% (full method {f1(ABLATION_FULL[4])}%).</span></p>
</div>

<style>
  .pipe { display: grid; grid-template-columns: 1fr 1.25fr 1fr; gap: 12px; }
  .stage { background: var(--bg); border-radius: 12px; padding: 12px 12px 10px; position: relative; }
  .stage:not(:last-child)::after { content: '→'; position: absolute; right: -11px; top: 10px; color: var(--faint); font-size: 13px; }
  .sn { display: block; font-size: 10px; margin-bottom: 8px; color: var(--ink); }
  .sn .num { color: var(--coral-ink); margin-right: 4px; }
  .opts { display: flex; flex-direction: column; gap: 2px; }
  .opt { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; border: 0; background: none; padding: 5px 8px; border-radius: 7px; text-align: left; font-family: var(--serif); font-size: 14.5px; color: var(--ink-2); min-height: 30px; }
  .opt:hover { background: var(--surface); }
  .opt.on { background: var(--ink); color: #fff; }
  .dl { font-family: var(--mono); font-size: 11px; color: var(--coral-ink); }
  .opt.on .dl { color: var(--coral-wash); }
  .formula { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: center; gap: 4px 6px; margin: 30px 0 34px; font-family: var(--serif); font-style: italic; font-size: 26px; color: var(--ink); }
  .lhs { padding-top: 4px; margin-right: 6px; }
  .op { padding-top: 4px; color: var(--faint); }
  .term { position: relative; display: inline-flex; flex-direction: column; align-items: center; border: 0; background: none; padding: 4px 6px; border-radius: 8px; font: inherit; color: inherit; transition: color 0.2s, background 0.2s; }
  .term:hover { background: var(--wash); }
  .term.g { color: var(--blue); }
  .term.off { color: var(--faint); }
  .tx { white-space: nowrap; }
  .tx sub, .tx sup { font-size: 60%; }
  .term.off .tx { text-decoration: line-through; text-decoration-color: var(--coral); text-decoration-thickness: 2px; }
  .tl { font-family: var(--mono); font-style: normal; font-size: 9.5px; letter-spacing: 0.04em; text-transform: uppercase; color: var(--muted); margin-top: 4px; white-space: nowrap; text-decoration: none; }
  .ab { display: flex; flex-direction: column; }
  .rm { display: grid; grid-template-columns: auto minmax(0, 340px) 1fr; align-items: center; gap: 6px 18px; margin: -10px 0 26px; padding: 10px 14px; background: var(--bg); border-radius: 12px; }
  .rml { font-size: 10px; color: var(--ink); }
  .rm svg { width: 100%; display: block; }
  .hd { fill: var(--surface); stroke: var(--line); }
  .cp { fill: var(--blue-soft); transition: fill 0.35s, stroke 0.35s; }
  .cp.mean { fill: #b8b2a7; }
  .cp.zero { fill: var(--surface); stroke: var(--faint); stroke-dasharray: 2 2; }
  .sc { fill: var(--coral); }
  .rmt { font-size: 14px; line-height: 1.4; color: var(--ink-2); }
  .bars { display: flex; flex-direction: column; gap: 12px; }
  .row { display: grid; grid-template-columns: 110px 1fr 110px; gap: 16px; align-items: center; }
  .row.avg { margin-top: 6px; padding-top: 14px; border-top: 1px solid var(--line-soft); }
  .rl { font-family: var(--serif); font-size: 15px; color: var(--ink); }
  .avg .rl { font-weight: 600; }
  .track { position: relative; height: 16px; background: var(--line-soft); border-radius: 0 8px 8px 0; }
  .fill { position: absolute; left: 0; top: 0; bottom: 0; background: #a39d93; border-radius: 0 8px 8px 0; transition: width 0.5s cubic-bezier(0.3, 0.7, 0.2, 1); }
  .avg .fill { background: var(--ink-2); }
  .lost { position: absolute; top: 0; bottom: 0; background: repeating-linear-gradient(135deg, var(--coral-wash) 0 4px, transparent 4px 7px); border-top: 1px solid var(--coral); border-bottom: 1px solid var(--coral); transition: left 0.5s cubic-bezier(0.3, 0.7, 0.2, 1), width 0.5s cubic-bezier(0.3, 0.7, 0.2, 1); }
  .lost.gain { background: var(--blue-wash); border-color: var(--blue-soft); }
  .full { position: absolute; top: -6px; bottom: -6px; border-left: 2px solid var(--blue); }
  .full .label { position: absolute; top: -14px; left: -10px; font-size: 9px; color: var(--blue); }
  .rv { font-family: var(--mono); font-size: 14px; display: flex; gap: 8px; align-items: baseline; }
  .d { font-size: 11.5px; color: var(--coral-ink); }
  .d.gain { color: var(--blue); }
  .why { margin: 22px 0 0; font-size: 15.5px; line-height: 1.5; color: var(--ink-2); min-height: 4.5em; }
  .acc { color: var(--muted); }
  @media (max-width: 760px) {
    .formula { order: -2; font-size: 19px; margin: 0 0 18px; }
    .rm { order: -1; }
    .tl { font-size: 8px; }
    .pipe { display: flex; overflow-x: auto; gap: 8px; margin: 0 -4px 14px; padding: 0 4px 6px; scroll-snap-type: x proximity; }
    .stage { flex: none; padding: 8px 8px 6px; scroll-snap-align: start; }
    .stage::after { display: none; }
    .opts { flex-direction: row; gap: 4px; }
    .opt { white-space: nowrap; background: var(--surface); }
    .rm { grid-template-columns: 1fr; margin: 0 0 18px; }
    .row { grid-template-columns: 1fr; gap: 4px; }
    .full .label { top: auto; bottom: -15px; }
    .row { margin-bottom: 8px; }
    .rv { font-size: 12px; }
  }
</style>
