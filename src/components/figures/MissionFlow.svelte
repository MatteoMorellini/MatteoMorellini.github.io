<script>
  // Fig. 2: the 25 evaluation missions (src/spec/_llm-mission-evaluation.spec.ts) as readable text; pick one
  // and follow it across the boundary: what the model returns (class, then typed calls), where it is checked,
  // and what the agent's deterministic code does with it. Per-class results are Table 1 of the report.
  import { MISSIONS, CALLS, RESULTS } from '../../data/missions.js';

  const CLASSES = {
    1: { name: 'Atomic', d: 'a one-off request' },
    2: { name: 'Persistent', d: 'a standing rule that changes how plans score' },
    3: { name: 'Collaborative', d: 'a task for both agents' },
  };
  const DEST = { reply: 'Answer', planner: 'New planner option', rule: 'Standing score rule', team: 'Teammate protocol' };

  let sel = $state(9);
  let tick = $state(0);
  const M = $derived(MISSIONS[sel]);
  const C = $derived(CALLS[M.id]);
  const R = $derived(RESULTS[M.level]);
  // chip names: the test names of the evaluation suite, e.g. level-1-computed-move -> "Computed move"
  const short = (id) => { const t = id.replace(/^level-\d-/, '').replace(/-/g, ' '); return t[0].toUpperCase() + t.slice(1); };
  function pick(i) { if (i !== sel) { sel = i; tick++; } }
</script>

