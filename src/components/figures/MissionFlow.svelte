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
  function pick(i) { if (i !== sel) { sel = i; tick++; } }
</script>

<div class="mf">
  <div class="wall" role="listbox" aria-label="The 25 evaluation missions">
    {#each [1, 2, 3] as lv}
      <p class="grp">
        <span class="label gl">{CLASSES[lv].name}</span>
        {#each MISSIONS as m, i}
          {#if m.level === lv}
            <button class="m" class:on={sel === i} role="option" aria-selected={sel === i} onclick={() => pick(i)}>{m.message}</button>
          {/if}
        {/each}
      </p>
    {/each}
  </div>

  <div class="stepper" role="group" aria-label="Choose a mission">
    <button onclick={() => pick((sel + MISSIONS.length - 1) % MISSIONS.length)} aria-label="Previous mission">←</button>
    <span class="num">Mission {sel + 1} of {MISSIONS.length}</span>
    <button onclick={() => pick((sel + 1) % MISSIONS.length)} aria-label="Next mission">→</button>
  </div>

  {#key tick}
    <div class="flow">
      <section class="zone llm">
        <span class="zl label">Language model · once per mission</span>
        <p class="said">“{M.message}”</p>
        <div class="steps">
          <div class="step" style:--i="0">
            <span class="sl label"><b>1</b> Classify</span>
            <p class="cls"><span class="pill">{CLASSES[M.level].name}</span> <span class="cd">{CLASSES[M.level].d}{M.answer ? ', needs a reply' : ''}</span></p>
            <p class="stat"><b class="num">{R[1]}</b> of {R[0]} runs right</p>
          </div>
          <div class="step" style:--i="1">
            <span class="sl label"><b>2</b> Choose typed calls</span>
            <ol class="calls">
              {#each C.calls as c, k}
                <li style:--k={k}><code><span class="fn">{c.fn}</span>({c.args})</code>{#if c.res}<span class="res num">→ {c.res}</span>{/if}</li>
              {/each}
            </ol>
            <p class="stat"><b class="num">{R[3]}</b> of {R[0]} exact, <b class="num">{R[4]}</b> of {R[0]} same meaning</p>
          </div>
        </div>
      </section>

      <div class="gate" aria-hidden="true"><span class="label">checked</span></div>

      <section class="zone agent" style:--i="2">
        <span class="zl label">Agent · deterministic</span>
        <span class="dest">{DEST[C.to]}</span>
        <p class="does">{C.does}</p>
        <p class="never">The model never issues a move.</p>
      </section>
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
  .wall { margin-bottom: 22px; }
  .grp { margin: 0 0 10px; font-size: 15px; line-height: 1.7; color: var(--muted); }
  .gl { font-size: 10px; color: var(--ink); margin-right: 10px; }
  .m {
    font: inherit; color: inherit; background: none; border: 0; padding: 1px 3px; margin: 0 2px 0 -3px; border-radius: 4px;
    cursor: pointer; text-align: left; display: inline; -webkit-box-decoration-break: clone; box-decoration-break: clone;
  }
  .m:not(:last-child)::after { content: '·'; color: var(--line); margin-left: 8px; }
  .m:hover { color: var(--ink); }
  .m.on { color: var(--ink); background: linear-gradient(transparent 60%, #efe3c8 60%, #efe3c8 94%, transparent 94%); }

  .stepper { display: none; }
  .flow { display: grid; grid-template-columns: minmax(0, 1.55fr) 36px minmax(0, 1fr); align-items: stretch; }
  .zone { border-radius: 14px; padding: 16px 18px 18px; }
  .llm { background: var(--bg); }
  .agent { border: 1px solid var(--line); display: flex; flex-direction: column; animation: rise 0.35s ease both; animation-delay: calc(var(--i) * 160ms + 160ms); }
  .zl { display: block; font-size: 10px; margin-bottom: 8px; }
  .said { margin: 0 0 14px; font-family: var(--display); font-size: 24px; line-height: 1.2; color: var(--ink); }
  .steps { display: grid; grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr); gap: 18px; }
  .step { animation: rise 0.35s ease both; animation-delay: calc(var(--i) * 160ms); }
  .sl { display: block; font-size: 10px; color: var(--ink); margin-bottom: 8px; }
  .sl b { font-weight: 500; color: var(--faint); margin-right: 4px; }
  .cls { margin: 0; font-size: 15px; line-height: 1.5; color: var(--ink-2); }
  .pill { font-family: var(--mono); font-size: 12px; padding: 3px 9px; border-radius: 999px; background: var(--ink); color: #fff; margin-right: 4px; }
  .calls { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
  .calls li { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 8px; animation: rise 0.3s ease both; animation-delay: calc(160ms + var(--k) * 110ms); }
  .calls code { font-family: var(--mono); font-size: 12.5px; line-height: 1.45; color: var(--muted); background: var(--surface); border: 1px solid var(--line); border-radius: 7px; padding: 4px 8px; overflow-wrap: break-word; }
  .fn { color: var(--ink); font-weight: 500; }
  .res { font-family: var(--mono); font-size: 12.5px; color: var(--ink); }
  .stat { margin: 10px 0 0; font-size: 13.5px; color: var(--muted); }
  .stat b { font-weight: 500; color: var(--ink); font-family: var(--mono); font-size: 12.5px; }

  .gate { position: relative; }
  .gate::before { content: ''; position: absolute; top: 10px; bottom: 10px; left: 50%; border-left: 1.5px dashed var(--ink-2); }
  .gate .label { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-90deg); background: var(--surface); padding: 4px 6px; font-size: 9.5px; color: var(--ink); white-space: nowrap; }

  .dest { align-self: flex-start; font-family: var(--mono); font-size: 11px; letter-spacing: 0.04em; text-transform: uppercase; color: var(--ink); border-bottom: 2px solid var(--ink); padding-bottom: 2px; }
  .does { margin: 12px 0 0; font-size: 17px; line-height: 1.45; color: var(--ink); flex: 1; }
  .never { margin: 14px 0 0; font-size: 13.5px; color: var(--muted); }

  .foot { margin: 16px 0 0; font-size: 14.5px; line-height: 1.5; color: var(--muted); min-height: 3em; }
  .foot code { font-family: var(--mono); font-size: 12.5px; color: var(--ink-2); }

  @keyframes rise { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
  @media (prefers-reduced-motion: reduce) { .step, .calls li, .agent { animation: none; } }
  @media (max-width: 860px) {
    .flow { grid-template-columns: 1fr; grid-template-rows: auto 34px auto; }
    .steps { grid-template-columns: 1fr; gap: 14px; }
    .gate::before { top: 50%; bottom: auto; left: 10px; right: 10px; border-left: 0; border-top: 1.5px dashed var(--ink-2); }
    .gate .label { transform: translate(-50%, -50%); }
    .said { font-size: 21px; }
    .wall { display: none; }
    .stepper { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; font-family: var(--mono); font-size: 12px; color: var(--muted); }
    .stepper button { font: inherit; font-size: 18px; color: var(--ink); background: none; border: 1px solid var(--line); border-radius: 999px; width: 44px; height: 44px; cursor: pointer; }
  }
</style>
