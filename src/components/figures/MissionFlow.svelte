<script>
  // Real: the 25 evaluation missions and the level and tool sequence each must produce
  // (src/spec/_llm-mission-evaluation.spec.ts). Aggregate accuracy is from the project report.
  import { MISSIONS } from '../../data/missions.js';

  const LEVELS = {
    1: { name: 'Level 1', d: 'one-off request: answer, move or drop' },
    2: { name: 'Level 2', d: 'standing rule that changes how deliveries score' },
    3: { name: 'Level 3', d: 'task that needs both agents' },
  };
  const KIND = (t) =>
    t.startsWith('plan_') ? 'team' : t.endsWith('_constraint') || t === 'avoid_cell' ? 'rule' : t === 'math_eval' || t === 'answer_trivia' || t.startsWith('get_') ? 'query' : 'act';
  const DEST = { query: 'Answered, or fed to the next call', act: 'Becomes a goal for the planner', rule: 'Changes the planner’s scores', team: 'Coordinated with the other agent' };

  let sel = $state(9);
  let tick = $state(0);
  const M = $derived(MISSIONS[sel]);
  function pick(i) { sel = i; tick++; }
</script>

<div class="mf">
  <div class="list" role="listbox" aria-label="Missions">
    {#each [1, 2, 3] as lv}
      <span class="label grp">{LEVELS[lv].name}</span>
      <div class="dots">
        {#each MISSIONS as m, i}
          {#if m.level === lv}
            <button class="dot l{lv}" class:on={sel === i} role="option" aria-selected={sel === i} aria-label={m.message} title={m.message} onclick={() => pick(i)}></button>
          {/if}
        {/each}
      </div>
    {/each}
  </div>

  {#key tick}
    <div class="flow">
      <div class="msg">
        <span class="label">Mission, in free text</span>
        <p>“{M.message}”</p>
      </div>
      <div class="arrow" style:--i="0"></div>
      <div class="stage" style:--i="1">
        <span class="label"><span class="num">1</span> Classify</span>
        <div class="cls">
          <span class="lv l{M.level}">{LEVELS[M.level].name}</span>
          <span class="ld">{LEVELS[M.level].d}{M.answer ? '; needs a reply' : ''}</span>
        </div>
      </div>
      <div class="arrow" style:--i="2"></div>
      <div class="stage" style:--i="3">
        <span class="label"><span class="num">2</span> Select typed tools</span>
        <div class="calls">
          {#each M.tools as t, k}
            <span class="call {KIND(t)}" style:--k={k}><span class="fn">{t}</span>(…)</span>
          {/each}
        </div>
      </div>
      <div class="arrow" style:--i="4"></div>
      <div class="stage out" style:--i="5">
        <span class="label"><span class="num">3</span> Checked, then handed over</span>
        <p>{DEST[KIND(M.tools[M.tools.length - 1])]}. The model never issues a move itself.</p>
      </div>
    </div>
  {/key}
</div>

<style>
  .mf { display: grid; grid-template-columns: 150px 1fr; gap: 30px; }
  .grp { display: block; font-size: 9.5px; margin: 14px 0 6px; }
  .grp:first-child { margin-top: 0; }
  .dots { display: flex; flex-wrap: wrap; gap: 6px; }
  .dot { width: 18px; height: 18px; border-radius: 50%; border: 1.5px solid var(--ink-2); background: var(--surface); padding: 0; transition: transform 0.15s, background 0.15s; }
  .dot:hover { transform: scale(1.2); }
  .dot.on { background: var(--ink); border-color: var(--ink); }
  .flow { display: flex; flex-direction: column; }
  .msg p { margin: 6px 0 0; font-family: var(--display); font-size: 26px; line-height: 1.2; color: var(--ink); }
  .arrow { width: 1px; height: 20px; margin: 6px 0 6px 14px; background: var(--line); position: relative; animation: rise 0.3s ease both; animation-delay: calc(var(--i) * 140ms); }
  .arrow::after { content: ''; position: absolute; bottom: -1px; left: -3.5px; border: 4px solid transparent; border-top-color: var(--line); border-bottom: 0; }
  .stage { background: var(--bg); border-radius: 12px; padding: 12px 14px; animation: rise 0.35s ease both; animation-delay: calc(var(--i) * 140ms); }
  .stage .label { font-size: 10px; color: var(--ink); }
  .stage .num { color: var(--coral-ink); margin-right: 4px; }
  .cls { display: flex; flex-wrap: wrap; align-items: baseline; gap: 10px; margin-top: 8px; }
  .lv { font-family: var(--mono); font-size: 12px; padding: 4px 10px; border-radius: 999px; background: var(--ink); color: #fff; }
  .ld { font-size: 15px; color: var(--ink-2); }
  .calls { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
  .call { font-family: var(--mono); font-size: 13px; padding: 6px 10px; border-radius: 8px; background: var(--surface); border: 1px solid var(--line); color: var(--muted); animation: rise 0.3s ease both; animation-delay: calc(420ms + var(--k) * 120ms); }
  .call .fn { color: var(--ink); }
  .call.act .fn, .call.team .fn { color: var(--blue); }
  .call.rule .fn { color: var(--coral-ink); }
  .out p { margin: 6px 0 0; font-size: 15px; color: var(--ink-2); }
  @keyframes rise { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
  @media (prefers-reduced-motion: reduce) { .arrow, .stage, .call { animation: none; } }
  @media (max-width: 760px) {
    .mf { grid-template-columns: 1fr; gap: 18px; }
    .msg p { font-size: 21px; }
  }
</style>
