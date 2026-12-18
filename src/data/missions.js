// Real: the 25 missions of src/spec/_llm-mission-evaluation.spec.ts in github.com/RiccardoMiolato/asa_agent,
// with the level and tool sequence each one is expected to produce. Each was run 3 times (75 runs).
export const MISSIONS = [
 {
  "id": "level-1-arithmetic",
  "message": "What is the result of (12 + 6) / 3?",
  "level": 1,
  "answer": true,
  "tools": [
   "math_eval"
  ]
 },
 {
  "id": "level-1-chained-arithmetic",
  "message": "Evaluate 7 * 8, take 5 away from it, and tell me the result.",
  "level": 1,
  "answer": true,
  "tools": [
   "math_eval"
  ]
 },
 {
  "id": "level-1-trivia",
  "message": "Name the capital city of Portugal.",
  "level": 1,
  "answer": true,
  "tools": [
   "answer_trivia"
  ]
 },
 {
  "id": "level-1-current-position",
  "message": "Tell me your current map coordinates.",
  "level": 1,
  "answer": true,
  "tools": [
   "get_agent_position"
  ]
 },
 {
  "id": "level-1-rewarded-move",
  "message": "Travel to tile (6,9) to collect a 12 point bonus.",
  "level": 1,
  "answer": false,
  "tools": [
   "move_to"
  ]
 },
 {
  "id": "level-1-penalized-move",
  "message": "Go to x=3, y=11; doing so costs you 4 points.",
  "level": 1,
  "answer": false,
  "tools": [
   "move_to"
  ]
 },
 {
  "id": "level-1-rewarded-drop",
  "message": "Leave a parcel at (7,13) to earn 18 points.",
  "level": 1,
  "answer": false,
  "tools": [
   "drop_at"
  ]
 },
 {
  "id": "level-1-penalized-drop",
  "message": "Carry a parcel to tile (12,4), then put it down for a 6 point penalty.",
  "level": 1,
  "answer": false,
  "tools": [
   "drop_at"
  ]
 },
 {
  "id": "level-1-arithmetic-then-move",
  "message": "Work out 7*6 and afterwards go to coordinate (9,14).",
  "level": 1,
  "answer": true,
  "tools": [
   "math_eval",
   "move_to"
  ]
 },
 {
  "id": "level-1-computed-move",
  "message": "Head to x=3*(2+1), y=20/4 and earn 7 points.",
  "level": 1,
  "answer": false,
  "tools": [
   "math_eval",
   "math_eval",
   "move_to"
  ]
 },
 {
  "id": "level-1-computed-drop",
  "message": "Put a parcel down at x=18-7, y=2*(4+1); you lose 9 points.",
  "level": 1,
  "answer": false,
  "tools": [
   "math_eval",
   "math_eval",
   "drop_at"
  ]
 },
 {
  "id": "level-1-leftmost-drop",
  "message": "Deposit one parcel on the westernmost walkable tile for 4 points.",
  "level": 1,
  "answer": false,
  "tools": [
   "get_extreme_tile",
   "drop_at"
  ]
 },
 {
  "id": "level-1-rightmost-drop",
  "message": "Put down a parcel at the furthest usable tile to the east for 11 points.",
  "level": 1,
  "answer": false,
  "tools": [
   "get_extreme_tile",
   "drop_at"
  ]
 },
 {
  "id": "level-1-downmost-drop",
  "message": "Release a parcel on the lowest walkable map tile and gain 2 points.",
  "level": 1,
  "answer": false,
  "tools": [
   "get_extreme_tile",
   "drop_at"
  ]
 },
 {
  "id": "level-1-topmost-drop",
  "message": "Deliver a parcel at the highest usable tile for a 9 point reward.",
  "level": 1,
  "answer": false,
  "tools": [
   "get_extreme_tile",
   "drop_at"
  ]
 },
 {
  "id": "level-2-integer-stack-multiplier",
  "message": "Only deliveries containing exactly four parcels receive triple points.",
  "level": 2,
  "answer": false,
  "tools": [
   "stack_constraint"
  ]
 },
 {
  "id": "level-2-fractional-stack-multiplier",
  "message": "A batch of precisely six parcels is worth 0.4 times the normal delivery reward.",
  "level": 2,
  "answer": false,
  "tools": [
   "stack_constraint"
  ]
 },
 {
  "id": "level-2-multiple-delivery-cells",
  "message": "Future drop-offs at either (2,8) or (7,3) pay four times their usual value.",
  "level": 2,
  "answer": false,
  "tools": [
   "delivery_constraint",
   "delivery_constraint"
  ]
 },
 {
  "id": "level-2-zero-reward-cell",
  "message": "From now on, parcels delivered at coordinate (6,12) are worth no points.",
  "level": 2,
  "answer": false,
  "tools": [
   "delivery_constraint"
  ]
 },
 {
  "id": "level-2-parcel-threshold",
  "message": "Any parcel whose score exceeds 14 yields nothing when delivered.",
  "level": 2,
  "answer": false,
  "tools": [
   "parcel_constraint"
  ]
 },
 {
  "id": "level-2-avoid-cell",
  "message": "Avoid crossing cell (8,5), since entering it deducts 35 points.",
  "level": 2,
  "answer": false,
  "tools": [
   "avoid_cell"
  ]
 },
 {
  "id": "level-3-rendezvous",
  "message": "Have the two agents meet within four tiles of (10,6) and wait together for a 450 point reward.",
  "level": 3,
  "answer": false,
  "tools": [
   "plan_rendezvous"
  ]
 },
 {
  "id": "level-3-odd-row-formation",
  "message": "Send every agent to a cell on an odd row, then hold position; bonus: 650 points.",
  "level": 3,
  "answer": false,
  "tools": [
   "plan_grid_formation"
  ]
 },
 {
  "id": "level-3-even-column-formation",
  "message": "Both agents should occupy even columns and remain there to receive 375 points.",
  "level": 3,
  "answer": false,
  "tools": [
   "plan_grid_formation"
  ]
 },
 {
  "id": "level-3-parcel-handoff",
  "message": "Earn 225 points when one agent collects a parcel and its teammate completes that parcel's delivery.",
  "level": 3,
  "answer": false,
  "tools": [
   "plan_parcel_handoff"
  ]
 }
];

