<script>
  // The component score of WεFix (Sec. 3.3 of the paper): S_c = γ_c · α_c^read g(r_c) · α_c^write g(w_c).
  // Real: the formula; alignments are |cos| floored at the mean CC3M image's value; a gate is the softmax mass
  // on attribute atoms (the named words) against class atoms (class and subclass names), sign-invariant;
  // the attribute words are LAION-2B ViT-L/14's for Waterbirds (paper, Fig. 3); gull, mallard, pelican,
  // warbler, sparrow and wren are CUB species, the kind of subclass names Waterbirds provides; 4096 is the
  // number of components in the heads of ViT-L/14's last four layers (4 x 16 x 64).
  // Illustrative: the 2-D geometry (CLIP's space has 768 dimensions), every angle, the floors, the gate
  // sharpness, the strengths, the population of scores and the edit budget.

  const TAU = 14; // gate sharpness for this 2-D sketch
  const FLOOR = { read: 0.1, write: 0.1 };
  const READ_ATOMS = [
    { t: 'swimming', a: -16, k: 'attr' }, { t: 'flooded', a: -6, k: 'attr' }, { t: 'sea', a: 5, k: 'attr' }, { t: 'lake', a: 15, k: 'attr' },
    { t: 'hedge', a: 166, k: 'attr' }, { t: 'ivy', a: 176, k: 'attr' }, { t: 'trees', a: 186, k: 'attr' }, { t: 'shrubs', a: 196, k: 'attr' },
    { t: 'waterbird', a: 64, k: 'cls' }, { t: 'gull', a: 76, k: 'cls' }, { t: 'mallard', a: 52, k: 'cls' },
    { t: 'landbird', a: 244, k: 'cls' }, { t: 'sparrow', a: 256, k: 'cls' }, { t: 'wren', a: 232, k: 'cls' },
  ];
  const WRITE_ATOMS = [
    { t: 'waterbird', a: 3, k: 'cls' }, { t: 'gull', a: -9, k: 'cls' }, { t: 'pelican', a: 14, k: 'cls' },
    { t: 'landbird', a: 183, k: 'cls' }, { t: 'warbler', a: 171, k: 'cls' }, { t: 'wren', a: 194, k: 'cls' },
    { t: 'swimming', a: 28, k: 'attr' }, { t: 'flooded', a: 40, k: 'attr' }, { t: 'sea', a: 52, k: 'attr' }, { t: 'lake', a: 64, k: 'attr' },
    { t: 'hedge', a: 208, k: 'attr' }, { t: 'ivy', a: 220, k: 'attr' }, { t: 'trees', a: 232, k: 'attr' }, { t: 'shrubs', a: 244, k: 'attr' },
  ];
  const PRESETS = [
    { key: 'short', label: 'Reads lake, writes waterbird', r: 8, w: 38, g: 0.8 },
    { key: 'cls', label: 'Reads the bird', r: 62, w: 4, g: 0.8 },
    { key: 'off', label: 'Writes elsewhere', r: 8, w: 96, g: 0.8 },
    { key: 'weak', label: 'Weak', r: 8, w: 38, g: 0.06 },
  ];

  let ra = $state(8); // read direction angle, degrees
  let wa = $state(38); // write direction angle
  let gamma = $state(0.8);
  let gates = $state(true);
  let w = $state(0);

  const rad = (d) => (d * Math.PI) / 180;
  const acos = (a, b) => Math.abs(Math.cos(rad(a - b)));
  function gateOf(angle, atoms) {
    let num = 0, den = 0;
    const ws = atoms.map((e) => Math.exp(TAU * acos(angle, e.a)));
    atoms.forEach((e, i) => { den += ws[i]; if (e.k === 'attr') num += ws[i]; });
    return { g: num / den, share: ws.map((v) => v / den) };
  }
  const R = $derived(gateOf(ra, READ_ATOMS));
  const Wg = $derived(gateOf(wa, WRITE_ATOMS));
  const aR = $derived(Math.max(acos(ra, 0), FLOOR.read));
  const aW = $derived(Math.max(acos(wa, 0), FLOOR.write));
  const gR = $derived(gates ? R.g : 1);
  const gW = $derived(gates ? Wg.g : 1);
  const S = $derived(gamma * aR * gR * aW * gW);

  // an illustrative population: 4096 components with random directions and strengths
  function rng(s) { return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296); }
  const POP = (() => {
    const r = rng(4096), out = [];
    for (let i = 0; i < 4096; i++) {
      const pr = r() * 360, pw = r() * 360;
      const u = Math.max(1e-9, r()), v = r();
      const g = Math.min(1, Math.exp(-1.9 + 0.75 * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)));
      const a = g * Math.max(acos(pr, 0), FLOOR.read) * Math.max(acos(pw, 0), FLOOR.write);
      out.push({ on: a * gateOf(pr, READ_ATOMS).g * gateOf(pw, WRITE_ATOMS).g, off: a });
    }
    return out;
  })();
  const BUDGET = 0.05; // fraction removed in this sketch
  const pop = $derived(POP.map((p) => (gates ? p.on : p.off)));
  const rank = $derived(pop.filter((v) => v > S).length + 1);
  const cut = $derived([...pop].sort((a, b) => b - a)[Math.round(BUDGET * pop.length) - 1]);
  const removed = $derived(S >= cut);
  const LMIN = -6, LMAX = 0, NB = 48;
  const hist = $derived.by(() => {
    const b = Array(NB).fill(0);
    for (const v of pop) {
      const k = Math.floor(((Math.log10(Math.max(v, 1e-6)) - LMIN) / (LMAX - LMIN)) * NB);
      b[Math.max(0, Math.min(NB - 1, k))]++;
    }
    return b;
  });
  const HMAX = $derived(Math.max(...hist));

  // ---- geometry, in CSS pixels
  const narrow = $derived(w > 0 && w < 760);
  const CS = $derived(narrow ? Math.min(300, w) : Math.min(300, (w - 470) / 2)); // compass box
  const CR = $derived(CS / 2 - 52); // circle radius
  const px = (a, r) => CS / 2 + r * Math.cos(rad(a));
  const py = (a, r) => CS / 2 - r * Math.sin(rad(a));
  const HW = $derived(narrow ? w : w - 2 * CS - 56); // histogram width

  function dragger(set) {
    let on = false;
    const at = (e) => {
      const b = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - b.left - CS / 2, y = CS / 2 - (e.clientY - b.top);
      if (Math.hypot(x, y) < 8) return;
      set(Math.round((Math.atan2(y, x) * 180) / Math.PI));
    };
    return {
      down: (e) => { on = true; e.currentTarget.setPointerCapture(e.pointerId); at(e); },
      move: (e) => { if (on) at(e); },
      up: () => (on = false),
    };
  }
  const dR = dragger((v) => (ra = v));
  const dW = dragger((v) => (wa = v));
  const keyer = (get, set) => (e) => {
    const step = e.shiftKey ? 15 : 3;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { set(get() + step); e.preventDefault(); }
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { set(get() - step); e.preventDefault(); }
  };
  const preset = $derived(PRESETS.find((p) => p.r === ra && p.w === wa && p.g === gamma)?.key ?? null);
  function apply(p) { ra = p.r; wa = p.w; gamma = p.g; }
  const f2 = (v) => v.toFixed(2).replace(/^0/, '');
  const fS = (v) => (v >= 0.01 ? v.toFixed(2) : v.toExponential(0).replace('e-', ' × 10⁻').replace(/⁻(\d+)/, (m, d) => '⁻' + [...d].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('')));
  const HX = (v) => ((Math.log10(Math.max(v, 1e-6)) - LMIN) / (LMAX - LMIN)) * (HW - 16) + 8;
  const ang = (a) => ((Math.round(a) % 360) + 360) % 360;
  const SUM = {
    short: 'It reads the attribute and pushes the decision, and both of its ends sit among the attribute words: it ranks near the top and is removed.',
    cls: 'It writes along the class decision and even reads partly along the attribute, but both ends sit among class names. The gates rank it low, so it is kept: removing it would remove the bird.',
    clsOff: 'Without the gates only the alignments count. It reads partly along the attribute and writes along the decision, so it ranks near the top and would be removed with the class evidence it carries. In the paper, dropping the gates costs 9.6 points of worst‑group accuracy (Table 3).',
    off: 'It reads the attribute but writes away from the class decision: the write alignment falls to its floor and the score with it.',
    weak: 'Its directions are right, but it barely moves the embedding: strength γ keeps it low.',
  };
