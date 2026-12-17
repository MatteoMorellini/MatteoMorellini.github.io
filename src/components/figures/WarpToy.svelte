<script>
  // Schematic, not a measurement: a toy GPU with 16 warps of 32 lanes processing 512 rows.
  // Each lane does one multiply-add per step. We count steps until every row is done.
  const LANES = 32, WARPS = 16, ROWS = 512;
  let longLen = $state(4096);
  let mode = $state('vector');

  // Row lengths: short rows of 2..12, row 9 is the long one.
  const shortLens = Array.from({ length: ROWS }, (_, i) => 2 + ((i * 7 + 3) % 11));
  const lens = $derived(shortLens.map((l, i) => (i === 9 ? longLen : l)));
  const total = $derived(lens.reduce((a, b) => a + b, 0));

  function simulate(mode, lens) {
    // returns per-warp busy timelines: array of WARPS arrays of {t0, t1, util}
    const warps = Array.from({ length: WARPS }, () => ({ t: 0, segs: [] }));
    const nextWarp = () => warps.reduce((a, b) => (b.t < a.t ? b : a));
    if (mode === 'scalar') {
      // one thread per row: a warp takes 32 rows and runs until its longest row ends
      for (let s = 0; s < lens.length; s += LANES) {
        const group = lens.slice(s, s + LANES);
        const dur = Math.max(...group);
        const w = nextWarp();
        w.segs.push({ t0: w.t, t1: w.t + dur, util: group.reduce((a, b) => a + b, 0) / (dur * LANES), long: group.includes(longLen) && longLen > 12 });
        w.t += dur;
      }
    } else {
      // vector: one warp per row. chunked: rows longer than CH split into chunks across warps.
      const CH = 128;
      const jobs = [];
      lens.forEach((l) => {
        if (mode === 'chunked' && l > CH) for (let o = 0; o < l; o += CH) jobs.push({ n: Math.min(CH, l - o), long: true });
        else jobs.push({ n: l, long: l > 12 });
      });
      for (const j of jobs) {
        const dur = Math.ceil(j.n / LANES);
        const w = nextWarp();
        w.segs.push({ t0: w.t, t1: w.t + dur, util: j.n / (dur * LANES), long: j.long });
        w.t += dur;
      }
    }
    const end = Math.max(...warps.map((w) => w.t));
    return { warps, end };
  }

  const sims = $derived({
    scalar: simulate('scalar', lens),
    vector: simulate('vector', lens),
    chunked: simulate('chunked', lens),
  });
  const s = $derived(sims[mode]);
  const util = $derived(total / (s.end * LANES * WARPS));
  const worst = $derived(s.end);
  const maxEnd = $derived(Math.max(sims.scalar.end, sims.vector.end, sims.chunked.end));
  const MODES = [
    { k: 'scalar', l: 'Thread per row' },
    { k: 'vector', l: 'Warp per row' },
    { k: 'chunked', l: 'Long rows chunked' },
  ];
</script>

<div class="wt">
  <div class="controls">
    <div class="seg" role="group" aria-label="Strategy">
      {#each MODES as m}<button aria-pressed={mode === m.k} onclick={() => (mode = m.k)}>{m.l}</button>{/each}
    </div>
    <label class="slider">
      <span class="label">Longest row · <b class="num">{longLen.toLocaleString('en')}</b> non-zeros</span>
      <input type="range" min="3" max="14" step="1" value={Math.log2(longLen)} oninput={(e) => (longLen = 2 ** +e.currentTarget.value)} />
    </label>
  </div>

  <div class="gantt" aria-label="Timeline of sixteen warps">
    {#each s.warps as w, i}
      <div class="lane">
        <span class="wl label">{i === 0 || i === WARPS - 1 ? `Warp ${i + 1}` : ''}</span>
        <div class="track">
          {#each w.segs as g}
            <span
              class="seg-b"
              class:long={g.long}
              style:left="{(g.t0 / worst) * 100}%"
              style:width="{Math.max(0.15, ((g.t1 - g.t0) / worst) * 100)}%"
              style:opacity={0.35 + 0.65 * g.util}
            ></span>
          {/each}
          <span class="end" style:left="{(w.t / worst) * 100}%"></span>
        </div>
      </div>
    {/each}
    <div class="axis label"><span>0</span><span>{s.end.toLocaleString('en')} steps</span></div>
  </div>

  <div class="cmp">
    {#each MODES as m}
      <button class="cr" class:on={mode === m.k} onclick={() => (mode = m.k)}>
        <span class="label">{m.l}</span>
        <span class="ct"><span class="cb" style:width="{(Math.log10(sims[m.k].end) / Math.log10(maxEnd)) * 100}%"></span></span>
        <span class="cv num">{sims[m.k].end.toLocaleString('en')}</span>
      </button>
    {/each}
    <span class="label cnote">Steps to finish, log scale</span>
  </div>

  <div class="nums">
    <div><span class="n num">{s.end.toLocaleString('en')}</span><span class="d">steps until the last row is done</span></div>
    <div><span class="n num">{(util * 100).toFixed(0)}%</span><span class="d">of lanes doing useful work</span></div>
    <div><span class="n num">{(s.end / sims.chunked.end).toFixed(1)}×</span><span class="d">slower than chunking long rows</span></div>
  </div>
</div>

<style>
  .controls { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 16px 28px; margin-bottom: 22px; }
  .seg button { font-size: 11px; padding: 8px 12px; min-height: 38px; text-transform: none; }
  .slider { display: flex; flex-direction: column; gap: 6px; flex: 1 1 240px; max-width: 360px; }
  .slider .label { font-size: 11px; }
  .slider b { color: var(--ink); font-weight: 500; }
  input[type='range'] { width: 100%; accent-color: var(--blue); }
  .gantt { display: flex; flex-direction: column; gap: 3px; }
  .lane { display: grid; grid-template-columns: 64px 1fr; align-items: center; gap: 10px; }
  .wl { font-size: 10px; }
  .track { position: relative; height: 9px; background: var(--line-soft); border-radius: 4px; overflow: hidden; }
  .seg-b { position: absolute; top: 1px; bottom: 1px; background: var(--blue); border-radius: 2px; box-shadow: inset -1px 0 0 var(--surface); transition: left 0.35s ease, width 0.35s ease; }
  .seg-b.long { background: var(--coral); }
  .end { position: absolute; top: 0; bottom: 0; border-left: 1.5px solid var(--ink); transition: left 0.35s ease; }
  .axis { display: flex; justify-content: space-between; margin-left: 74px; font-size: 10px; }
  .cmp { display: flex; flex-direction: column; gap: 6px; margin-top: 20px; }
  .cr { display: grid; grid-template-columns: 150px 1fr 64px; gap: 10px; align-items: center; border: 0; background: none; padding: 2px 0; text-align: left; }
  .cr .label { font-size: 10px; }
  .ct { height: 10px; background: var(--line-soft); border-radius: 0 5px 5px 0; }
  .cb { display: block; height: 100%; background: #b8b2a7; border-radius: 0 5px 5px 0; transition: width 0.35s ease; }
  .cr.on .cb { background: var(--ink); }
  .cr.on .label { color: var(--ink); }
  .cv { font-family: var(--mono); font-size: 12px; text-align: right; }
  .cnote { font-size: 9px; margin-left: 160px; }
  .nums { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; margin-top: 22px; }
  .n { display: block; font-family: var(--display); font-size: 40px; line-height: 1; color: var(--ink); }
  .d { display: block; font-size: 14px; color: var(--muted); margin-top: 4px; }
</style>
