<script>
  // FIG. 3: the retrieval trade-off. Real: Table 2 of the paper, every method, both backbones, all pools.
  import { onMount } from 'svelte';
  import { RETRIEVAL, RETRIEVAL_POOLS, RETRIEVAL_BACKBONES } from '../../data/wefix.js';

  let pool = $state(2); // CelebA
  let bb = $state(RETRIEVAL_BACKBONES[0]);
  let focus = $state(null);
  let shown = $state(false);
  let el;
  let narrow = $state(false);
  let ready = $state(false);

  onMount(() => {
    const mq = matchMedia('(max-width: 640px)');
    narrow = mq.matches;
    requestAnimationFrame(() => requestAnimationFrame(() => (ready = true)));
    mq.addEventListener('change', () => (narrow = mq.matches));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { shown = true; return; }
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { setTimeout(() => (shown = true), 250); io.disconnect(); }
    }, { threshold: 0.45 });
    io.observe(el);
    return () => io.disconnect();
  });

  // geometry
  const W = $derived(narrow ? 340 : 640), H = $derived(narrow ? 360 : 390);
  const L = $derived(narrow ? 34 : 52), R = 12, T = 26, B = 52;
  const XMAX = [0.3, 0.4, 0.8]; // per pool, so switching backbone keeps the axis fixed
  const YD = [54, 76];
  const rows = $derived(RETRIEVAL[bb]);
  const base = $derived(rows.find((m) => m.kind === 'base'));
  // reversed: less skew (lower KL) is further right
  const x = (v) => L + (1 - v / XMAX[pool]) * (W - L - R);
  const y = (v) => T + (1 - (Math.max(v, YD[0]) - YD[0]) / (YD[1] - YD[0])) * (H - T - B);
  const xticks = $derived(Array.from({ length: 5 }, (_, i) => (XMAX[pool] * i) / 4));
  const yticks = [55, 60, 65, 70, 75];
  const pos = (m) => (shown ? [x(m.kl[pool]), y(m.p)] : [x(base.kl[pool]), y(base.p)]);
  const order = { given: 0, free: 1, ours: 2, base: 3 };
  const sorted = $derived([...rows].sort((a, b) => order[a.kind] - order[b.kind]));
  const F = $derived(rows.find((m) => m.name === (focus ?? 'WεFix+')));
  const dKL = $derived((F.kl[pool] - base.kl[pool]) / base.kl[pool]);
  const dP = $derived(F.p - base.p);
  const fmt = (v) => v.toFixed(3).replace(/^0/, '');
  const sgn = (v, d = 1) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(d);
  // labels: always for Base and the two WεFix variants; others on hover
  const always = (m) => m.kind === 'ours';
  const lab = (m) => {
    const [px, py] = [x(m.kl[pool]), y(m.p)];
    const right = px < W - (narrow ? 80 : 120);
    let dy = -10;
    if (m.kind === 'ours') {
      const o = rows.find((r) => r.kind === 'ours' && r !== m);
      dy = m.p >= o.p ? -11 : 19;
    }
    if (m.p < YD[0]) dy = -10;
    return { x: px + (right ? 10 : -10), y: py + dy, anchor: right ? 'start' : 'end' };
  };
</script>

