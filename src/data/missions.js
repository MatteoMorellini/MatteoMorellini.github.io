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
