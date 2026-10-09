// Local reference model for selection tests, never imported by application code.
import { createHash } from 'node:crypto';
export const targetLevels = [1, 1, 1, 2, 2, 4, 5];
const hash = value => createHash('md5').update(value).digest('hex');
const compare = (a, b) => {
  for (const key of ['missed', 'distance', 'repeated']) if (a[key] !== b[key]) return a[key] - b[key];
  return a.tie < b.tie ? -1 : a.tie > b.tie ? 1 : 0;
};
export function selectBalanced(date, domains, candidates, recent = new Set()) {
  const ordered = [...domains].sort((a, b) => hash(date + a).localeCompare(hash(date + b)) || a.localeCompare(b));
  const representatives = new Map();
  for (const row of candidates) for (const level of [1, 2, 4, 5]) {
    const option = { ...row, level, missed: Number(row.difficulty !== level), distance: Math.abs(row.difficulty - level),
      repeated: Number(recent.has(row.nodeId)), tie: hash(date + row.id + row.nodeId) + row.id };
    const key = `${row.domain}:${row.type}:${level}`;
    if (!representatives.has(key) || compare(option, representatives.get(key)) < 0) representatives.set(key, option);
  }
  let states = new Map([['0:0:0', { mask: 0, qcm: 0, tf: 0, sa: 0, missed: 0, distance: 0, repeated: 0, tie: '', picks: [] }]]);
  let maxStates = 1, transitions = 0;
  for (const domain of ordered) {
    const next = new Map();
    for (const state of states.values()) for (let slot = 0; slot < 7; slot++) {
      if (state.mask & (1 << slot)) continue;
      if ([1, 2, 4].includes(slot) && !(state.mask & (1 << (slot - 1)))) continue;
      for (const [type, count, quota] of [['qcm', 'qcm', 4], ['true_false', 'tf', 2], ['short_answer', 'sa', 1]]) {
        if (state[count] >= quota) continue;
        const row = representatives.get(`${domain}:${type}:${targetLevels[slot]}`);
        if (!row) continue;
        transitions++;
        const candidate = { ...state, mask: state.mask | (1 << slot), [count]: state[count] + 1,
          missed: state.missed + row.missed, distance: state.distance + row.distance,
          repeated: state.repeated + row.repeated, tie: state.tie + row.tie, picks: [...state.picks, row] };
        const key = `${candidate.mask}:${candidate.qcm}:${candidate.tf}`;
        if (!next.has(key) || compare(candidate, next.get(key)) < 0) next.set(key, candidate);
      }
    }
    states = next;
    maxStates = Math.max(maxStates, states.size);
  }
  const best = states.get('127:4:2');
  return best ? { ...best, maxStates, transitions, representatives: representatives.size } : null;
}

// Independent histogram/transport oracle, without target-slot DP.
export function gradeLevels(levels) {
  const remaining = [...targetLevels], unmatched = [];
  for (const level of levels) {
    const match = remaining.indexOf(level);
    if (match === -1) unmatched.push(level); else remaining.splice(match, 1);
  }
  unmatched.sort((a, b) => a - b);
  return { missed: unmatched.length, distance: unmatched.reduce((sum, level, i) => sum + Math.abs(level - remaining[i]), 0) };
}