<div class="mf">
  <div class="pick">
    <p class="ph"><span class="label">Pick a mission</span> <span class="phd">25 messages from the evaluation suite, named as in its tests; each is sent to the agent mid-game</span></p>
    {#each [1, 2, 3] as lv}
      <div class="grp" role="group" aria-label="{CLASSES[lv].name} missions">
        <span class="gl label">{CLASSES[lv].name}</span>
        <div class="chips">
          {#each MISSIONS as m, i}
            {#if m.level === lv}
              <button class="chip" class:on={sel === i} aria-pressed={sel === i} title={m.message} onclick={() => pick(i)}>{short(m.id)}</button>
            {/if}
          {/each}
        </div>
      </div>
    {/each}
  </div>

  <div class="stepper" role="group" aria-label="Pick a mission">
    <button onclick={() => pick((sel + MISSIONS.length - 1) % MISSIONS.length)} aria-label="Previous mission">←</button>
    <span class="num">Pick a mission · {sel + 1} of {MISSIONS.length}</span>
    <button onclick={() => pick((sel + 1) % MISSIONS.length)} aria-label="Next mission">→</button>
  </div>

  {#key tick}
    <div class="flow">
      <p class="said"><span class="label sk">Mission {sel + 1} · {CLASSES[M.level].name}</span>“{M.message}”</p>
      <div class="lanes">
        <section class="zone llm">
          <div class="zh"><span class="zt">Language model</span><span class="zs">one call per mission</span><span class="eh label">Runs right</span></div>
          <div class="srow" style:--i="0">
            <span class="sk label">1 Class</span>
            <p class="sv cls"><span class="pill">{CLASSES[M.level].name}</span> <span class="cd">{CLASSES[M.level].d}{M.answer ? ', needs a reply' : ''}</span></p>
            <p class="ev"><b class="num">{R[1]}/{R[0]}</b><span class="evp">&nbsp;runs right</span></p>
          </div>
          <div class="srow" style:--i="1">
            <span class="sk label">2 Calls</span>
            <ol class="sv calls">
              {#each C.calls as c, k}
                <li style:--k={k}><code><span class="fn">{c.fn}</span>({c.args})</code>{#if c.res}<span class="res num">→ {c.res}</span>{/if}</li>
              {/each}
            </ol>
            <p class="ev"><b class="num">{R[3]}/{R[0]}</b> exact<br /><b class="num">{R[4]}/{R[0]}</b> same meaning</p>
          </div>
        </section>

        <div class="gate" style:--i="2">
          <span class="gl2 label">checked</span>
          <span class="arrow" aria-hidden="true"></span>
          <span class="gd">strict JSON, finite numbers, cells on the map</span>
        </div>

        <section class="zone agent" style:--i="3">
          <div class="zh"><span class="zt">Agent</span><span class="zs">its own code, deterministic</span></div>
          <span class="label tk">Becomes</span>
          <p class="dest">{DEST[C.to]}</p>
          <p class="does">{C.does}</p>
          <p class="never">The model never issues a move.</p>
        </section>
      </div>
    </div>
  {/key}

  <p class="foot">
    {#if M.level === 1}
      All six inexact runs came from two atomic missions, the same way in all three runs: one added a redundant <code>move_to</code> before <code>drop_at</code>; the other split one expression into two <code>math_eval</code> calls, and the second was not valid JSON.
    {:else}
      Every {CLASSES[M.level].name.toLowerCase()} run matched exactly. Over all 75 runs: the class was always right, the calls were exact in 69 and equivalent in all 75.
    {/if}
  </p>
</div>

<style>
  .pick { margin-bottom: 24px; padding-bottom: 20px; border-bottom: 1px solid var(--line-soft); }
  .ph { margin: 0 0 12px; display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px; }
  .ph .label { font-size: 11px; color: var(--ink); }
  .phd { font-size: 14px; color: var(--muted); }
  .grp { display: grid; grid-template-columns: 112px minmax(0, 1fr); gap: 12px; align-items: start; margin-bottom: 8px; }
  .gl { font-size: 10px; color: var(--muted); padding-top: 6px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip {
    font: inherit; font-size: 14px; line-height: 1.25; color: var(--ink-2); background: var(--surface);
    border: 1px solid var(--line); border-radius: 8px; padding: 4px 10px; cursor: pointer; text-align: left;
    transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease;
  }
  .chip:hover { border-color: var(--ink-2); color: var(--ink); }
  .chip.on { background: var(--ink); border-color: var(--ink); color: #fff; }
  .chip:focus-visible { outline: 2px solid var(--blue); outline-offset: 2px; }

  .stepper { display: none; }
  .said { margin: 0 0 14px; font-family: var(--display); font-size: 26px; line-height: 1.2; color: var(--ink); }
  .said .sk { display: block; font-family: var(--mono); font-size: 10px; line-height: 1; color: var(--muted); margin-bottom: 8px; }
  .lanes { display: grid; grid-template-columns: minmax(0, 1.7fr) 118px minmax(0, 1fr); align-items: stretch; }
  .zone { border-radius: 14px; padding: 14px 18px 16px; }
  .llm { background: var(--bg); }
  .agent { border: 1.5px solid var(--ink); display: flex; flex-direction: column; animation: rise 0.35s ease both; animation-delay: calc(var(--i) * 140ms); }
  .zh { display: flex; align-items: baseline; gap: 8px; padding-bottom: 9px; margin-bottom: 4px; border-bottom: 1px solid var(--line); }
  .zt { font-family: var(--serif); font-size: 16px; font-weight: 600; color: var(--ink); }
  .zs { font-size: 13.5px; color: var(--muted); flex: 1; }
  .evp { display: none; }
  .eh { font-size: 9.5px; color: var(--muted); width: 150px; text-align: right; }

  .srow { display: grid; grid-template-columns: 62px minmax(0, 1fr) 150px; gap: 12px; align-items: start; padding: 11px 0; animation: rise 0.35s ease both; animation-delay: calc(var(--i) * 140ms); }
  .srow + .srow { border-top: 1px solid var(--line-soft); }
  .srow .sk { font-size: 10px; color: var(--ink); padding-top: 5px; }
  .sv { margin: 0; }
  .cls { font-size: 15px; line-height: 1.5; color: var(--ink-2); }
  .pill { font-family: var(--mono); font-size: 12px; padding: 3px 9px; border-radius: 999px; background: var(--ink); color: #fff; margin-right: 4px; }
  .calls { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 6px; }
  .calls li { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 8px; animation: rise 0.3s ease both; animation-delay: calc(140ms + var(--k) * 100ms); }
  .calls code { font-family: var(--mono); font-size: 12.5px; line-height: 1.45; color: var(--muted); background: var(--surface); border: 1px solid var(--line); border-radius: 7px; padding: 3px 8px; overflow-wrap: break-word; }
  .fn { color: var(--ink); font-weight: 500; }
  .res { font-family: var(--mono); font-size: 12.5px; color: var(--ink); }
  .ev { margin: 0; padding-top: 4px; text-align: right; font-size: 13px; line-height: 1.6; color: var(--muted); }
  .ev b { font-weight: 500; color: var(--ink); font-family: var(--mono); font-size: 12.5px; }

  .gate { display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 6px; padding: 0 12px; text-align: center; animation: rise 0.35s ease both; animation-delay: calc(var(--i) * 140ms); }
  .gl2 { font-size: 10px; color: var(--ink); }
  .arrow { position: relative; display: block; width: 100%; height: 0; border-top: 1.5px solid var(--ink); }
  .arrow::after { content: ''; position: absolute; right: -1px; top: -5.5px; width: 8px; height: 8px; border-top: 1.5px solid var(--ink); border-right: 1.5px solid var(--ink); transform: rotate(45deg); }
  .gd { font-size: 12px; line-height: 1.35; color: var(--muted); }

  .tk { font-size: 9.5px; color: var(--muted); margin-top: 10px; }
  .dest { margin: 2px 0 0; font-family: var(--display); font-size: 25px; line-height: 1.15; color: var(--ink); }
  .does { margin: 8px 0 0; font-size: 15.5px; line-height: 1.45; color: var(--ink-2); flex: 1; }
  .never { margin: 14px 0 0; padding-top: 9px; border-top: 1px solid var(--line-soft); font-size: 13.5px; color: var(--muted); }

  .foot { margin: 16px 0 0; font-size: 14.5px; line-height: 1.5; color: var(--muted); min-height: 3em; }
  .foot code { font-family: var(--mono); font-size: 12.5px; color: var(--ink-2); }

  @keyframes rise { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
  @media (prefers-reduced-motion: reduce) { .srow, .calls li, .agent, .gate { animation: none; } .chip { transition: none; } }
  @media (max-width: 860px) {
    .pick { display: none; }
    .stepper { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; font-family: var(--mono); font-size: 12px; color: var(--muted); }
    .stepper button { font: inherit; font-size: 18px; color: var(--ink); background: none; border: 1px solid var(--line); border-radius: 999px; width: 44px; height: 44px; cursor: pointer; }
    .said { font-size: 22px; }
    .lanes { grid-template-columns: 1fr; }
    .gate { flex-direction: row; justify-content: flex-start; padding: 10px 0 10px 24px; gap: 12px; text-align: left; }
    .arrow { width: 0; height: 30px; border-top: 0; border-left: 1.5px solid var(--ink); flex: 0 0 auto; }
    .arrow::after { right: auto; top: auto; left: -5.5px; bottom: -1px; transform: rotate(135deg); }
    .gate { position: relative; }
    .srow { grid-template-columns: 1fr; gap: 6px; }
    .srow .sk { padding-top: 0; }
    .ev { text-align: left; padding-top: 0; }
    .ev br { display: none; }
    .ev b + b, .ev br + b { margin-left: 6px; }
    .eh { display: none; }
    .evp { display: inline; }
  }
</style>