// The calls each mission should produce, written by hand in the format of the worked examples in the
// production prompts (src/llm/instructions/level_{1,2,3}.ts): `$1` is the result of the first call.
// The evaluation scores the ordered tool names; arguments are shown to make the translation concrete.
// `res` is what a call returns (math_eval is evaluated locally); `does` is what the agent does next,
// following Sec. 4 of the project report.
const call = (fn, args, res) => ({ fn, args, res });
export const CALLS = {
  'level-1-arithmetic': { calls: [call('math_eval', 'expression: "(12+6)/3"', '6')], does: 'Replies 6 to whoever sent the mission.', to: 'reply' },
  'level-1-chained-arithmetic': { calls: [call('math_eval', 'expression: "(7*8)-5"', '51')], does: 'Replies 51.', to: 'reply' },
  'level-1-trivia': { calls: [call('answer_trivia', 'question: "What is the capital city of Portugal?"')], does: 'A second, separate model call writes the answer, which goes back as the reply.', to: 'reply' },
  'level-1-current-position': { calls: [call('get_agent_position', '')], does: 'Reads the position from the agent’s own beliefs and sends it back.', to: 'reply' },
  'level-1-rewarded-move': { calls: [call('move_to', 'x: 6, y: 9, bonus: 12')], does: 'Reaching (6, 9) becomes an option worth +12, weighed against parcels in the same search.', to: 'planner' },
  'level-1-penalized-move': { calls: [call('move_to', 'x: 3, y: 11, bonus: -4')], does: 'Visiting (3, 11) becomes a scored option worth −4.', to: 'planner' },
  'level-1-rewarded-drop': { calls: [call('drop_at', 'x: 7, y: 13, bonus: 18')], does: 'Dropping a parcel at (7, 13) becomes an option worth +18.', to: 'planner' },
  'level-1-penalized-drop': { calls: [call('drop_at', 'x: 12, y: 4, bonus: -6')], does: 'Dropping a parcel at (12, 4) becomes a scored option worth −6.', to: 'planner' },
  'level-1-arithmetic-then-move': { calls: [call('math_eval', 'expression: "7*6"', '42'), call('move_to', 'x: 9, y: 14, bonus: 0')], does: 'Replies 42; reaching (9, 14) becomes an option for the planner.', to: 'planner' },
  'level-1-computed-move': { calls: [call('math_eval', 'expression: "3*(2+1)"', '9'), call('math_eval', 'expression: "20/4"', '5'), call('move_to', 'x: $1, y: $2, bonus: 7')], does: 'Reaching (9, 5) becomes an option worth +7.', to: 'planner' },
  'level-1-computed-drop': { calls: [call('math_eval', 'expression: "18-7"', '11'), call('math_eval', 'expression: "2*(4+1)"', '10'), call('drop_at', 'x: $1, y: $2, bonus: -9')], does: 'Dropping a parcel at (11, 10) becomes a scored option worth −9.', to: 'planner' },
  'level-1-leftmost-drop': { calls: [call('get_extreme_tile', 'extreme: "leftmost"', 'a tile'), call('drop_at', 'x: $1.x, y: $1.y, bonus: 4')], does: 'The map finds the westernmost walkable tile; dropping a parcel there becomes an option worth +4.', to: 'planner' },
  'level-1-rightmost-drop': { calls: [call('get_extreme_tile', 'extreme: "rightmost"', 'a tile'), call('drop_at', 'x: $1.x, y: $1.y, bonus: 11')], does: 'The map finds the easternmost walkable tile; dropping a parcel there becomes an option worth +11.', to: 'planner' },
  'level-1-downmost-drop': { calls: [call('get_extreme_tile', 'extreme: "downmost"', 'a tile'), call('drop_at', 'x: $1.x, y: $1.y, bonus: 2')], does: 'The map finds the lowest walkable tile; dropping a parcel there becomes an option worth +2.', to: 'planner' },
  'level-1-topmost-drop': { calls: [call('get_extreme_tile', 'extreme: "topmost"', 'a tile'), call('drop_at', 'x: $1.x, y: $1.y, bonus: 9')], does: 'The map finds the highest walkable tile; dropping a parcel there becomes an option worth +9.', to: 'planner' },
  'level-2-integer-stack-multiplier': { calls: [call('stack_constraint', 'stack_size: 4, multiplier: 3')], does: 'From now on, a delivery of exactly four parcels scores ×3 in every plan the planner weighs.', to: 'rule' },
  'level-2-fractional-stack-multiplier': { calls: [call('stack_constraint', 'stack_size: 6, multiplier: 0.4')], does: 'From now on, a delivery of exactly six parcels scores ×0.4.', to: 'rule' },
  'level-2-multiple-delivery-cells': { calls: [call('delivery_constraint', 'x: 2, y: 8, type: "multiplier", value: 4'), call('delivery_constraint', 'x: 7, y: 3, type: "multiplier", value: 4')], does: 'Deliveries at (2, 8) and (7, 3) now score ×4, so plans that end there rise in the search.', to: 'rule' },
  'level-2-zero-reward-cell': { calls: [call('delivery_constraint', 'x: 6, y: 12, type: "multiplier", value: 0')], does: 'Deliveries at (6, 12) now score nothing, so the planner stops choosing that cell.', to: 'rule' },
  'level-2-parcel-threshold': { calls: [call('parcel_constraint', 'score: 14, deliverLower: true')], does: 'From now on, delivering a parcel worth more than 14 scores nothing.', to: 'rule' },
  'level-2-avoid-cell': { calls: [call('avoid_cell', 'x: 8, y: 5, penalty: -35')], does: 'Any route through (8, 5) now costs 35 points in the planner’s search.', to: 'rule' },
  'level-3-rendezvous': { calls: [call('plan_rendezvous', 'x: 10, y: 6, maximum_distance: 4, reward: 450')], does: 'Each agent takes its own safe cell within 4 tiles of (10, 6), reports arrival, and waits for the other.', to: 'team' },
  'level-3-odd-row-formation': { calls: [call('plan_grid_formation', '{ y: "odd" }, { y: "odd" }, reward: 650')], does: 'Each agent picks a reachable cell on an odd row; a barrier holds both until both arrive.', to: 'team' },
  'level-3-even-column-formation': { calls: [call('plan_grid_formation', '{ x: "even" }, { x: "even" }, reward: 375')], does: 'Each agent picks a reachable cell in an even column; a barrier holds both until both arrive.', to: 'team' },
  'level-3-parcel-handoff': { calls: [call('plan_parcel_handoff', 'reward: 225')], does: 'One agent collects a parcel and hands it to the other, which delivers it; the handoff takes over until it is done.', to: 'team' },
};
// Table 1 of the project report: 75 runs (25 missions × 3), per class. [runs, class right, reply flag right, exact tools, same meaning]
export const RESULTS = {
  1: [45, 45, 44, 39, 45],
  2: [18, 18, 18, 18, 18],
  3: [12, 12, 12, 12, 12],
};
