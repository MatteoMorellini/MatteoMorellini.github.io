<script>
  // "Get in touch": an outlined pill that opens a mail, its label rolling on hover, with a gentle pull toward the
  // pointer; beside it, the address itself, copied on click. Outlined, since Fig. 0's button beside it is solid.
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
  </a>
  <button class="copy" onclick={copy} aria-live="polite">
    <span class="addr">{EMAIL}</span>
    <span class="state" class:done={copied}>{copied ? 'Copied ✓' : 'Copy'}</span>
  </button>
</div>

<style>
  .cta { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 22px; }
  .pill {
    display: inline-flex; align-items: center; padding: 0 22px; min-height: 44px;
    border: 1px solid var(--ink); border-radius: 999px; color: var(--ink); text-decoration: none;
    transition: transform 0.25s cubic-bezier(0.2, 0.7, 0.2, 1), background 0.3s, color 0.3s;
  }
  .pill:hover { background: var(--ink); color: #ffffff; }
  .roll { position: relative; display: inline-block; overflow: hidden; height: 1.3em; line-height: 1.3em; font-family: var(--serif); font-size: 17px; }
  .roll span { display: block; transition: transform 0.45s cubic-bezier(0.7, 0, 0.2, 1); }
  .roll span + span { position: absolute; left: 0; top: 100%; }
  .pill:hover .roll span, .pill:focus-visible .roll span { transform: translateY(-100%); }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

  .copy { display: inline-flex; align-items: baseline; gap: 10px; border: 0; background: none; padding: 6px 0; color: var(--ink-2); text-align: left; }
  .addr { font-family: var(--serif); font-size: 17px; border-bottom: 1px solid var(--line); transition: border-color 0.3s; overflow-wrap: anywhere; }
  .copy:hover .addr { border-color: var(--ink); }
  .state { font-family: var(--serif); font-size: 14px; color: var(--faint); transition: color 0.3s; white-space: nowrap; }
  .copy:hover .state { color: var(--ink); }
  .state.done { color: var(--blue); }

  @media (prefers-reduced-motion: reduce) {
    .pill, .roll span { transition: none; }
  }
</style>
