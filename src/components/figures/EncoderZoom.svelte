<script>
  // Zoom from CLIP's image encoder down to one read-write component.
  // Real: ViT-L/14 shape (24 layers, 16 heads, 1024-d stream, 64-d heads), the OV decomposition, that
  // WεFix analyses the heads of the last four layers, the example from Fig. 1 of the paper (layer 21,
  // head 11 reads "lake", writes "waterbird"), and the photos (Waterbirds images from Figs. 3 and 6).
  // Illustrative: singular values, matrix entries, attention weights and per-image read values.
  import { onMount } from 'svelte';
  import { cubicInOut } from 'svelte/easing';

  const BASE = import.meta.env.BASE_URL;
  const PHOTO = BASE + 'wefix/minority-1-photo.jpg'; // a landbird pasted on water (Fig. 3 of the paper)
  const LEVELS = ['Encoder', 'Layer 21', 'Head 11', 'OV circuit', 'One component'];
  const TEXT = [
    { h: 'CLIP ViT‑L/14 image encoder', sub: '24 layers read from and write to one shared residual stream. Click layer 21.' },
    { h: 'Layer 21', sub: '16 attention heads, then an MLP. Each adds its output back into the stream. Click head 11.' },
    { h: 'Head 11', sub: 'QK chooses where to look; OV chooses what to write. WεFix looks for shortcuts in what is written. Click OV.' },
    { h: 'The OV circuit, taken apart', sub: 'The singular value decomposition splits the OV matrix into 64 rank‑one parts. Drag the slider, or tap the coral bar.' },
  ];
  // fallback zoom origins (desktop), replaced by measured positions once a level has been shown
  const ORIGINS = ['65.6% 50.4%', '33.8% 46.5%', '53.8% 68.7%', '66.5% 62%'];
  const measured = {};
  let level = $state(0);
  let dir = $state(1);
  let hoverLayer = $state(null);
  let hoverHead = $state(null);
  let hoverComp = $state(null);
  let ablate = $state(false);
  let keep = $state(64);
  let narrow = $state(false);
  let stage;

  onMount(() => {
    const mq = matchMedia('(max-width: 640px)');
    const set = () => { narrow = mq.matches; for (const k in measured) delete measured[k]; };
    set();
    mq.addEventListener('change', set);
    requestAnimationFrame(() => measure(stage?.querySelector('.layer')));
    return () => mq.removeEventListener('change', set);
  });

  // where the clickable child of the shown level sits, in % of the stage
  function measure(layerEl) {
    const t = layerEl?.querySelector('.zt');
    if (!t || !stage) return;
    const s = stage.getBoundingClientRect(), r = t.getBoundingClientRect();
    measured[level] = `${(((r.left + r.width / 2 - s.left) / s.width) * 100).toFixed(1)}% ${(((r.top + r.height / 2 - s.top) / s.height) * 100).toFixed(1)}%`;
  }

  function go(l) {
    if (l === level || l < 0 || l > 4) return;
    dir = l > level ? 1 : -1;
    level = l;
    if (l !== 4) ablate = false;
  }
  const act = (fn) => (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } };
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // a level zooming in or out of the point where its child lives
  function zoom(node, { role }) {
    const d = dir;
    const parent = d > 0 ? level - 1 : level;
    node.style.transformOrigin = measured[parent] ?? (narrow ? '50% 60%' : ORIGINS[parent]);
    if (reduced) return { duration: 0 };
    const small = (role === 'in') === (d > 0);
    return {
      duration: 650,
      easing: cubicInOut,
      css: (t) => {
        const sc = small ? 0.22 + 0.78 * t : 1 + 3.5 * (1 - t);
        const o = role === 'in' ? Math.min(1, t * 1.6) : Math.max(0, t * 1.6 - 0.6);
        return `transform: scale(${sc}); opacity: ${o};`;
      },
    };
  }

  // --- level 0: encoder. Patches are 4 x 4 tiles of a real Waterbirds image.
  const LX = (i) => 168 + i * 17.5;
  const PY = (i) => 150 + i * 10.4; // narrow: layer i's bar

  // --- level 2: eight of the tokens, with illustrative attention that favours the water
  const TOKENS = [[0, 0], [0, 3], [1, 1], [1, 2], [3, 0], [3, 1], [3, 2], [3, 3]]; // [row, col] of the 4x4 patches
  const ATT = [0.05, 0.04, 0.08, 0.06, 0.2, 0.25, 0.18, 0.14];

  // --- level 3: a synthetic rank-64 matrix and its spectrum
  function rng(s) { return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296); }
  const r0 = rng(11);
  const comps = Array.from({ length: 64 }, (_, k) => ({
    s: 1.6 * Math.exp(-k / 14) + 0.12 + 0.05 * r0(),
    r: Array.from({ length: 16 }, () => r0() * 2 - 1),
    w: Array.from({ length: 16 }, () => r0() * 2 - 1),
  }));
  const TARGET = 6; // the component this example follows (illustrative rank)
  // cumulative reconstructions: CUM[k] is the sum of the top k+1 components
  const CUM = [];
  {
    let acc = Array.from({ length: 16 }, () => Array(16).fill(0));
    for (const c of comps) {
      acc = acc.map((row, i) => row.map((v, j) => v + c.s * c.w[i] * c.r[j]));
      CUM.push(acc);
    }
  }
  const mMax = Math.max(...CUM[63].flat().map(Math.abs));
  // neutral diverging scale: warm brown (negative) to ink (positive); coral is kept for the target component
  const div = (v, m) => {
    const t = Math.max(-1, Math.min(1, v / m));
    return t >= 0 ? `rgba(52,48,42,${0.06 + 0.86 * t})` : `rgba(168,128,78,${0.06 + 0.86 * -t})`;
  };
  const shown = $derived(comps[hoverComp ?? TARGET]);
  const matrix = $derived.by(() => {
    if (hoverComp !== null) {
      const c = comps[hoverComp];
      return { M: c.w.map((wv) => c.r.map((rv) => c.s * wv * rv)), m: mMax * 0.6, lbl: `component ${hoverComp + 1} alone` };
    }
    return { M: CUM[keep - 1], m: mMax, lbl: keep === 64 ? 'all 64 components: exact' : `top ${keep} component${keep > 1 ? 's' : ''}` };
  });

  // --- level 4: what the component reads on four kinds of image (illustrative values)
  const IMGS = [
    { l: 'Waterbird on water', img: 'wefix/thumb-waterbird-water.jpg', v: 0.92 },
    { l: 'Landbird on water', img: 'hero/warbler-harbour.jpg', v: 0.81, wrong: true },
    { l: 'Waterbird on land', img: 'hero/puffin-flowers.jpg', v: 0.18 },
    { l: 'Landbird on land', img: 'wefix/thumb-landbird-land.jpg', v: 0.11 },
  ];
  const MEAN = 0.34; // its mean over general-purpose images (illustrative)
