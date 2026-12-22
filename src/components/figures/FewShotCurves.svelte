<script>
  // Validation AUROC while training, by number of training patients (Fig. 4.3 of the bachelor's thesis, digitised).
  import { AUROC } from '../../data/mri.js';
  const SIZES = [1, 8, 16, 91], E = 170;
  const PANELS = [{ key: 'pixel', title: 'Pixel level', sub: 'Is this pixel part of a tumour?' }, { key: 'image', title: 'Slice level', sub: 'Does this slice contain a tumour?' }];
  let k = $state(8), ep = $state(100);
  let full = $state(0);
  const two = $derived(full >= 620);
  const w = $derived(two ? (full - 28) / 2 : full);
  const H = 230, M = { l: 30, r: 28, t: 12, b: 30 };
  const X = (e) => M.l + ((e - 1) / (E - 1)) * (w - M.l - M.r);
  const Y = (v) => M.t + ((1 - v) / 0.7) * (H - M.t - M.b);
  const path = (a) => a.map((v, i) => `${i ? 'L' : 'M'}${X(i + 1).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
  // the labels at the end of the lines, kept 13 px apart
  function ends(key) {
    const l = SIZES.map((s) => ({ s, e: AUROC[s][key].length, y: Y(AUROC[s][key].at(-1)) })).sort((a, b) => a.y - b.y);
    for (let i = 1; i < l.length; i++) if (l[i].e === l[i - 1].e) l[i].y = Math.max(l[i].y, l[i - 1].y + 13);
    return l;
  }
  const move = (e) => {
    const t = e.currentTarget;
    if (e.type === 'pointerdown') t.setPointerCapture(e.pointerId);
    else if (e.pointerType !== 'mouse' && !t.hasPointerCapture(e.pointerId)) return;
    ep = Math.max(1, Math.min(E, Math.round(1 + ((e.clientX - t.getBoundingClientRect().left - M.l) / (w - M.l - M.r)) * (E - 1))));
  };
  const key = (e) => {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
    if (d) { e.preventDefault(); ep = Math.max(1, Math.min(E, ep + d)); }
  };
</script>

<div class="fc">
  <span class="cap">Patients used for training</span>
  <div class="seg" role="group" aria-label="Patients used for training">{#each SIZES as s}<button aria-pressed={k === s} onclick={() => (k = s)}>{s}</button>{/each}</div>
  <div class="panels" class:two bind:clientWidth={full}>
    {#if full}
      {#each PANELS as p}
        {@const v = AUROC[k][p.key][ep - 1]}
        <div>
          <p class="hd"><b>{p.title}</b> <span>{p.sub}</span></p>
          <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
          <svg width={w} height={H} role="slider" tabindex="0" aria-label="{p.title} AUROC: training epoch" aria-valuemin="1" aria-valuemax={E} aria-valuenow={ep} aria-valuetext="epoch {ep}: {v?.toFixed(2) ?? 'training had stopped'}"
            onpointerdown={move} onpointermove={move} onkeydown={key}>
            {#each [0.4, 0.6, 0.8, 1] as g}<line x1={M.l} x2={w - M.r} y1={Y(g)} y2={Y(g)} class="grid" /><text x={M.l - 6} y={Y(g) + 4} text-anchor="end">{g}</text>{/each}
            <line x1={M.l} x2={w - M.r} y1={Y(0.5)} y2={Y(0.5)} class="chance" /><text x={w - M.r} y={Y(0.5) + 13} text-anchor="end">chance</text>
            <text x={M.l} y={H - 4}>epoch 1</text><text x={w - M.r} y={H - 4} text-anchor="end">{E}</text>
            {#each SIZES as s}{#if s !== k}<path d={path(AUROC[s][p.key])} class="other" />{/if}{/each}
            <path d={path(AUROC[k][p.key])} class="cur" />
            {#each ends(p.key) as l}<text x={X(l.e) + 6} y={l.y + 4} class:on={l.s === k}>{l.s}</text>{/each}
            <line x1={X(ep)} x2={X(ep)} y1={M.t - 4} y2={H - M.b} class="cut" />
            {#if v != null}<circle cx={X(ep)} cy={Y(v)} r="5" class="dot" />{/if}
          </svg>
        </div>
      {/each}
    {/if}
  </div>
  <p class="read" aria-live="off">Epoch {ep}, {k} {k === 1 ? 'patient' : 'patients'}:
    {#if AUROC[k].pixel[ep - 1] != null}pixel <b>{AUROC[k].pixel[ep - 1].toFixed(2)}</b>, slice <b>{AUROC[k].image[ep - 1].toFixed(2)}</b>{:else}training had already stopped{/if}</p>
</div>

<style>
  .cap, .read, .hd { font-family: var(--serif); font-size: 13.5px; line-height: 1.4; color: var(--muted); font-variant-numeric: lining-nums; }
  .cap { display: block; margin-bottom: 6px; }
  .seg button { font-size: 14px; min-height: 38px; min-width: 44px; }
  .panels { display: grid; gap: 20px 28px; margin-top: 18px; } .panels.two { grid-template-columns: 1fr 1fr; }
  .hd { margin: 0 0 4px; } .hd b { font-weight: 500; color: var(--ink); }
  svg { display: block; touch-action: pan-y; cursor: ew-resize; }
  text { font-family: var(--mono); font-size: 10.5px; fill: var(--muted); } text.on { fill: var(--blue); font-weight: 500; }
  .grid { stroke: var(--line-soft); } .chance { stroke: var(--line); stroke-dasharray: 2 4; }
  .other { fill: none; stroke: #c2c9d2; stroke-width: 1.3; }
  .cur { fill: none; stroke: var(--blue); stroke-width: 2.2; }
  .cut { stroke: var(--ink); stroke-width: 1; stroke-dasharray: 3 3; }
  .dot { fill: var(--ink); stroke: #ffffff; stroke-width: 2; }
  .read { margin: 12px 0 0; font-size: 12px; } .read b { font-weight: 500; color: var(--ink); }
</style>