</script>

{#snippet compass(kind)}
  {@const read = kind === 'read'}
  {@const atoms = read ? READ_ATOMS : WRITE_ATOMS}
  {@const share = read ? R.share : Wg.share}
  {@const a = read ? ra : wa}
  {@const al = read ? aR : aW}
  {@const fl = read ? FLOOR.read : FLOOR.write}
  {@const d = read ? dR : dW}
  {@const L = CR * 0.86}
  {@const proj = Math.cos(rad(a)) * L}
  {@const smax = Math.max(...share)}
  <div class="cmp">
    <div class="ch">
      <span class="label">{read ? 'Read direction' : 'Write direction'}</span>
      <span class="eqn">{#if read}<i>P r</i><sub>c</sub> against <i>d</i><sub>spur</sub>{:else}<i>P w</i><sub>c</sub> against <i>d</i><sub>cls</sub>{/if}</span>
    </div>
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <svg width={CS} height={CS} role="img" aria-label="{read ? 'Read' : 'Write'} direction at {ang(a)} degrees: alignment {f2(al)}, gate {f2(read ? R.g : Wg.g)}."
      onpointerdown={d.down} onpointermove={d.move} onpointerup={d.up} onpointercancel={d.up}>
      <circle cx={CS / 2} cy={CS / 2} r={CR} class="ring" />
      <!-- the reference axis, both ways (alignments ignore the sign) -->
      <line x1={px(180, CR + 8)} y1={py(180, CR + 8)} x2={px(0, CR + 8)} y2={py(0, CR + 8)} class="axis" class:cls={!read} />
      <line x1={CS / 2} y1={CS / 2} x2={px(0, CR + 8)} y2={py(0, CR + 8)} class="ref" class:cls={!read} marker-end={read ? 'url(#se-ah-c)' : 'url(#se-ah-b)'} />
      <!-- the floor: weaker components tie at the mean image's value -->
      <line x1={CS / 2 - fl * L} x2={CS / 2 + fl * L} y1={CS / 2} y2={CS / 2} class="floor" />
      <!-- the alignment: the projection on the axis -->
      <line x1={CS / 2} y1={CS / 2} x2={CS / 2 + (Math.abs(proj) < fl * L ? Math.sign(proj || 1) * fl * L : proj)} y2={CS / 2} class="alg" />
      <line x1={px(a, L)} y1={py(a, L)} x2={CS / 2 + proj} y2={CS / 2} class="drop" />
      <!-- atoms: dot size follows each atom's share of the softmax -->
      {#each atoms as e, i}
        {@const s = share[i] / smax}
        {@const out = Math.cos(rad(e.a)) < -0.2 ? 'end' : Math.cos(rad(e.a)) > 0.2 ? 'start' : 'middle'}
        <g class="atom {e.k}" class:dim={!gates} style:opacity={0.35 + 0.65 * s}>
          <circle cx={px(e.a, CR)} cy={py(e.a, CR)} r={2.2 + 4.8 * s} />
          <text x={px(e.a, CR + 10)} y={py(e.a, CR + 10) + 3.5} text-anchor={out}>{e.t}</text>
        </g>
      {/each}
      <!-- the component's direction -->
      <line x1={CS / 2} y1={CS / 2} x2={px(a, L)} y2={py(a, L)} class="vec" marker-end="url(#se-ah)" />
      <g class="knob" role="slider" tabindex="0" aria-label="{read ? 'Read' : 'Write'} direction angle" aria-valuemin="0" aria-valuemax="359" aria-valuenow={ang(a)} aria-valuetext="{ang(a)} degrees"
        onkeydown={keyer(() => a, (v) => (read ? (ra = v) : (wa = v)))}>
        <circle cx={px(a, L)} cy={py(a, L)} r="14" fill="transparent" />
        <circle cx={px(a, L)} cy={py(a, L)} r="6.5" class="k" />
      </g>
      <text x={CS / 2 + CR * 0.62} y={CS / 2 + 18} class="rl" class:cls={!read} text-anchor="middle">{read ? 'd' : 'd'}<tspan class="sb" dy="3">{read ? 'spur' : 'cls'}</tspan></text>
    </svg>
    <div class="cf num">
      <span><i>α</i><span class="ss"><sup>{read ? 'read' : 'write'}</sup><sub>c</sub></span> = <b>{f2(al)}</b>{al === fl ? ' (floor)' : ''}</span>
      <span><i>g</i>({read ? 'r' : 'w'}<sub>c</sub>) = <b>{gates ? f2(read ? R.g : Wg.g) : 'off'}</b></span>
    </div>
  </div>
{/snippet}

{#snippet term(sym, name, v, kind)}
  <div class="trow">
    <span class="tsym">{@html sym}</span>
    <span class="tname">{name}</span>
    <span class="tbar" class:gate={kind === 'gate'} class:off={kind === 'gate' && !gates}>
      {#if kind === 'gate'}
        <span class="ga" style:width="{(gates ? v : 1) * 100}%"></span><span class="gc" style:width="{(gates ? 1 - v : 0) * 100}%"></span>
      {:else}
        <span class="fill" style:width="{v * 100}%"></span>
      {/if}
    </span>
    <span class="tval num">{kind === 'gate' && !gates ? '1 (off)' : f2(v)}</span>
  </div>
{/snippet}

<div class="se" bind:clientWidth={w}>
  <svg width="0" height="0" class="defs" aria-hidden="true">
    <defs>
      <marker id="se-ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#1a1916" /></marker>
      <marker id="se-ah-c" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#e0552f" /></marker>
      <marker id="se-ah-b" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#1f4e8c" /></marker>
    </defs>
  </svg>

  <div class="ctl">
    <div class="chips" role="group" aria-label="Example components">
      <span class="label">Try</span>
      {#each PRESETS as p}<button aria-pressed={preset === p.key} onclick={() => apply(p)}>{p.label}</button>{/each}
    </div>
    <label class="gt"><input type="checkbox" bind:checked={gates} /> semantic gates</label>
  </div>

  {#if w > 0}
    <div class="main">
      {@render compass('read')}
      {@render compass('write')}
      <div class="score">
        <div class="trow head"><span class="label">Score of this component</span></div>
        <div class="trow">
          <span class="tsym"><i>γ</i><sub>c</sub></span>
          <span class="tname">strength</span>
          <input class="gsl" type="range" min="0.02" max="1" step="0.01" bind:value={gamma} aria-label="Strength γ" />
          <span class="tval num">{f2(gamma)}</span>
        </div>
        {@render term('<i>α</i><span class="ss"><sup>read</sup><sub>c</sub></span>', 'read alignment', aR, 'a')}
        {@render term('<i>g</i>(<i>r</i><sub>c</sub>)', 'read gate', R.g, 'gate')}
        {@render term('<i>α</i><span class="ss"><sup>write</sup><sub>c</sub></span>', 'write alignment', aW, 'a')}
        {@render term('<i>g</i>(<i>w</i><sub>c</sub>)', 'write gate', Wg.g, 'gate')}
        <div class="trow total">
          <span class="tsym"><i>S</i><sub>c</sub></span>
          <span class="tname">product</span>
          <span class="tbar"><span class="fill s" class:rm={removed} style:width="{Math.min(1, S / 0.7) * 100}%"></span></span>
          <span class="tval num">{fS(S)}</span>
        </div>
        <p class="keyl"><span class="sw a"></span>attribute words <span class="sw c"></span>class names: a gate is the attribute share</p>

        <div class="rank">
          <svg width={narrow ? w : HW} height="74" role="img" aria-label="Scores of 4096 components; this one ranks {rank}.">
            {#each hist as n, k}
              {@const bw = (HW - 16) / NB}
              <rect x={8 + k * bw} y={52 - (n / HMAX) * 40} width={bw - 1} height={(n / HMAX) * 40} class="hb" class:top={LMIN + ((k + 0.5) * (LMAX - LMIN)) / NB >= Math.log10(cut)} />
            {/each}
            <line x1={HX(cut)} x2={HX(cut)} y1="6" y2="56" class="cutl" />
            <text x={HX(cut) - 4} y="12" class="cap" text-anchor="end">top 5% removed →</text>
            <line x1="8" x2={HW - 8} y1="52.5" y2="52.5" class="hax" />
            <g style:transform="translateX({HX(S)}px)" class="mk">
              <path d="M0 56 l-5 9 h10 z" class:rm={removed} />
            </g>
            <text x="8" y="72" class="cap">≤ 10⁻⁶</text>
            <text x={HW - 8} y="72" class="cap" text-anchor="end">1</text>
            <text x={HW / 2} y="72" class="cap" text-anchor="middle">S<tspan class="sb" dy="2">c</tspan><tspan dy="-2">, log scale</tspan></text>
          </svg>
          <p class="verdict" aria-live="polite"><b class:rm={removed}>{removed ? 'Removed' : 'Kept'}</b>: rank <span class="num">{rank.toLocaleString('en-GB')}</span> of 4,096{!gates && preset === 'cls' ? '. Without the gates, the class component would be removed with the shortcut.' : '.'}</p>
        </div>
      </div>
    </div>
    <p class="sum">{preset ? SUM[preset === 'cls' && !gates ? 'clsOff' : preset] : 'Drag either arrow, or use the arrow keys on its handle. A component ranks high only if it reads the attribute, writes along the class decision, and both ends sit closer to attribute words than to class names.'}</p>
  {/if}
</div>

<style>
  .se :global(.ss) { display: inline-flex; flex-direction: column; vertical-align: -0.45em; line-height: 1; font-size: 62%; margin-left: 1px; }
  .se :global(.ss sup), .se :global(.ss sub) { font-size: 100%; vertical-align: baseline; line-height: 1.05; }
  .defs { position: absolute; width: 0; height: 0; overflow: hidden; }
  .se { user-select: none; -webkit-user-select: none; }
  .ctl { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 22px; margin-bottom: 18px; }
  .chips { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  .chips .label { font-size: 10.5px; margin-right: 4px; }
  .chips button { border: 1px solid var(--line); background: var(--surface); border-radius: 999px; padding: 8px 14px; min-height: 38px; font-family: var(--serif); font-size: 14.5px; color: var(--ink-2); }
  .chips button:hover { border-color: var(--ink-2); }
  .chips button[aria-pressed='true'] { background: var(--ink); border-color: var(--ink); color: #fff; }
  .gt { display: inline-flex; align-items: center; gap: 8px; font-family: var(--mono); font-size: 11px; letter-spacing: 0.05em; text-transform: uppercase; color: var(--ink-2); cursor: pointer; min-height: 40px; }
  .gt input { accent-color: var(--ink); width: 16px; height: 16px; }
  .main { display: flex; gap: 28px; align-items: flex-start; }
  .cmp { flex: none; display: flex; flex-direction: column; align-items: center; }
  .ch { display: flex; flex-direction: column; align-items: center; gap: 2px; }
  .ch .label { font-size: 10.5px; color: var(--ink); }
  .eqn { font-size: 15px; color: var(--ink-2); }
  .eqn sub, .cf sub, .tsym :global(sub) { font-size: 70%; }
  .cmp svg { display: block; overflow: visible; touch-action: none; cursor: crosshair; }
  .ring { fill: var(--bg); stroke: var(--line); stroke-width: 1.2; }
  .axis { stroke: var(--coral); stroke-dasharray: 2 4; stroke-opacity: 0.6; }
  .axis.cls { stroke: var(--blue); }
  .ref { stroke: var(--coral); stroke-width: 1.4; stroke-opacity: 0.7; }
  .ref.cls { stroke: var(--blue); }
  .rl { font-family: var(--serif); font-style: italic; font-size: 15px; fill: var(--coral-ink); }
  .rl.cls { fill: var(--blue); }
  .rl .sb { font-family: var(--mono); font-style: normal; font-size: 10px; }
  .floor { stroke: #cfc8bb; stroke-width: 7; stroke-linecap: round; }
  .alg { stroke: var(--ink); stroke-width: 4; stroke-linecap: round; opacity: 0.8; }
  .drop { stroke: var(--ink-2); stroke-dasharray: 2 2.5; stroke-width: 1; }
  .atom circle { transition: r 0.15s; }
  .atom text { font-family: var(--mono); font-size: 10.5px; }
  .atom.attr circle { fill: var(--coral); }
  .atom.attr text { fill: var(--coral-ink); }
  .atom.cls circle { fill: var(--blue); }
  .atom.cls text { fill: var(--blue); }
  .atom.dim { opacity: 0.35 !important; }
  .vec { stroke: var(--ink); stroke-width: 2.4; }
  .knob { cursor: grab; outline: none; }
  .knob .k { fill: var(--ink); stroke: var(--surface); stroke-width: 2; }
  .knob:focus-visible .k { stroke: var(--blue); stroke-width: 3; }
  .cf { display: flex; gap: 16px; font-size: 14.5px; color: var(--ink-2); margin-top: 2px; }
  .cf b { font-weight: 600; color: var(--ink); font-family: var(--mono); font-size: 13px; }
  .score { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 7px; padding-top: 4px; }
  .trow { display: grid; grid-template-columns: 54px 112px minmax(0, 1fr) 62px; align-items: center; gap: 10px; }
  .trow.head { display: block; margin-bottom: 4px; }
  .trow.head .label { font-size: 10.5px; color: var(--ink); }
  .tsym { font-family: var(--serif); font-size: 17px; color: var(--ink); }
  .tname { font-family: var(--mono); font-size: 10.5px; color: var(--muted); }
  .tbar { position: relative; height: 10px; border-radius: 5px; background: var(--line-soft); display: flex; overflow: hidden; }
  .fill { display: block; height: 100%; background: var(--ink-2); border-radius: 5px; transition: width 0.3s cubic-bezier(0.3, 0.7, 0.2, 1); }
  .fill.s { background: var(--ink); }
  .fill.s.rm { background: var(--blue); }
  .ga { display: block; height: 100%; background: var(--coral); transition: width 0.3s; }
  .gc { display: block; height: 100%; background: var(--blue-soft); transition: width 0.3s; }
  .tbar.off .ga { background: #cfc8bb; }
  .tval { font-family: var(--mono); font-size: 12.5px; color: var(--ink); text-align: right; }
  .gsl { accent-color: var(--ink); min-height: 28px; width: 100%; margin: 0; }
  .total { border-top: 1px solid var(--line); padding-top: 9px; margin-top: 2px; }
  .total .tval { font-weight: 600; }
  .keyl { margin: 0; font-family: var(--mono); font-size: 10px; color: var(--muted); display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
  .sw { display: inline-block; width: 10px; height: 10px; border-radius: 2px; }
  .sw.a { background: var(--coral); }
  .sw.c { background: var(--blue-soft); margin-left: 8px; }
  .rank { margin-top: 10px; }
  .rank svg { display: block; overflow: visible; }
  .hb { fill: #d6d0c4; }
  .hb.top { fill: #9f998e; }
  .hax { stroke: var(--line); }
  .cutl { stroke: var(--ink-2); stroke-dasharray: 2 2; }
  .mk { transition: transform 0.3s cubic-bezier(0.3, 0.7, 0.2, 1); }
  .mk path { fill: var(--ink); }
  .mk path.rm { fill: var(--blue); }
  .cap { font-family: var(--mono); font-size: 10px; fill: var(--muted); }
  .cap .sb { font-size: 75%; }
  .verdict { margin: 6px 0 0; font-size: 15px; color: var(--ink-2); line-height: 1.4; }
  .verdict b { font-weight: 600; color: var(--ink); }
  .verdict b.rm { color: var(--blue); }
  .sum { margin: 16px 0 0; font-size: 15.5px; line-height: 1.5; color: var(--ink-2); font-style: italic; min-height: 3em; max-width: 820px; }
  @media (max-width: 760px) {
    .main { flex-direction: column; align-items: center; gap: 18px; }
    .score { width: 100%; }
    .trow { grid-template-columns: 44px 92px minmax(0, 1fr) 50px; gap: 8px; }
    .chips button { padding: 6px 11px; min-height: 36px; font-size: 13.5px; }
  }
</style>
