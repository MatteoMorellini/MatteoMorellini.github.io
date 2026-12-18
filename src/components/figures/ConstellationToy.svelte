<script>
  // Shazam-style fingerprinting on a synthetic clip, computed live:
  // peaks = loudest bin per frame in each of six frequency bands; hashes = (f1, f2, Δt) pairs
  // from an anchor to the next FAN peaks in a forward zone. Noise is added at the chosen SNR.
  const T = 48, F = 64, FAN = 3, ZONE = 6, THRESH = 0.3;
  const BANDS = [0, 4, 8, 14, 24, 40, 64];
  let snr = $state(20);
  let anchor = $state(null);
  let canvas;

  function rng(s) { return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296); }
  // clean "music": a melody with two harmonics plus a bass line and a few percussive frames
  const clean = (() => {
    const S = Array.from({ length: T }, () => new Float32Array(F));
    const mel = [18, 18, 21, 23, 23, 21, 18, 16];
    for (let t = 0; t < T; t++) {
      const f0 = mel[Math.floor(t / 6) % mel.length];
      for (const [f, a] of [[f0, 1], [f0 * 2, 0.55], [Math.round(f0 * 2.9), 0.3], [5 + (Math.floor(t / 12) % 2) * 2, 0.8]]) {
        for (let k = -1; k <= 1; k++) if (f + k >= 0 && f + k < F) S[t][f + k] += a * (k === 0 ? 1 : 0.35);
      }
      if (t % 8 === 4) for (let f = 30; f < F; f++) S[t][f] += 0.18 * Math.exp(-(f - 30) / 20);
    }
    return S;
  })();
  const noiseField = (() => {
    const r = rng(42);
    return Array.from({ length: T }, () => Float32Array.from({ length: F }, () => {
      const u = Math.max(1e-9, r()), v = r();
      return Math.abs(Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v));
    }));
  })();
  const pClean = clean.reduce((a, row) => a + row.reduce((b, x) => b + x * x, 0), 0);
  const pNoise = noiseField.reduce((a, row) => a + row.reduce((b, x) => b + x * x, 0), 0);

  const spec = $derived.by(() => {
    const g = Math.sqrt(pClean / (pNoise * 10 ** (snr / 10)));
    return clean.map((row, t) => row.map((x, f) => x + g * noiseField[t][f]));
  });
  function peaksOf(S) {
    const out = [];
    for (let t = 0; t < T; t++) for (let b = 0; b < 6; b++) {
      let bf = BANDS[b], bv = -1;
      for (let f = BANDS[b]; f < BANDS[b + 1]; f++) if (S[t][f] > bv) { bv = S[t][f]; bf = f; }
      if (bv >= THRESH) out.push({ t, f: bf, b });
    }
    return out;
  }
  function hashesOf(P) {
    const H = [];
    P.forEach((a, i) => {
      const targets = P.filter((p) => p.t > a.t && p.t <= a.t + ZONE && p.b >= a.b).slice(0, FAN);
      targets.forEach((p) => H.push({ a: i, key: `${a.f}|${p.f}|${p.t - a.t}@${a.t}`, f1: a.f, f2: p.f, dt: p.t - a.t, p }));
    });
    return H;
  }
  const cleanPeaks = peaksOf(clean);
  const cleanHashes = new Set(hashesOf(cleanPeaks).map((h) => h.key));
  const peaks = $derived(peaksOf(spec));
  const hashes = $derived(hashesOf(peaks));
  const kept = $derived(hashes.filter((h) => cleanHashes.has(h.key)).length);
  const cleanSet = new Set(cleanPeaks.map((p) => p.t + '|' + p.f));
  const peakSet = $derived(new Set(peaks.map((p) => p.t + '|' + p.f)));
  const peakKept = $derived(cleanPeaks.filter((p) => peakSet.has(p.t + '|' + p.f)).length);
  const spurious = $derived(peaks.filter((p) => !cleanSet.has(p.t + '|' + p.f)).length);
  // the song's peaks that the noise displaced: drawn as hollow rings where they used to be
  const lost = $derived(cleanPeaks.filter((p) => !peakSet.has(p.t + '|' + p.f)));
  const sel = $derived(anchor === null ? [] : hashes.filter((h) => h.a === anchor));

  $effect(() => {
    const S = spec;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(T, F);
    let mx = 0;
    for (const row of S) for (const x of row) mx = Math.max(mx, x);
    for (let t = 0; t < T; t++) for (let f = 0; f < F; f++) {
      const v = Math.min(1, Math.sqrt(S[t][f] / mx));
      const i = ((F - 1 - f) * T + t) * 4;
      // neutral ramp from the page background to warm grey, so blue (song) and coral (noise) peaks stand out
      img.data[i] = 250 + (122 - 250) * v; img.data[i + 1] = 248 + (116 - 248) * v; img.data[i + 2] = 243 + (106 - 243) * v; img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  });
  const X = (t) => ((t + 0.5) / T) * 100;
  const Y = (f) => ((F - 0.5 - f) / F) * 100;
</script>

<div class="ct">
  <div class="controls">
    <label class="slider">
      <span class="label">Signal-to-noise ratio · <b class="num">{snr} dB</b></span>
      <input type="range" min="-10" max="30" step="1" bind:value={snr} />
    </label>
    <ul class="nums" aria-label="Legend and counts">
      <li><i class="key song" aria-hidden="true"></i><span><b class="num">{peakKept}</b> of the song’s {cleanPeaks.length} peaks found</span></li>
      <li><i class="key ring" aria-hidden="true"></i><span><b class="num">{lost.length}</b> lost to the noise</span></li>
      <li><i class="key noise" aria-hidden="true"></i><span><b class="num">{spurious}</b> peaks picked from noise</span></li>
      <li class="hm"><span><b class="num">{Math.round((kept / cleanHashes.size) * 100)}%</b> of hashes still match</span></li>
    </ul>
  </div>

  <div class="plot">
    <canvas bind:this={canvas} width={T} height={F} aria-hidden="true"></canvas>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" class="ov" role="img" aria-label="Spectrogram with the peaks picked from it; select a peak to see its hashes.">
      {#each BANDS.slice(1, -1) as b}<line x1="0" x2="100" y1={Y(b - 0.5)} y2={Y(b - 0.5)} class="band" />{/each}
      {#each sel as h}<line x1={X(peaks[h.a].t)} y1={Y(peaks[h.a].f)} x2={X(h.p.t)} y2={Y(h.p.f)} class="link" class:bad={!cleanHashes.has(h.key)} />{/each}
    </svg>
    <div class="dots">
      {#each lost as p (p.t + '|' + p.f)}<span class="gone" style:left="{X(p.t)}%" style:top="{Y(p.f)}%" aria-hidden="true"></span>{/each}
      {#each peaks as p, i}
        <button
          class="pk"
          class:moved={!cleanSet.has(p.t + '|' + p.f)}
          class:on={anchor === i}
          style:left="{X(p.t)}%"
          style:top="{Y(p.f)}%"
          aria-label="Peak at frame {p.t}, bin {p.f}"
          onpointerenter={() => (anchor = i)}
          onfocus={() => (anchor = i)}
        ></button>
      {/each}
    </div>
    <span class="axl label">time →</span>
    <span class="ayl label">frequency →</span>
  </div>

  <div class="readout">
    {#if sel.length}
      <span class="label">Hashes from this anchor</span>
      <span class="hs num">
        {#each sel as h}<code class:bad={!cleanHashes.has(h.key)}>({h.f1}, {h.f2}, Δt={h.dt})</code>{/each}
      </span>
    {:else}
      <span class="muted">Hover a peak to see the hashes it anchors: <span class="b">blue</span> ones still match the clean recording, <span class="c">coral</span> ones no longer do.</span>
    {/if}
  </div>
</div>

<style>
  .controls { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 14px 28px; margin-bottom: 16px; }
  .slider { display: flex; flex-direction: column; gap: 6px; flex: 1 1 240px; max-width: 360px; }
  .slider .label { font-size: 11px; }
  .slider b { color: var(--ink); font-weight: 500; }
  input[type='range'] { width: 100%; accent-color: var(--blue); }
  .nums { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: auto auto; gap: 5px 22px; font-size: 15px; line-height: 1.3; color: var(--muted); }
  .nums li { display: flex; align-items: center; gap: 8px; }
  .nums b { color: var(--ink); font-weight: 500; font-family: var(--mono); font-size: 13px; }
  .nums .hm { padding-left: 17px; }
  .key { flex: 0 0 auto; width: 9px; height: 9px; border-radius: 50%; }
  .key.song { background: var(--blue); }
  .key.noise { background: var(--coral); }
  .key.ring { box-shadow: inset 0 0 0 1.5px var(--blue); }
  .plot { position: relative; aspect-ratio: 3 / 1; margin: 0 0 22px 18px; }
  @media (max-width: 760px) { .plot { aspect-ratio: 1.8 / 1; } .pk, .gone { width: 6px; height: 6px; margin: -3px 0 0 -3px; } .pk { box-shadow: 0 0 0 1px var(--surface); } }
  canvas { position: absolute; inset: 0; width: 100%; height: 100%; image-rendering: pixelated; border-radius: 6px; }
  .ov { position: absolute; inset: 0; width: 100%; height: 100%; }
  .band { stroke: var(--surface); stroke-width: 0.4; vector-effect: non-scaling-stroke; stroke-dasharray: 2 2; }
  .link { stroke: var(--blue); stroke-width: 1.5; vector-effect: non-scaling-stroke; }
  .link.bad { stroke: var(--coral); }
  .dots { position: absolute; inset: 0; }
  .pk { position: absolute; width: 8px; height: 8px; margin: -4px 0 0 -4px; padding: 0; border: 0; border-radius: 50%; background: var(--blue); box-shadow: 0 0 0 1.5px var(--surface); cursor: pointer; }
  .pk.moved { background: var(--coral); }
  .pk.on { width: 12px; height: 12px; margin: -6px 0 0 -6px; box-shadow: 0 0 0 2px var(--surface), 0 0 0 3.5px var(--ink); }
  .gone { position: absolute; width: 8px; height: 8px; margin: -4px 0 0 -4px; border-radius: 50%; box-shadow: inset 0 0 0 1.5px var(--blue), 0 0 0 1px rgba(255, 255, 255, 0.7); pointer-events: none; }
  .axl { position: absolute; right: 0; bottom: -20px; font-size: 10px; }
  .ayl { position: absolute; left: -20px; bottom: 0; transform: rotate(-90deg); transform-origin: left bottom; font-size: 10px; white-space: nowrap; }
  .readout { min-height: 52px; font-size: 15px; line-height: 1.5; display: flex; flex-direction: column; gap: 6px; }
  .readout .label { font-size: 10px; }
  .hs { display: flex; flex-wrap: wrap; gap: 6px; }
  code { font-family: var(--mono); font-size: 12px; background: var(--wash); padding: 3px 7px; border-radius: 6px; }
  code.bad { color: var(--coral-ink); background: var(--coral-wash); }
  .muted { color: var(--muted); }
  .muted .b { color: var(--blue); }
  .muted .c { color: var(--coral-ink); }
  @media (max-width: 600px) { .nums { grid-template-columns: 1fr; } .nums .hm { padding-left: 17px; } }
</style>