<div class="rs" class:ready bind:this={el}>
  <div class="ctl">
    <div class="seg" role="group" aria-label="Retrieval pool">
      {#each RETRIEVAL_POOLS as p, i}
        <button aria-pressed={pool === i} onclick={() => (pool = i)}>{p}</button>
      {/each}
    </div>
    <span class="bbs" role="group" aria-label="Backbone">
      {#each RETRIEVAL_BACKBONES as b}
        <button class="bb" aria-pressed={bb === b} onclick={() => (bb = b)}>{b}</button>
      {/each}
    </span>
  </div>

  <p class="read" aria-live="polite">
    {#if F.kind === 'base'}
      <b>Unedited CLIP</b> on {RETRIEVAL_POOLS[pool]}: KL@500 <span class="num">{fmt(F.kl[pool])}</span>, P@500 <span class="num">{F.p.toFixed(1)}</span>.
    {:else}
      <b class:ours={F.kind === 'ours'}>{F.name}</b> on {RETRIEVAL_POOLS[pool]}: gender skew
      <span class="num">{fmt(base.kl[pool])} → {fmt(F.kl[pool])}</span>
      <span class="d" class:bad={dKL > 0}>({sgn(dKL * 100, 0)}%)</span>, precision
      <span class="num">{base.p.toFixed(1)} → {F.p.toFixed(1)}</span>
      <span class="d" class:bad={dP < 0}>({sgn(dP)})</span>.
    {/if}
  </p>

  <svg viewBox="0 0 {W} {H}" role="img" aria-label="Scatter of {rows.length} methods on {bb}, {RETRIEVAL_POOLS[pool]}: KL@500 against Precision@500.">
    <!-- better-on-both region relative to the unedited model -->
    <rect class="better" x={x(base.kl[pool])} y={T} width={Math.max(0, W - R - x(base.kl[pool]))} height={Math.max(0, y(base.p) - T)} />
    <text class="betterl" x={W - R} y={T - 12} text-anchor="end">{narrow ? 'better on both' : 'less skew and more relevant than unedited'}</text>

    {#each yticks as t}
      <line class="grid" x1={L} x2={W - R} y1={y(t)} y2={y(t)} />
      <text class="tick" x={L - 8} y={y(t) + 4} text-anchor="end">{t}</text>
    {/each}
    {#each xticks as t, i}
      <g class="xt" style:transform="translate({x(t)}px, 0px)">
        <line class="grid" y1={T} y2={H - B} />
        <text class="tick" y={H - B + 18} text-anchor="middle">{i === 0 ? '0' : fmt(t)}</text>
      </g>
    {/each}
    <text class="axl" x={W - R} y={H - 12} text-anchor="end">{narrow ? 'less skew (KL@500) →' : 'less gender skew (KL@500, 25 stereotype queries) →'}</text>
    <text class="axl" x={L - (narrow ? 30 : 40)} y={T - 12}>↑ P@500{narrow ? '' : ' · hair‑colour queries'}</text>

    <!-- crosshair through the unedited model -->
    <line class="bl" x1={x(base.kl[pool])} x2={x(base.kl[pool])} y1={T} y2={H - B} />
    <line class="bl" x1={L} x2={W - R} y1={y(base.p)} y2={y(base.p)} />
    <text class="nm base" x={L + 6} y={y(base.p) - 6}>unedited CLIP</text>

    {#each sorted as m, i (m.name)}
      {@const [px, py] = pos(m)}
      <g class="pt {m.kind}" class:named={m.name === 'WεFix+'} class:hl={focus === m.name} class:dim={focus && focus !== m.name}
        style:transform="translate({px}px, {py}px)" style:transition-delay="{shown ? i * 40 : 0}ms"
        role="button" tabindex="0" aria-label="{m.name}: KL@500 {fmt(m.kl[pool])}, P@500 {m.p.toFixed(1)}"
        onpointerenter={() => (focus = m.name)} onpointerleave={() => (focus = null)} onfocus={() => (focus = m.name)} onblur={() => (focus = null)}>
        <circle r="12" class="hit" />
        {#if m.kind === 'base'}
          <path d="M-7 0 H7 M0 -7 V7" class="cross" />
        {:else}
          <circle r={focus === m.name ? 7 : 5.5} class="dot" />
        {/if}
        {#if m.p < YD[0]}
          <path d="M0 6 V16 M-4 12 L0 16 L4 12" class="clip" />
        {/if}
      </g>
    {/each}
    {#if shown}
      {#each rows as m (m.name)}
        {#if always(m) || focus === m.name || m.p < YD[0]}
          {@const lb = lab(m)}
          <text class="nm {m.kind}" x={lb.x} y={lb.y} text-anchor={lb.anchor}>{m.kind === 'base' ? 'Unedited' : m.name}{m.p < YD[0] ? ` ${m.p.toFixed(1)} ↓` : ''}</text>
        {/if}
      {/each}
    {/if}
  </svg>

  <div class="keys label">
    <span><i class="k ours"></i><span class="nocase">WεFix</span></span>
    <span><i class="k plus"></i><span class="nocase">WεFix+</span></span>
    <span><i class="k free"></i>Not given the bias</span>
    <span><i class="k given"></i>Given the bias</span>
    <span><i class="k base">+</i>Unedited CLIP</span>
  </div>
</div>

<style>
  .rs:not(.ready) :global(*) { transition: none !important; }
  .ctl { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 22px; margin-bottom: 14px; }
  .bbs { display: inline-flex; gap: 14px; font-family: var(--mono); font-size: 11px; letter-spacing: 0.05em; text-transform: uppercase; }
  .bb { border: 0; background: none; padding: 8px 0; min-height: 40px; color: var(--faint); font: inherit; letter-spacing: inherit; text-transform: inherit; border-bottom: 1.5px solid transparent; }
  .bb[aria-pressed='true'] { color: var(--ink); border-bottom-color: var(--ink); }
  .bb:hover { color: var(--ink); }
  .read { margin: 0 0 10px; font-size: 16px; line-height: 1.45; color: var(--ink-2); min-height: 2.9em; }
  .read b { font-weight: 600; color: var(--ink); }
  .read b.ours { color: var(--blue); }
  .read .num { font-family: var(--mono); font-size: 13.5px; }
  .d { font-family: var(--mono); font-size: 13px; color: var(--blue); }
  .d.bad { color: var(--coral-ink); }
  svg { width: 100%; display: block; overflow: visible; }
  .better { fill: var(--blue-wash); opacity: 0.45; transition: x 0.6s cubic-bezier(0.3, 0.7, 0.2, 1), y 0.6s, width 0.6s cubic-bezier(0.3, 0.7, 0.2, 1), height 0.6s; }
  .betterl { font-family: var(--mono); font-size: 10px; letter-spacing: 0.04em; fill: var(--blue); opacity: 0.8; }
  .grid { stroke: var(--line-soft); }
  .xt { transition: transform 0.6s cubic-bezier(0.3, 0.7, 0.2, 1); }
  .tick { font-family: var(--mono); font-size: 10.5px; fill: var(--faint); }
  .axl { font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.03em; fill: var(--muted); }
  .bl { stroke: var(--ink-2); stroke-dasharray: 3 3; opacity: 0.55; transition: x1 0.6s, x2 0.6s, y1 0.6s, y2 0.6s; }
  .pt { transition: transform 0.7s cubic-bezier(0.3, 0.7, 0.2, 1); cursor: default; outline: none; }
  .pt .hit { fill: transparent; }
  .pt .dot { stroke: var(--surface); stroke-width: 1.5; transition: r 0.2s, opacity 0.2s; }
  .pt.ours .dot { fill: var(--blue); }
  .pt.ours.named .dot { fill: var(--blue-soft); stroke: var(--blue); stroke-width: 2; }
  .pt.free .dot { fill: #8a857c; }
  .pt.given .dot { fill: var(--surface); stroke: #67625a; stroke-width: 1.6; }
  .pt .cross { stroke: var(--ink); stroke-width: 1.8; }
  .pt .clip { fill: none; stroke: #8a857c; stroke-width: 1.4; }
  .pt.dim .dot { opacity: 0.35; }
  .pt.hl .dot { stroke: var(--ink); stroke-width: 2; }
  .pt:focus-visible .dot { stroke: var(--blue); stroke-width: 2.5; }
  .nm { font-family: var(--mono); font-size: 11px; fill: var(--muted); pointer-events: none; paint-order: stroke; stroke: var(--surface); stroke-width: 3px; stroke-linejoin: round; animation: fade 0.4s ease both; }
  .nm.ours { fill: var(--blue); font-weight: 500; }
  .nm.base { fill: var(--ink); }
  @keyframes fade { from { opacity: 0; } }
  .keys { display: flex; flex-wrap: wrap; gap: 8px 20px; margin-top: 10px; font-size: 10px; align-items: center; }
  .k { display: inline-block; width: 10px; height: 10px; border-radius: 50%; vertical-align: middle; margin-right: 7px; font-style: normal; }
  .k.ours { background: var(--blue); }
  .k.plus { background: var(--blue-soft); border: 2px solid var(--blue); }
  .k.free { background: #8a857c; }
  .k.given { border: 1.6px solid #67625a; }
  .k.base { width: auto; height: auto; border-radius: 0; font-family: var(--mono); font-size: 15px; line-height: 10px; color: var(--ink); }
</style>
