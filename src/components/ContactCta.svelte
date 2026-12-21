<script>
  // "Get in touch": a pill that opens a mail, with the arrow and label rolling on hover and a gentle
  // pull toward the pointer; beside it, the address itself, copied on click.
  import { EMAIL } from '../data/site.js';
  let { label = 'Get in touch', tone = 'ink' } = $props();

  let pill = $state(null);
  let dx = $state(0), dy = $state(0);
  let copied = $state(false);
  let timer;

  function pull(e) {
    if (e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = pill.getBoundingClientRect();
    dx = ((e.clientX - (r.left + r.width / 2)) / r.width) * 10;
    dy = ((e.clientY - (r.top + r.height / 2)) / r.height) * 8;
  }
  function release() { dx = 0; dy = 0; }
  async function copy() {
    try { await navigator.clipboard.writeText(EMAIL); } catch { return; }
    copied = true;
    clearTimeout(timer);
    timer = setTimeout(() => (copied = false), 1800);
  }
</script>

<div class="cta" class:light={tone === 'light'}>
  <a bind:this={pill} class="pill" href="mailto:{EMAIL}" onpointermove={pull} onpointerleave={release}
    style:transform="translate({dx}px, {dy}px)">
    <span class="roll" aria-hidden="true"><span>{label}</span><span>{label}</span></span>
    <span class="sr">{label}, write to {EMAIL}</span>
    <span class="ball" aria-hidden="true">
      <svg viewBox="0 0 16 16" class="a a1"><path d="M4 12 L12 4 M6 4 H12 V10" /></svg>
      <svg viewBox="0 0 16 16" class="a a2"><path d="M4 12 L12 4 M6 4 H12 V10" /></svg>
    </span>
  </a>
  <button class="copy" onclick={copy} aria-live="polite">
    <span class="addr">{EMAIL}</span>
    <span class="state" class:done={copied}>{copied ? 'Copied ✓' : 'Copy'}</span>
  </button>
</div>

<style>
  .cta { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 22px; }
  .pill {
    display: inline-flex; align-items: center; gap: 14px; padding: 8px 8px 8px 24px; min-height: 56px;
    border-radius: 999px; background: var(--ink); color: #ffffff; text-decoration: none;
    transition: transform 0.25s cubic-bezier(0.2, 0.7, 0.2, 1), background 0.3s, box-shadow 0.3s;
    box-shadow: 0 1px 0 rgba(21, 26, 31, 0.08), 0 8px 24px -12px rgba(21, 26, 31, 0.45);
  }
  .pill:hover { color: #ffffff; background: #000000; box-shadow: 0 1px 0 rgba(21, 26, 31, 0.08), 0 14px 30px -12px rgba(21, 26, 31, 0.55); }
  .roll { position: relative; display: inline-block; overflow: hidden; height: 1.3em; line-height: 1.3em; font-family: var(--mono); font-size: 13px; letter-spacing: 0.06em; text-transform: uppercase; }
  .roll span { display: block; transition: transform 0.45s cubic-bezier(0.7, 0, 0.2, 1); }
  .roll span + span { position: absolute; left: 0; top: 100%; }
  .pill:hover .roll span, .pill:focus-visible .roll span { transform: translateY(-100%); }
  .ball { position: relative; width: 40px; height: 40px; border-radius: 50%; background: var(--surface); overflow: hidden; flex: 0 0 auto; transition: transform 0.35s cubic-bezier(0.2, 0.7, 0.2, 1), background 0.3s; }
  .pill:hover .ball { transform: scale(1.08); background: var(--rose-wash); }
  .a { position: absolute; inset: 12px; width: 16px; height: 16px; fill: none; stroke: var(--ink); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; transition: transform 0.45s cubic-bezier(0.7, 0, 0.2, 1); }
  .a2 { transform: translate(-28px, 28px); }
  .pill:hover .a1, .pill:focus-visible .a1 { transform: translate(28px, -28px); }
  .pill:hover .a2, .pill:focus-visible .a2 { transform: translate(0, 0); }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

  .copy { display: inline-flex; align-items: baseline; gap: 10px; border: 0; background: none; padding: 6px 0; color: var(--ink-2); text-align: left; }
  .addr { font-family: var(--serif); font-size: 17px; border-bottom: 1px solid var(--line); transition: border-color 0.3s; overflow-wrap: anywhere; }
  .copy:hover .addr { border-color: var(--ink); }
  .state { font-family: var(--mono); font-size: 11px; letter-spacing: 0.06em; text-transform: uppercase; color: var(--faint); transition: color 0.3s; white-space: nowrap; }
  .copy:hover .state { color: var(--ink); }
  .state.done { color: var(--blue); }

  @media (prefers-reduced-motion: reduce) {
    .pill, .roll span, .a, .ball { transition: none; }
  }
</style>
