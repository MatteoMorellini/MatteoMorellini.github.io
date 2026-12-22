<script>
  // Fig. 2: the 500 queries of one condition, one dot each, for both recognisers; misses in rose.
  // Counts come from Table 3 of the report; which dots are misses is only arranged for display.
  // Below: real misidentifications from the benchmark logs, and where each method spends its time.
  import { CONDITIONS, TIMING, MISHEARD } from '../../data/songfinder.js';

  const GROUPS = [
    { g: 'Clean crop', items: [[0, '10 s'], [1, '5 s'], [2, '3 s']] },
    { g: 'Background noise', items: [[3, '10 dB'], [4, '5 dB'], [5, '0 dB']] },
    { g: 'Room', items: [[6, 'Reverb'], [7, 'Reverb + noise (5 dB SNR)']] },
  ];
  const N = 500;
  // a fixed shuffle per method: misses fill its slots in order, so a harder condition only adds rose dots
  function ranks(seed) {
    const a = [...Array(N).keys()];
    let s = seed;
    for (let i = N - 1; i > 0; i--) {
      s = (s * 1664525 + 1013904223) % 4294967296;
      const j = Math.floor((s / 4294967296) * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    const r = new Array(N);
    a.forEach((q, k) => (r[q] = k));
    return r;
  }
  const METHODS = [
    { key: 'shazam', name: 'Shazam-style', front: 'fingerprint', back: 'match hashes and vote', rank: ranks(7) },
    { key: 'grafp', name: 'GraFP', front: 'embed', back: 'nearest-neighbour search', rank: ranks(23) },
  ];
  const TMAX = 480;

  let ci = $state(7);
  const c = $derived(CONDITIONS[ci]);
  const missed = (m) => Math.round(N * (1 - c[m.key][0] / 100));
</script>

<div class="cx">
  <div class="conds" role="group" aria-label="Query condition">
    {#each GROUPS as G}
      <div class="grp">
        <span class="gl label">{G.g}</span>
        <div class="opts">
          {#each G.items as [i, l]}
            <button aria-pressed={ci === i} onclick={() => (ci = i)}>{l}</button>
          {/each}
        </div>
      </div>
    {/each}
  </div>

  <div class="panels">
    {#each METHODS as m}
      {@const w = missed(m)}
      <section class="pan">
        <header>
          <span class="label">{m.name} · adjusted</span>
          <span class="score"><b class="num">{N - w}</b><span class="of">of 500 found</span></span>
          <span class="miss num" class:zero={w === 0}>{w} missed</span>
        </header>
        <div class="waffle" role="img" aria-label="{m.name}: {N - w} of 500 queries identified after adjustment for shared audio, {w} missed">
          {#each m.rank as r}<i class:x={r < w} style:--d="{Math.min(r, 100) * 3}ms"></i>{/each}
        </div>
        <div class="mis">
          {#if w === 0}
            <p class="none">Every query found.</p>
          {:else}
            {#each MISHEARD[m.key][ci] as [a, s, b, u]}
              <p><span class="played">{a}, <i>{s}</i></span> <span class="arr">heard as</span> <span class="heard">{b}, <i>{u}</i></span></p>
            {/each}
          {/if}
        </div>
      </section>
    {/each}
  </div>

  <div class="time">
    <p class="label tl">Query time excluding audio loading</p>
    {#each METHODS as m}
      {@const t = TIMING[m.key][ci]}
      <div class="trow">
        <span class="tn">{m.name}</span>
        <span class="bar" role="img" aria-label="{m.name}: {Math.round(t[2])} ms, of which {Math.round(t[0])} ms to {m.front} and {Math.round(t[1])} ms to {m.back}">
          <i class="fe" style:width="{(t[0] / TMAX) * 100}%"></i><i class="be" style:width="{((t[2] - t[0]) / TMAX) * 100}%"></i>
          <span class="tv num" style:left="{(t[2] / TMAX) * 100}%">{Math.round(t[2])} ms</span>
        </span>
      </div>
    {/each}
    <p class="tkey"><span><i class="fe"></i>Build fingerprint</span><span><i class="be"></i>Search index and other overhead</span></p>
  </div>
</div>

<style>
  .conds { display: flex; flex-wrap: wrap; gap: 14px 34px; margin-bottom: 26px; }
  .grp { display: flex; flex-direction: column; gap: 6px; }
  .gl { font-size: 13px; }
  .opts { display: flex; gap: 4px; }
  .opts button {
    font: inherit; font-size: 16px; color: var(--muted); background: none; border: 0; cursor: pointer;
    padding: 4px 8px 6px; margin-left: -8px; margin-right: 6px; border-radius: 6px; position: relative;
  }
  .opts button:hover { color: var(--ink); background: var(--wash); }
  .opts button[aria-pressed='true'] { color: var(--ink); }
  .opts button[aria-pressed='true']::after { content: ''; position: absolute; left: 8px; right: 8px; bottom: 1px; height: 2px; border-radius: 2px; background: var(--ink); }

  .panels { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 26px 40px; }
  .pan { margin: 0; }
  header { display: grid; grid-template-columns: 1fr auto; align-items: baseline; row-gap: 2px; margin-bottom: 12px; }
  header .label { grid-column: 1 / -1; font-size: 14px; color: var(--ink); }
  .score { display: flex; align-items: baseline; gap: 8px; }
  .score b { font-family: var(--display); font-weight: 400; font-size: 38px; line-height: 1; color: var(--ink); }
  .of { font-size: 15px; color: var(--muted); }
  .miss { font-family: var(--serif); font-size: 15px; color: var(--rose-ink); font-variant-numeric: lining-nums; }
  .miss.zero { color: var(--faint); }

  .waffle { display: grid; grid-template-columns: repeat(50, 1fr); gap: 2px; }
  @media (max-width: 900px) { .waffle { grid-template-columns: repeat(25, 1fr); gap: 3px; } }
  .waffle i { aspect-ratio: 1; border-radius: 50%; background: #d3d8de; transition: background-color 0.35s ease var(--d), transform 0.35s ease var(--d); }
  .waffle i.x { background: var(--rose); transform: scale(1.12); }

  .mis { margin-top: 12px; min-height: 4.2em; font-size: 14.5px; line-height: 1.35; color: var(--ink-2); }
  .mis p { margin: 0 0 7px; }
  .mis i { font-style: italic; }
  .arr { font-family: var(--serif); font-size: 12.5px; color: var(--faint); margin: 0 2px; font-variant-numeric: lining-nums; }
  .heard { color: var(--rose-ink); }
  .none { color: var(--muted); }

  .time { margin-top: 18px; padding-top: 18px; border-top: 1px solid var(--line); }
  .tl { font-size: 13px; margin: 0 0 10px; }
  .trow { display: grid; grid-template-columns: 110px 1fr; gap: 12px; align-items: center; height: 28px; }
  .tn { font-size: 15px; color: var(--ink-2); }
  .bar { position: relative; display: flex; gap: 2px; height: 12px; margin-right: 64px; }
  .bar i { display: block; height: 100%; transition: width 0.45s cubic-bezier(0.3, 0.7, 0.2, 1); }
  .bar .fe { border-radius: 4px 0 0 4px; }
  .bar .be { border-radius: 0 4px 4px 0; }
  .fe { background: #c3cad1; }
  .be { background: var(--ink-2); }
  .tv { position: absolute; top: 50%; transform: translateY(-50%); margin-left: 10px; font-family: var(--mono); font-size: 12px; color: var(--ink); white-space: nowrap; transition: left 0.45s cubic-bezier(0.3, 0.7, 0.2, 1); }
  .tkey { display: flex; flex-wrap: wrap; gap: 4px 22px; margin: 10px 0 0; font-size: 14px; color: var(--muted); }
  .tkey span { display: inline-flex; align-items: center; gap: 7px; }
  .tkey i { display: inline-block; width: 14px; height: 8px; border-radius: 2px; }

  @media (prefers-reduced-motion: reduce) {
    .waffle i, .bar i, .tv { transition: none; }
  }
  @media (max-width: 600px) {
    .conds { gap: 12px 24px; }
    .opts button { font-size: 15px; }
    .trow { grid-template-columns: 92px 1fr; }
    .tn { font-size: 14px; }
  }
</style>
