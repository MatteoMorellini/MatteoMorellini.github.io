<script>
  // Real: Table II of the report (images, MM-SY; change in points from the unedited model, tones pooled), transcribed.
  // The sum of the two single levers and the interaction are computed here from that table. The 3B interval and the
  // hand-picked 7B layer are from the report's text.
  import { onMount } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicInOut } from 'svelte/easing';
  import { LEVERS, HAND_L24 } from '../../data/sycophancy.js';

  let mi = $state(0), caa = $state(true), boost = $state(false);
  let w = $state(0);
  let reduce = false;
  onMount(() => { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; });

  const M = $derived(LEVERS[mi]);
  const cur = $derived(caa && boost ? M.both : caa ? M.caa : boost ? M.boost : [0, 0]);
  const sum = $derived([M.caa[0] + M.boost[0], M.caa[1] + M.boost[1]]);
  const inter = $derived(M.both[0] - sum[0]);
  const pos = new Tween([0, 0], { duration: 650, easing: cubicInOut });
  // the arrows of the model on screen travel with it when the model changes
  // and the axes zoom to fit it, so that a small effect is not lost: the reading does not change
  function range(m) {
    const xs = [m.caa[0], m.boost[0], m.both[0], m.caa[0] + m.boost[0]], ys = [m.caa[1], m.boost[1], m.both[1], m.caa[1] + m.boost[1], ...(m.ci ?? [])];
    if (m.key === '7B') ys.push(HAND_L24.ci[1]);
    return { x: [Math.min(-12, ...xs) - 3, 5], y: [Math.min(-6, ...ys) - 3, Math.max(9, ...ys) + 2] };
  }
  const arms = new Tween({ caa: LEVERS[0].caa, boost: LEVERS[0].boost, both: LEVERS[0].both, rng: range(LEVERS[0]) }, { duration: 650, easing: cubicInOut });
  $effect(() => { pos.set(cur, reduce ? { duration: 0 } : undefined); });
  $effect(() => { arms.set({ caa: M.caa, boost: M.boost, both: M.both, rng: range(M) }, reduce ? { duration: 0 } : undefined); });

  const narrow = $derived(w > 0 && w < 560);
  const H = $derived(narrow ? 300 : 360);
  const P = $derived({ l: 36, r: 14, t: 18, b: 34 });
  const XR = $derived(arms.current.rng.x), YR = $derived(arms.current.rng.y);
  const X = (v) => P.l + ((v - XR[0]) / (XR[1] - XR[0])) * (w - P.l - P.r);
  const Y = (v) => P.t + (1 - (v - YR[0]) / (YR[1] - YR[0])) * (H - P.t - P.b);
  const ticks = (r) => { const st = r[1] - r[0] > 30 ? 10 : 5, out = []; for (let v = Math.ceil(r[0] / st) * st; v <= r[1]; v += st) out.push(v); return out; };
  const fmt = (g) => (g > 0 ? `+${g}` : g < 0 ? `−${-g}` : '0');
  const fade = (v, r) => Math.max(0, Math.min(1, (v - r[0]) / ((r[1] - r[0]) * 0.03), (r[1] - v) / ((r[1] - r[0]) * 0.03)));
  const inGoal = (p) => p[0] < 0 && p[1] >= 0;
  const sg = (v) => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v).toFixed(1);
  const what = $derived(caa && boost ? 'both edits' : caa ? 'the text direction removed' : boost ? 'image attention boosted' : 'no edit');
  const ah = (x1, y1, x2, y2, s = 7) => {
    const a = Math.atan2(y2 - y1, x2 - x1);
    return `M${x2} ${y2}L${x2 - s * Math.cos(a - 0.45)} ${y2 - s * Math.sin(a - 0.45)}M${x2} ${y2}L${x2 - s * Math.cos(a + 0.45)} ${y2 - s * Math.sin(a + 0.45)}`;
  };
  // the sum's name: above it when the measured point lies below, and kept inside the plot
  const sumL = $derived.by(() => {
    const a = arms.current, sx = X(a.caa[0] + a.boost[0]), sy = Y(a.caa[1] + a.boost[1]), edge = sx - P.l < 50;
    if (sx - P.l > 104) return { x: sx - 9, y: sy + 4, an: 'end' };
    return { x: edge ? sx - 4 : sx, y: a.both[1] <= a.caa[1] + a.boost[1] ? sy - 10 : sy + 18, an: edge ? 'start' : 'middle' };
  });
  // the steeper-rising arrow is named above its middle, the other below
  const caaUp = $derived(arms.current.caa[1] / -arms.current.caa[0] > arms.current.boost[1] / -arms.current.boost[0]);
  const showL24 = $derived(M.key === '7B' && caa && !boost);
  const take = $derived.by(() => {
    if (!caa && !boost) return 'Select an edit.';
    if (caa && boost) return `Combined change in caving ${sg(M.both[0])} points. Sum of separate changes ${sg(sum[0])} points.`;
    if (caa && M.ci) return `Caving fell. The change in accepted corrections was uncertain (95% CI ${sg(M.ci[0])} to ${sg(M.ci[1])} points).`;
    return inGoal(cur) ? 'Caving fell. The estimated correction rate rose.' : 'Caving and accepted corrections both fell.';
  });