</script>

<!-- shared arrowhead -->
<svg width="0" height="0" class="defs" aria-hidden="true">
  <defs>
    <marker id="ez-ah" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,1 L9,5 L0,9 z" fill="#45413a" />
    </marker>
  </defs>
</svg>

<div class="ez" class:narrow>
  <nav class="crumbs" aria-label="Zoom level">
    {#each LEVELS as l, i}
      {#if i > 0}<span class="sep">›</span>{/if}
      <button class:on={i === level} disabled={i > level + 1} onclick={() => go(i)}>{l}</button>
    {/each}
  </nav>

  <div class="stage" bind:this={stage}>
    {#key level}
      <div class="layer" in:zoom={{ role: 'in' }} out:zoom={{ role: 'out' }} onintroend={(e) => measure(e.currentTarget)}>
        {#if narrow && level < 4}
          <div class="nh">
            <span class="h">{TEXT[level].h}</span>
            <span class="sub">{TEXT[level].sub.replace('Click', 'Tap')}</span>
          </div>
        {/if}

        {#if level === 0}
          {#if !narrow}
            <svg viewBox="0 0 800 450" role="img" aria-label="CLIP image encoder: patches, 24 transformer layers on a residual stream, and the projection into the shared embedding space.">
              <text x="30" y="40" class="h">{TEXT[0].h}</text>
              <text x="30" y="62" class="sub">{TEXT[0].sub}</text>
              {#each [0, 1, 2, 3] as r}{#each [0, 1, 2, 3] as c}
                <svg x={30 + c * 27} y={173 + r * 27} width="25" height="25" viewBox="{c * 75} {r * 75} 75 75"><image href={PHOTO} width="300" height="300" /></svg>
              {/each}{/each}
              <text x="84" y="306" class="cap" text-anchor="middle">image patches</text>
              <line x1="140" y1="227" x2="598" y2="227" class="stream" />
              <text x="168" y="306" class="cap">residual stream →</text>
              <path d="M{LX(20) - 2} 160 V154 H{LX(23) + 15.5} V160" class="brk" />
              <text x={(LX(20) + LX(23) + 13.5) / 2} y="146" class="cap blue" text-anchor="middle">analysed by WεFix</text>
              {#each Array(24) as _, i}
                <g class="blk" class:target={i === 20} class:zt={i === 20} role={i === 20 ? 'button' : undefined} tabindex={i === 20 ? 0 : -1}
                  aria-label={i === 20 ? 'Zoom into layer 21' : undefined}
                  onpointerenter={() => (hoverLayer = i)} onpointerleave={() => (hoverLayer = null)}
                  onclick={() => i === 20 && go(1)} onkeydown={i === 20 ? act(() => go(1)) : undefined}>
                  <rect x={LX(i)} y="172" width="13.5" height="110" rx="3" />
                  {#if i === 20}<rect x={LX(i) - 4} y="168" width="21.5" height="118" rx="6" class="pulse" />{/if}
                </g>
              {/each}
              {#if hoverLayer !== null}
                <text x={LX(hoverLayer) + 7} y="300" class="tip" text-anchor="middle">Layer {hoverLayer + 1}</text>
              {/if}
              <rect x="606" y="207" width="30" height="40" rx="4" class="proj" />
              <text x="621" y="232" class="m" text-anchor="middle">P</text>
              <line x1="636" y1="227" x2="655" y2="227" class="arrow" />
              <circle cx="664" cy="227" r="7" class="emb" />
              <text x="664" y="300" class="cap" text-anchor="middle">image embedding</text>
              <text x="690" y="196" class="word">“waterbird”</text>
              <text x="690" y="268" class="word dim">“landbird”</text>
              <line x1="671" y1="222" x2="686" y2="202" class="arrow thin" />
              <line x1="671" y1="232" x2="686" y2="254" class="arrow thin" />
              <text x="690" y="216" class="cap">closer: wins</text>
              <text x="30" y="410" class="note">The class with the closer text embedding wins. A shortcut is any route by which the background, not the bird, moves this embedding.</text>
            </svg>
          {:else}
            <svg viewBox="0 0 400 520" role="img" aria-label="CLIP image encoder: patches, 24 layers stacked on a residual stream, and the projection into the embedding space.">
              {#each [0, 1, 2, 3] as r}{#each [0, 1, 2, 3] as c}
                <svg x={148 + c * 26.5} y={8 + r * 26.5} width="25" height="25" viewBox="{c * 75} {r * 75} 75 75"><image href={PHOTO} width="300" height="300" /></svg>
              {/each}{/each}
              <text x="140" y="60" class="cap" text-anchor="end">image patches</text>
              <line x1="200" y1="124" x2="200" y2="404" class="stream" />
              <text x="128" y="154" class="cap" text-anchor="end">layer 1</text>
              <text x="128" y={PY(23) + 7} class="cap" text-anchor="end">layer 24</text>
              {#each Array(24) as _, i}
                <g class="blk" class:target={i === 20} class:zt={i === 20} role={i === 20 ? 'button' : undefined} tabindex={i === 20 ? 0 : -1}
                  aria-label={i === 20 ? 'Zoom into layer 21' : undefined}
                  onclick={() => i === 20 && go(1)} onkeydown={i === 20 ? act(() => go(1)) : undefined}>
                  {#if i === 20}<rect x="130" y={PY(i) - 6} width="140" height="19" fill="transparent" />{/if}
                  <rect x="140" y={PY(i)} width="120" height="7.4" rx="2" />
                  {#if i === 20}<rect x="135" y={PY(i) - 3.5} width="130" height="14.4" rx="5" class="pulse" />{/if}
                </g>
              {/each}
              <text x="128" y={PY(20) + 7} class="cap coral" text-anchor="end">layer 21</text>
              <path d="M274 {PY(20)} H280 V{PY(23) + 7.4} H274" class="brk" />
              <text x="286" y={PY(21) + 2} class="cap blue">analysed</text>
              <text x="286" y={PY(21) + 15} class="cap blue">by WεFix</text>
              <rect x="186" y="414" width="28" height="26" rx="4" class="proj" />
              <text x="200" y="432" class="m" text-anchor="middle">P</text>
              <line x1="200" y1="440" x2="200" y2="458" class="arrow" />
              <circle cx="200" cy="468" r="7" class="emb" />
              <text x="186" y="472" class="cap" text-anchor="end">image embedding</text>
              <text x="222" y="462" class="word">“waterbird” · closer: wins</text>
              <text x="222" y="486" class="word dim">“landbird”</text>
            </svg>
          {/if}
        {:else if level === 1}
          {#if !narrow}
            <svg viewBox="0 0 800 450" role="img" aria-label="Layer 21: an attention sublayer with 16 heads and an MLP sublayer, each adding its output back to the residual stream.">
              <text x="30" y="40" class="h">{TEXT[1].h}</text>
              <text x="30" y="62" class="sub">{TEXT[1].sub}</text>
              <line x1="20" y1="370" x2="780" y2="370" class="stream" />
              <text x="24" y="400" class="cap">residual stream (1024‑d)</text>
              <path d="M120 370 V302" class="arrow" />
              <rect x="96" y="276" width="48" height="24" rx="4" class="ln" /><text x="120" y="292" class="m sm" text-anchor="middle">LN</text>
              <path d="M120 276 V252" class="arrow" />
              <rect x="140" y="92" width="400" height="158" rx="12" class="box" />
              <text x="156" y="114" class="lbl">Multi‑head attention</text>
              {#each Array(16) as _, h}
                {@const x = 156 + (h % 8) * 47}
                {@const y = 126 + Math.floor(h / 8) * 58}
                <g class="head" class:target={h === 10} class:zt={h === 10} role={h === 10 ? 'button' : undefined} tabindex={h === 10 ? 0 : -1}
                  aria-label={h === 10 ? 'Zoom into head 11' : undefined}
                  onpointerenter={() => (hoverHead = h)} onpointerleave={() => (hoverHead = null)}
                  onclick={() => h === 10 && go(2)} onkeydown={h === 10 ? act(() => go(2)) : undefined}>
                  <rect {x} {y} width="40" height="50" rx="5" />
                  {#each [0, 1, 2] as k}<rect x={x + 7 + k * 9} y={y + 10 + ((h * 3 + k) % 4) * 6} width="7" height="22" rx="2" class="mini" />{/each}
                  {#if h === 10}<rect x={x - 4} y={y - 4} width="48" height="58" rx="8" class="pulse" />{/if}
                </g>
              {/each}
              {#if hoverHead !== null}<text x="340" y="270" class="tip" text-anchor="middle">Head {hoverHead + 1}</text>{/if}
              <path d="M540 171 H572 V356" class="arrow" />
              <circle cx="572" cy="370" r="11" class="plus" /><text x="572" y="375" class="m" text-anchor="middle">+</text>
              <path d="M610 370 V302" class="arrow" />
              <rect x="586" y="276" width="48" height="24" rx="4" class="ln" /><text x="610" y="292" class="m sm" text-anchor="middle">LN</text>
              <path d="M610 276 V252" class="arrow" />
              <rect x="590" y="150" width="150" height="100" rx="12" class="box" />
              <text x="665" y="205" class="lbl" text-anchor="middle">MLP</text>
              <path d="M740 200 H760 V356" class="arrow" />
              <circle cx="760" cy="370" r="11" class="plus" /><text x="760" y="375" class="m" text-anchor="middle">+</text>
            </svg>
          {:else}
            <svg viewBox="0 0 400 470" role="img" aria-label="Layer 21: 16 attention heads and an MLP, each adding its output back to the residual stream.">
              <line x1="34" y1="8" x2="34" y2="440" class="stream" />
              <text x="34" y="462" class="cap" text-anchor="middle">stream</text>
              <path d="M34 40 H78" class="arrow" />
              <rect x="80" y="10" width="300" height="250" rx="12" class="box" />
              <text x="96" y="34" class="lbl">Multi‑head attention</text>
              {#each Array(16) as _, h}
                {@const x = 98 + (h % 4) * 68}
                {@const y = 50 + Math.floor(h / 4) * 50}
                <g class="head" class:target={h === 10} class:zt={h === 10} role={h === 10 ? 'button' : undefined} tabindex={h === 10 ? 0 : -1}
                  aria-label={h === 10 ? 'Zoom into head 11' : undefined}
                  onclick={() => h === 10 && go(2)} onkeydown={h === 10 ? act(() => go(2)) : undefined}>
                  <rect {x} {y} width="58" height="42" rx="5" />
                  {#each [0, 1, 2] as k}<rect x={x + 13 + k * 12} y={y + 8 + ((h * 3 + k) % 4) * 4} width="9" height="18" rx="2" class="mini" />{/each}
                  {#if h === 10}<rect x={x - 4} y={y - 4} width="66" height="50" rx="8" class="pulse" />{/if}
                </g>
              {/each}
              <path d="M80 236 H50" class="arrow" />
              <circle cx="34" cy="236" r="10" class="plus" /><text x="34" y="241" class="m" text-anchor="middle">+</text>
              <path d="M34 300 H78" class="arrow" />
              <rect x="80" y="286" width="300" height="110" rx="12" class="box" />
              <text x="230" y="346" class="lbl" text-anchor="middle">MLP</text>
              <path d="M80 380 H50" class="arrow" />
              <circle cx="34" cy="380" r="10" class="plus" /><text x="34" y="385" class="m" text-anchor="middle">+</text>
            </svg>
          {/if}
        {:else if level === 2}
          {#if !narrow}
            <svg viewBox="0 0 800 450" role="img" aria-label="Head 11: a query-key circuit decides where to look; a value-output circuit decides what to copy back into the stream.">
              <text x="30" y="40" class="h">{TEXT[2].h}</text>
              <text x="30" y="62" class="sub">{TEXT[2].sub}</text>
              {#each TOKENS as [r, c], i}
                <line x1="72" y1={110 + i * 38} x2={285 + i * 34} y2="164" class="att" style:opacity={0.1 + ATT[i] * 3.2} style:stroke-width={0.6 + ATT[i] * 8} />
              {/each}
              {#each TOKENS as [r, c], i}
                <svg x="46" y={96 + i * 38} width="28" height="28" viewBox="{c * 75} {r * 75} 75 75"><image href={PHOTO} width="300" height="300" /></svg>
              {/each}
              <text x="60" y="425" class="cap" text-anchor="middle">8 of the tokens</text>
              <rect x="120" y="86" width="620" height="104" rx="12" class="box" fill-opacity="0.85" />
              <text x="138" y="108" class="lbl">QK circuit · where to look</text>
              <rect x="150" y="124" width="70" height="44" rx="4" class="mat" /><text x="185" y="151" class="m" text-anchor="middle">W<tspan class="sb" dy="4">Q</tspan><tspan dy="-4"></tspan>, W<tspan class="sb" dy="4">K</tspan><tspan dy="-4"></tspan></text>
              <path d="M220 146 H262" class="arrow" />
              {#each ATT as a, i}
                <rect x={270 + i * 34} y="128" width="30" height="36" rx="3" fill={`rgba(52,48,42,${0.08 + a * 3})`} />
              {/each}
              <text x="408" y="182" class="cap" text-anchor="middle">attention: mostly on the water tokens</text>
              <g class="ov zt" role="button" tabindex="0" aria-label="Zoom into the OV circuit" onclick={() => go(3)} onkeydown={act(() => go(3))}>
                <rect x="120" y="214" width="620" height="190" rx="12" class="box hot" />
                <rect x="116" y="210" width="628" height="198" rx="15" class="pulse" />
                <text x="138" y="238" class="lbl coral">OV circuit · what to write</text>
                <text x="150" y="312" class="m" text-anchor="start">z̄</text>
                <path d="M168 307 H202" class="arrow" />
                <rect x="206" y="294" width="190" height="26" rx="4" class="mat" />
                <text x="270" y="312" class="m" text-anchor="middle">W<tspan class="sb" dy="4">V</tspan><tspan dy="-4"></tspan></text><text x="340" y="311" class="cap" text-anchor="middle">64 × 1024</text>
                <path d="M396 307 H432" class="arrow" />
                <rect x="436" y="256" width="30" height="120" rx="4" class="mat" />
                <text x="451" y="394" class="m" text-anchor="middle">W<tspan class="sb" dy="4">O</tspan><tspan dy="-4"></tspan></text>
                <text x="480" y="270" class="cap">1024 × 64</text>
                <path d="M466 316 H542" class="arrow" />
                <text x="552" y="300" class="m">W<tspan class="sb" dy="4">OV</tspan><tspan dy="-4"></tspan> = W<tspan class="sb" dy="4">O</tspan><tspan dy="-4"></tspan>W<tspan class="sb" dy="4">V</tspan><tspan dy="-4"></tspan></text>
                <text x="552" y="322" class="cap">1024 × 1024, rank ≤ 64</text>
                <text x="552" y="344" class="cap">writes into the stream</text>
              </g>
            </svg>
          {:else}
            <svg viewBox="0 0 400 500" role="img" aria-label="Head 11: QK decides where to look, OV decides what to write.">
              {#each TOKENS as [r, c], i}
                <line x1={44 + i * 44} y1="40" x2={44 + i * 44} y2="132" class="att" style:opacity={0.1 + ATT[i] * 3.2} style:stroke-width={0.6 + ATT[i] * 8} />
              {/each}
              {#each TOKENS as [r, c], i}
                <svg x={30 + i * 44} y="6" width="28" height="28" viewBox="{c * 75} {r * 75} 75 75"><image href={PHOTO} width="300" height="300" /></svg>
              {/each}
              <rect x="16" y="56" width="368" height="128" rx="12" class="box" fill-opacity="0.85" />
              <text x="30" y="78" class="lbl">QK · where to look</text>
              <text x="370" y="78" class="m sm" text-anchor="end">W_Q, W_K</text>
              {#each ATT as a, i}
                <rect x={30 + i * 44} y="132" width="28" height="30" rx="3" fill={`rgba(52,48,42,${0.08 + a * 3})`} />
              {/each}
              <text x="200" y="178" class="cap" text-anchor="middle">attention: mostly on the water</text>
              <g class="ov zt" role="button" tabindex="0" aria-label="Zoom into the OV circuit" onclick={() => go(3)} onkeydown={act(() => go(3))}>
                <rect x="16" y="204" width="368" height="284" rx="12" class="box hot" />
                <rect x="12" y="200" width="376" height="292" rx="15" class="pulse" />
                <text x="30" y="228" class="lbl coral">OV · what to write</text>
                <text x="120" y="262" class="m" text-anchor="middle">z̄</text>
                <path d="M120 270 V290" class="arrow" />
                <rect x="60" y="294" width="120" height="24" rx="4" class="mat" />
                <text x="100" y="311" class="m" text-anchor="middle">W<tspan class="sb" dy="4">V</tspan><tspan dy="-4"></tspan></text>
                <text x="190" y="311" class="cap">64 × 1024</text>
                <path d="M120 318 V340" class="arrow" />
                <rect x="105" y="344" width="30" height="80" rx="4" class="mat" />
                <text x="120" y="440" class="m" text-anchor="middle">W<tspan class="sb" dy="4">O</tspan><tspan dy="-4"></tspan></text>
                <text x="145" y="360" class="cap">1024 × 64</text>
                <path d="M135 384 H210" class="arrow" />
                <text x="220" y="378" class="m">W<tspan class="sb" dy="4">OV</tspan><tspan dy="-4"></tspan> = W<tspan class="sb" dy="4">O</tspan><tspan dy="-4"></tspan>W<tspan class="sb" dy="4">V</tspan><tspan dy="-4"></tspan></text>
                <text x="220" y="406" class="cap">1024 × 1024</text>
                <text x="220" y="424" class="cap">rank ≤ 64, writes</text>
                <text x="220" y="442" class="cap">into the stream</text>
              </g>
            </svg>
          {/if}
        {:else if level === 3}
          {@const cell = narrow ? 11 : 12}
          {@const MX = narrow ? 24 : 40}
          {@const MY = narrow ? 14 : 110}
          {@const BX = narrow ? 24 : 500}
          {@const BY = narrow ? 396 : 352}
          {@const BW = narrow ? 5.5 : 4.3}
          {@const BH = narrow ? 80 : 125}
          <svg viewBox={narrow ? '0 0 400 490' : '0 0 800 450'} role="img" aria-label="The OV matrix is a sum of 64 rank-one components, each reading one direction and writing another.">
            {#if !narrow}
              <text x="30" y="40" class="h">{TEXT[3].h}</text>
              <text x="30" y="62" class="sub">The singular value decomposition splits W<tspan class="sb" dy="3">OV</tspan><tspan dy="-3">&#160;into 64</tspan> rank‑one parts. Drag the slider, hover a bar, click the coral one.</text>
            {/if}
            {#each matrix.M as row, i}{#each row as v, j}<rect x={MX + j * cell} y={MY + i * cell} width={cell + 0.2} height={cell + 0.2} fill={div(v, matrix.m)} />{/each}{/each}
            <text x={narrow ? MX : MX + 8 * cell} y={MY + 16 * cell + 18} class="cap" text-anchor={narrow ? 'start' : 'middle'}>{narrow ? matrix.lbl : `16 × 16 corner · ${matrix.lbl}`}</text>
            {#if !narrow}
              <text x="252" y="212" class="m big">=</text>
            {/if}
            <g transform={narrow ? 'translate(232 20)' : 'translate(282 196)'}>
              <text x="0" y="0" class="m">Σ  σ<tspan class="sb" dy="4">c</tspan><tspan dy="-4"></tspan> w<tspan class="sb" dy="4">c</tspan><tspan dy="-4"></tspan> r<tspan class="sb" dy="4">c</tspan><tspan class="sb" dy="-10">⊤</tspan><tspan dy="6"></tspan></text>
              {#if !narrow}
                <text x="0" y="24" class="cap">read along r, scale by σ,</text>
                <text x="0" y="38" class="cap">write along w</text>
              {/if}
            </g>
            <g transform={narrow ? 'translate(246 90)' : 'translate(296 262)'}>
              {#each shown.w as wv, i}<rect x="0" y={i * 5} width="6" height="5" fill={div(wv, 1)} />{/each}
              {#each shown.r as rv, j}<rect x={12 + j * 5} y="-12" width="5" height="6" fill={div(rv, 1)} />{/each}
              {#each shown.w as wv, i}{#each shown.r as rv, j}<rect x={12 + j * 5} y={i * 5} width="5.1" height="5.1" fill={div(wv * rv, 1)} />{/each}{/each}
              <text x="52" y="100" class="cap" text-anchor="middle" class:coral={(hoverComp ?? TARGET) === TARGET}>component {(hoverComp ?? TARGET) + 1}</text>
            </g>
            <text x={BX} y={BY - BH * 1.84 - 12} class="lbl">Singular values, one per component</text>
            {#each comps as c, k}
              <g class="bar" class:target={k === TARGET} class:zt={k === TARGET} class:off={k >= keep}
                role={k === TARGET ? 'button' : undefined} tabindex={k === TARGET ? 0 : -1} aria-label={k === TARGET ? `Zoom into component ${TARGET + 1}` : undefined}
                onpointerenter={() => (hoverComp = k)} onpointerleave={() => (hoverComp = null)}
                onclick={() => k === TARGET && go(4)} onkeydown={k === TARGET ? act(() => go(4)) : undefined}>
                <rect x={BX + k * BW - (k === TARGET ? 8 : 0)} y={BY - BH * 1.84} width={BW + (k === TARGET ? 16 : 0)} height={BH * 1.84} class="hit" />
                <rect x={BX + k * BW} y={BY - c.s * BH} width={BW - 1} height={c.s * BH} rx="1" class:on={hoverComp === k} />
              </g>
            {/each}
            <line x1={BX} x2={BX + 64 * BW} y1={BY} y2={BY} class="axis" />
            <line x1={BX + keep * BW - 0.5} x2={BX + keep * BW - 0.5} y1={BY - BH * 1.6} y2={BY + 4} class="kline" />
            <text x={BX} y={BY + 16} class="cap">1</text><text x={BX + 64 * BW} y={BY + 16} class="cap" text-anchor="end">64</text>
            <foreignObject x={BX - 4} y={BY + 22} width={64 * BW + 8} height="40">
              <label class="kk"><span>kept: <b class="num">{keep}</b></span>
                <input type="range" min="1" max="64" step="1" bind:value={keep} aria-label="Number of components kept in the reconstruction" />
              </label>
            </foreignObject>
            {#if !narrow}
              <text x="30" y="420" class="note">Values here are illustrative; the decomposition is exact. WεFix scores every component of every head in the last four layers this way.</text>
            {/if}
          </svg>
          {#if narrow}<p class="nnote">Values are illustrative; the decomposition is exact. WεFix scores every component of every head in the last four layers this way.</p>{/if}
        {:else}
          <div class="l4">
            <span class="h">One component: reads “lake”, writes “waterbird”</span>
            <span class="sub wide">Projected into CLIP's text space, its read direction lands near a background and its write direction near a class.</span>
            <div class="rw">
              <span class="vec">{#each comps[TARGET].r as v}<i style:background={div(v, 1)}></i>{/each}</span>
              <span class="rwl">reads <b class="coralw">lake</b></span>
              <span class="arr">→</span>
              <span class="vec">{#each comps[TARGET].w as v}<i style:background={div(v, 1)}></i>{/each}</span>
              <span class="rwl">writes <b>waterbird</b></span>
            </div>
            <div class="rows">
              <span class="colh"></span>
              <span class="colh label">{narrow ? 'Reads “lake”' : 'How much it reads “lake”'}</span>
              <span class="colh label">{narrow ? 'Push →' : 'Push toward “waterbird”'}</span>
              {#each IMGS as im}
                {@const v = ablate ? MEAN : im.v}
                <img src={BASE + im.img} alt={im.l} class="th" class:hl={im.wrong} />
                <span class="rd">
                  <span class="il">{im.l}{#if im.wrong && !narrow}<span class="tag"> · wrong push</span>{/if}</span>
                  <span class="track"><span class="fill" class:flat={ablate} style:width="{v * 100}%"></span></span>
                </span>
                <span class="push" aria-hidden="true"><span class="shaft" class:flat={ablate} class:hl={im.wrong && !ablate} style:width="{6 + v * 88}%"></span></span>
              {/each}
            </div>
            <p class="note4">
              {ablate ? 'Every image now gets the same push, so the background no longer changes the decision. The landbird on water loses its wrong push.' : 'The background, not the bird, sets how hard this component pushes toward “waterbird”, even for a landbird on water.'}
            </p>
            <div class="foot4">
              <button class="abl" aria-pressed={ablate} onclick={() => (ablate = !ablate)}>{ablate ? 'Restore the component' : 'Reset it to its mean'}</button>
              <span class="src">Fig. 1 of the paper · read values illustrative</span>
            </div>
          </div>
        {/if}
      </div>
    {/key}
  </div>

  <div class="foot">
    <button class="nav" disabled={level === 0} onclick={() => go(level - 1)}>← Zoom out</button>
    <span class="dots">{#each LEVELS as _, i}<span class:on={i === level}></span>{/each}</span>
    <button class="nav" disabled={level === 4} onclick={() => go(level + 1)}>Zoom in →</button>
  </div>
</div>

<style>
  .defs { position: absolute; width: 0; height: 0; overflow: hidden; }
  .ez { user-select: none; }
  .crumbs { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; margin-bottom: 14px; }
  .crumbs button { border: 0; background: none; padding: 4px 2px; font-family: var(--mono); font-size: 11px; letter-spacing: 0.04em; text-transform: uppercase; color: var(--muted); }
  .crumbs button:disabled { color: var(--line); cursor: default; }
  .crumbs button.on { color: var(--ink); text-decoration: underline; text-underline-offset: 4px; }
  .sep { color: var(--faint); font-size: 12px; }
  .stage { position: relative; aspect-ratio: 16 / 9; overflow: hidden; border-radius: 14px; background: var(--bg); }
  .narrow .stage { aspect-ratio: 400 / 700; }
  .layer { position: absolute; inset: 0; display: flex; flex-direction: column; }
  .layer > svg { width: 100%; flex: 1; min-height: 0; display: block; }
  .nh { display: flex; flex-direction: column; gap: 4px; padding: 14px 14px 6px; }
  .nh .h { font-family: var(--display); font-size: 22px; line-height: 1.1; color: var(--ink); }
  .nh .sub { font-size: 13.5px; line-height: 1.35; color: var(--muted); }
  .nnote { margin: 0; padding: 0 14px 14px; font-size: 13px; line-height: 1.35; font-style: italic; color: var(--ink-2); }
  svg .h { font-family: var(--display); font-size: 26px; fill: var(--ink); }
  svg .sub { font-family: var(--serif); font-size: 14px; fill: var(--muted); }
  .cap { font-family: var(--mono); font-size: 10.5px; fill: var(--muted); letter-spacing: 0.02em; }
  .narrow .cap { font-size: 13.5px; }
  .cap.blue { fill: var(--blue); }
  .cap.coral { fill: var(--coral-ink); }
  .note { font-family: var(--serif); font-size: 14px; fill: var(--ink-2); font-style: italic; }
  .lbl { font-family: var(--mono); font-size: 11.5px; fill: var(--ink); letter-spacing: 0.04em; text-transform: uppercase; }
  .narrow .lbl { font-size: 13px; }
  .lbl.coral { fill: var(--coral-ink); }
  .m { font-family: var(--serif); font-size: 17px; fill: var(--ink); font-style: italic; }
  .narrow .m { font-size: 19px; }
  .sb { font-size: 70%; font-style: normal; font-family: var(--mono); }
  .m.sm { font-size: 12px; font-style: normal; font-family: var(--mono); }
  .narrow .m.sm { font-size: 13px; }
  .m.big { font-size: 34px; font-style: normal; }
  .tip { font-family: var(--mono); font-size: 11px; fill: var(--ink); }
  .word { font-family: var(--serif); font-size: 15px; fill: var(--ink); }
  .narrow .word { font-size: 16px; }
  .word.dim { fill: var(--faint); }
  .coral { fill: var(--coral-ink); }
  .stream { stroke: var(--blue-wash); stroke-width: 14; stroke-linecap: round; }
  .arrow { stroke: var(--ink-2); stroke-width: 1.5; fill: none; marker-end: url(#ez-ah); }
  .arrow.thin { stroke-width: 1; stroke: var(--faint); }
  .brk { fill: none; stroke: var(--blue-soft); stroke-width: 1.2; }
  .att { stroke: var(--ink-2); stroke-linecap: round; }
  .blk rect { fill: var(--surface); stroke: var(--blue-soft); stroke-width: 1.2; transition: fill 0.2s; }
  .blk:hover rect { fill: var(--blue-wash); }
  .blk.target rect { fill: var(--coral-wash); stroke: var(--coral); cursor: pointer; }
  .blk.target rect[fill='transparent'] { fill: transparent; stroke: none; }
  .pulse { fill: none !important; stroke: var(--coral) !important; stroke-width: 1.5; animation: pulse 1.8s ease-in-out infinite; pointer-events: none; }
  @keyframes pulse { 0%, 100% { opacity: 0.15; } 50% { opacity: 0.9; } }
  .proj, .mat { fill: var(--surface); stroke: var(--ink-2); stroke-width: 1.2; }
  .emb { fill: var(--blue); }
  .box { fill: var(--surface); stroke: var(--line); stroke-width: 1.2; }
  .box.hot { stroke: var(--coral); }
  .ln { fill: var(--wash); stroke: var(--line); }
  .plus { fill: var(--surface); stroke: var(--ink-2); stroke-width: 1.2; }
  .head rect:first-child { fill: var(--wash); stroke: var(--line); transition: fill 0.2s; }
  .head:hover rect:first-child { fill: var(--blue-wash); }
  .head .mini { fill: var(--blue-soft); }
  .head.target rect:first-child { fill: var(--coral-wash); stroke: var(--coral); cursor: pointer; }
  .head.target .mini { fill: var(--coral); }
  .ov { cursor: pointer; }
  .ov:hover .box { fill: #fff8f5; }
  .bar rect.hit { fill: transparent; }
  .bar rect:not(.hit) { fill: #b8b2a7; transition: fill 0.15s, opacity 0.2s; }
  .bar.off rect:not(.hit) { opacity: 0.3; }
  .bar rect.on { fill: var(--ink); }
  .bar.target rect:not(.hit) { fill: var(--coral); }
  .bar.target { cursor: pointer; }
  .axis { stroke: var(--line); }
  .kline { stroke: var(--ink-2); stroke-dasharray: 2 3; }
  .kk { display: flex; align-items: center; gap: 10px; font-family: var(--mono); font-size: 11px; color: var(--muted); height: 40px; }
  .kk b { color: var(--ink); font-weight: 500; display: inline-block; min-width: 2ch; }
  .narrow .kk { font-size: 15px; }
  .kk input { flex: 1; accent-color: var(--ink); min-height: 32px; }
  [role='button']:focus-visible { outline: 2px solid var(--blue); }

  /* level 4 */
  .l4 { display: flex; flex-direction: column; gap: 8px; padding: 22px 30px; height: 100%; box-sizing: border-box; }
  .l4 .h { font-family: var(--display); font-size: 26px; line-height: 1.1; color: var(--ink); }
  .l4 .sub { font-size: 14px; color: var(--muted); line-height: 1.35; }
  .rw { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 12px; margin: 4px 0 6px; }
  .vec { display: inline-flex; gap: 0; border-radius: 2px; overflow: hidden; }
  .vec i { width: 7px; height: 14px; display: block; }
  .rwl { font-family: var(--mono); font-size: 11px; color: var(--muted); }
  .rwl b { font-family: var(--display); font-weight: 400; font-size: 24px; color: var(--ink); margin-left: 4px; letter-spacing: 0; }
  .rwl b.coralw { color: var(--coral-ink); }
  .arr { color: var(--faint); }
  .rows { display: grid; grid-template-columns: 54px minmax(0, 1fr) minmax(90px, 0.9fr); gap: 12px 18px; align-items: center; margin-top: 6px; }
  .colh { font-size: 10px; }
  .th { width: 54px; height: 54px; border-radius: 7px; object-fit: cover; display: block; }
  .th.hl { box-shadow: 0 0 0 2px var(--coral); }
  .rd { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
  .il { font-family: var(--mono); font-size: 11.5px; color: var(--ink-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tag { color: var(--coral-ink); }
  .track { height: 9px; border-radius: 5px; background: var(--line-soft); overflow: hidden; }
  .fill { display: block; height: 100%; border-radius: 5px; background: var(--coral); transition: width 0.7s cubic-bezier(0.3, 0.7, 0.2, 1), background 0.4s; }
  .fill.flat { background: #a39d93; }
  .push { display: block; height: 16px; position: relative; }
  .shaft { position: absolute; left: 0; top: 7px; height: 2.4px; background: var(--coral); border-radius: 2px; transition: width 0.7s cubic-bezier(0.3, 0.7, 0.2, 1), background 0.4s; }
  .shaft::after { content: ''; position: absolute; right: -2px; top: -4px; border-left: 8px solid var(--coral); border-top: 5.2px solid transparent; border-bottom: 5.2px solid transparent; transition: border-color 0.4s; }
  .shaft.hl { height: 3.4px; top: 6.5px; }
  .shaft.flat { background: #a39d93; }
  .shaft.flat::after { border-left-color: #a39d93; }
  .note4 { margin: 10px 0 0; font-size: 15px; font-style: italic; color: var(--ink-2); line-height: 1.4; }
  .foot4 { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 14px; margin-top: auto; }
  .src { font-family: var(--mono); font-size: 10px; color: var(--faint); }
  .abl { border: 1px solid var(--ink); background: var(--ink); color: #fff; border-radius: 999px; padding: 10px 18px; min-height: 42px; font-family: var(--mono); font-size: 12px; letter-spacing: 0.05em; text-transform: uppercase; }
  .abl[aria-pressed='true'] { background: transparent; color: var(--ink); }
  .narrow .l4 { padding: 12px 14px; gap: 5px; }
  .narrow .rw { margin: 0 0 2px; gap: 4px 10px; }
  .narrow .abl { padding: 8px 14px; min-height: 38px; font-size: 11px; }
  .narrow .l4 .h { font-size: 22px; }
  .narrow .l4 .sub.wide { display: none; }
  .narrow .vec i { width: 5px; height: 12px; }
  .narrow .rows { grid-template-columns: 34px minmax(0, 1fr) 60px; gap: 6px 10px; margin-top: 2px; }
  .narrow .th { width: 34px; height: 34px; }
  .narrow .rwl b { font-size: 20px; }
  .narrow .note4 { font-size: 13.5px; margin-top: 4px; }
  .narrow .il { font-size: 10.5px; }

  .foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 14px; }
  .nav { border: 1px solid var(--ink); border-radius: 999px; background: transparent; padding: 9px 16px; min-height: 40px; font-family: var(--mono); font-size: 12px; }
  .nav:disabled { border-color: var(--line); color: var(--faint); cursor: default; }
  .dots { display: flex; gap: 6px; }
  .dots span { width: 6px; height: 6px; border-radius: 50%; background: var(--line); transition: background 0.2s, transform 0.2s; }
  .dots span.on { background: var(--coral); transform: scale(1.3); }
</style>