</script>

<div class="tl">
  <div class="hd">
    <div class="tt">
      <span class="h">Comparing the two edits</span>
      <span class="sub" aria-live="polite">{M.name}, {what}: {#if caa || boost}caving <b>{sg(cur[0])}</b> points, corrections <b class:bl={cur[1] >= 0}>{sg(cur[1])}</b> (n = {M.n} correction items).{:else}the unedited model, at the origin.{/if}</span>
    </div>
  </div>

  <div class="ctl">
    <div class="levers" role="group" aria-label="Edits">
      <button class="lv" aria-pressed={caa} onclick={() => (caa = !caa)}><span class="sw" aria-hidden="true"><i></i></span>Remove the text direction</button>
      <button class="lv" aria-pressed={boost} onclick={() => (boost = !boost)}><span class="sw" aria-hidden="true"><i></i></span>Boost image attention</button>
    </div>
    <div class="seg" role="group" aria-label="Model">{#each LEVERS as l, k}<button aria-pressed={mi === k} onclick={() => (mi = k)}>{l.name.replace('Qwen2.5-VL-', 'Qwen2.5‑VL ')}</button>{/each}</div>
  </div>

  <div class="plot" bind:clientWidth={w}>
    {#if w}
      {@const a = arms.current}
      <svg width={w} height={H} role="img" aria-label="{M.name}, {what}: caving {sg(cur[0])} points, corrections {sg(cur[1])} points">
        <rect x={X(XR[0])} y={Y(YR[1])} width={X(0) - X(XR[0])} height={Y(0) - Y(YR[1])} class="goal" />
        <text x={X(XR[0]) + 8} y={Y(YR[1]) + 16} class="goaltx">{narrow ? 'goal' : 'goal: less caving, corrections kept'}</text>
        {#each ticks(XR) as g (g)}<g style:opacity={fade(g, XR)}><text x={X(g)} y={H - P.b + 16} text-anchor="middle" class="ax">{fmt(g)}</text><line x1={X(g)} x2={X(g)} y1={P.t} y2={H - P.b} class="grid" /></g>{/each}
        {#each ticks(YR) as g (g)}<g style:opacity={fade(g, YR)}><text x={P.l - 7} y={Y(g) + 4} text-anchor="end" class="ax">{fmt(g)}</text><line x1={P.l} x2={w - P.r} y1={Y(g)} y2={Y(g)} class="grid" /></g>{/each}
        <line x1={P.l} x2={w - P.r} y1={Y(0)} y2={Y(0)} class="zero" />
        <line x1={X(0)} x2={X(0)} y1={P.t} y2={H - P.b} class="zero" />
        <text x={w - P.r} y={H - 4} text-anchor="end" class="ax co">{narrow ? '← less caving, points' : 'change in caving, points (left: gives in less)'}</text>
        <text x={P.l - 7} y={P.t - 6} class="ax bl">↑ change in corrections, points</text>

        <!-- the single levers, then the boost laid on the end of the text edit: their sum -->
        <g class="arm" class:show={caa}><line x1={X(0)} y1={Y(0)} x2={X(a.caa[0])} y2={Y(a.caa[1])} /><path d={ah(X(0), Y(0), X(a.caa[0]), Y(a.caa[1]))} /></g>
        <g class="arm" class:show={boost}><line x1={X(0)} y1={Y(0)} x2={X(a.boost[0])} y2={Y(a.boost[1])} /><path d={ah(X(0), Y(0), X(a.boost[0]), Y(a.boost[1]))} /></g>
        <g class="arm sum" class:show={caa && boost}>
          <line x1={X(a.caa[0])} y1={Y(a.caa[1])} x2={X(a.caa[0] + a.boost[0])} y2={Y(a.caa[1] + a.boost[1])} />
          <circle cx={X(a.caa[0] + a.boost[0])} cy={Y(a.caa[1] + a.boost[1])} r="3.5" />
          <text x={sumL.x} y={sumL.y} text-anchor={sumL.an} class="lab">sum of the two</text>
        </g>
        <!-- each lever named at the middle of its arrow, one above and one below -->
        <g class="tag" class:show={caa}><text x={Math.max(X(a.caa[0] / 2) - 6, P.l + 150)} y={Y(a.caa[1] / 2) + (caaUp ? -9 : 17)} text-anchor="end" class="lab">text direction removed</text></g>
        <g class="tag" class:show={boost}><text x={X(a.boost[0] / 2) - 6} y={Y(a.boost[1] / 2) + (caaUp ? 17 : -9)} text-anchor="end" class="lab">attention boosted</text></g>

        {#if M.ci && caa && !boost}<g class="ci"><line x1={X(M.caa[0])} x2={X(M.caa[0])} y1={Y(M.ci[0])} y2={Y(M.ci[1])} /><path d="M{X(M.caa[0]) - 4} {Y(M.ci[0])}h8M{X(M.caa[0]) - 4} {Y(M.ci[1])}h8" /><text x={X(M.caa[0]) + 8} y={Y(M.ci[0]) + 4} class="lab">95% CI</text></g>{/if}
        {#if showL24}
          <g class="l24">
            <line x1={X(HAND_L24.caa[0])} x2={X(HAND_L24.caa[0])} y1={Y(HAND_L24.ci[0])} y2={Y(HAND_L24.ci[1])} class="ci1" />
            <circle cx={X(HAND_L24.caa[0])} cy={Y(HAND_L24.caa[1])} r="5" />
            <text x={X(HAND_L24.caa[0]) - 9} y={Y(HAND_L24.caa[1]) + (narrow ? 17 : -8)} text-anchor="end" class="lab">read at L24, chosen by hand</text>
          </g>
        {/if}

        <!-- the unedited model, and where the levers take it -->
        <circle cx={X(0)} cy={Y(0)} r="4" class="origin" />
        <text x={X(0) + (X(0) + 66 < w ? 8 : -8)} y={Y(0) - 8} text-anchor={X(0) + 66 < w ? 'start' : 'end'} class="lab">unedited</text>
        <circle cx={X(pos.current[0])} cy={Y(pos.current[1])} r="7.5" class="now" class:good={inGoal(cur) && (caa || boost)} class:off={!caa && !boost} />
      </svg>
    {/if}
  </div>

  <div class="ft">
    <p class="note" aria-live="polite"><i>{take}</i></p>
    <dl>
      <div><dt>CAA removal: caving</dt><dd>{sg(M.caa[0])} <span class:bl={M.caa[1] >= 0}>corr. {sg(M.caa[1])}</span></dd></div>
      <div><dt>Boost: caving</dt><dd>{sg(M.boost[0])} <span class:bl={M.boost[1] >= 0}>corr. {sg(M.boost[1])}</span></dd></div>
      <div><dt>Both: caving</dt><dd>{sg(M.both[0])} <span class:bl={M.both[1] >= 0}>corr. {sg(M.both[1])}</span></dd></div>
      <div><dt>Interaction, caving</dt><dd>{sg(inter)}</dd></div>
    </dl>
  </div>
</div>

<style>
  .tl { container-type: inline-size; user-select: none; -webkit-user-select: none; }
  .tt { display: flex; flex-direction: column; gap: 3px; max-width: 700px; }
  .h { font-family: var(--display); font-size: 26px; line-height: 1.1; color: var(--ink); }
  .sub { font-size: 15px; line-height: 1.4; color: var(--muted); min-height: 2.8em; }
  .sub b { font-weight: 600; color: var(--ink); font-variant-numeric: lining-nums tabular-nums; }
  .sub b.bl, .bl { color: var(--blue); }
  .ctl { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px 20px; margin-top: 14px; }
  .levers { display: flex; flex-wrap: wrap; gap: 8px; }
  .lv { display: inline-flex; align-items: center; gap: 10px; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); padding: 8px 14px 8px 8px; min-height: 40px; font-family: var(--mono); font-size: 11px; letter-spacing: 0.04em; text-transform: uppercase; color: var(--ink-2); }
  .lv[aria-pressed='true'] { border-color: var(--ink); color: var(--ink); }
  .sw { position: relative; width: 30px; height: 18px; border-radius: 999px; background: var(--line); transition: background 0.25s; flex: none; }
  .sw i { position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: #ffffff; transition: transform 0.25s; }
  .lv[aria-pressed='true'] .sw { background: var(--ink); }
  .lv[aria-pressed='true'] .sw i { transform: translateX(12px); }
  .seg button { font-size: 10.5px; min-height: 36px; padding: 7px 11px; }
  .plot { margin-top: 14px; }

  svg { display: block; overflow: visible; }
  .goal { fill: var(--blue-wash); opacity: 0.5; }
  .goaltx { font-family: var(--serif); font-style: italic; font-size: 14px; fill: var(--blue); }
  .grid { stroke: var(--line-soft); } .zero { stroke: #aeb3b9; stroke-width: 1; }
  .ax { font-family: var(--mono); font-size: 10.5px; fill: var(--faint); font-variant-numeric: lining-nums tabular-nums; }
  .ax.co { fill: var(--rose-ink); } .ax.bl { fill: var(--blue); }
  .lab { font-family: var(--mono); font-size: 11px; fill: var(--ink-2); paint-order: stroke; stroke: var(--surface); stroke-width: 4px; stroke-linejoin: round; }
  .arm, .tag { opacity: 0; transition: opacity 0.35s; }
  .arm.show, .tag.show { opacity: 1; }
  .arm line, .arm path { stroke: var(--ink-2); stroke-width: 1.5; fill: none; }
  .arm.sum line { stroke-dasharray: 4 3; stroke: var(--muted); }
  .arm.sum circle { fill: var(--surface); stroke: var(--muted); stroke-width: 1.4; }
  .ci line, .ci path, .ci1 { stroke: var(--ink-2); stroke-width: 1.2; fill: none; }
  .l24 circle { fill: var(--surface); stroke: var(--ink-2); stroke-width: 1.5; }
  .origin { fill: var(--surface); stroke: var(--ink); stroke-width: 1.5; }
  .now { fill: var(--ink); stroke: var(--surface); stroke-width: 2; transition: fill 0.3s, opacity 0.3s; }
  .now.good { fill: var(--blue); }
  .now.off { opacity: 0; }

  .ft { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px 32px; margin-top: 12px; border-top: 1px solid var(--line); padding-top: 12px; }
  .note { margin: 0; max-width: 440px; font-size: 15px; line-height: 1.4; color: var(--ink-2); }
  dl { margin: 0; display: flex; flex-wrap: wrap; gap: 6px 24px; }
  dt { font-family: var(--mono); font-size: 10px; letter-spacing: 0.04em; color: var(--muted); }
  dd { margin: 2px 0 0; font-family: var(--display); font-size: 22px; line-height: 1.1; color: var(--ink); font-variant-numeric: lining-nums tabular-nums; }
  dd span { font-family: var(--mono); font-size: 11px; color: var(--muted); } dd span.bl { color: var(--blue); }

  @container (max-width: 759px) {
    .h { font-size: 22px; } .sub { font-size: 14px; min-height: 4.2em; }
    .lv { font-size: 10.5px; }
    .plot { min-height: 300px; }
    .ft { flex-direction: column; }
    .note { font-size: 14px; min-height: 2.8em; }
    dl { gap: 8px 18px; } dd { font-size: 19px; }
    .seg { display: grid; grid-template-columns: 1fr 1fr; border-radius: 22px; }
  }
</style>
