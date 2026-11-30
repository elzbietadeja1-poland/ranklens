import { RL, RLI, index, demoWorkspace } from '@/lib/rankings';
export const scenario = demoWorkspace();
export const focus = 'aus',
  edition = 2027,
  peers: string[] = scenario.peers.aus;
export const current = index.rank(focus, edition)!,
  move = RL.movement(index.rank(focus, 2026), current);
export const standing = RL.groupStanding(index, focus, peers, edition);
export const matches = RLI.suggestPeers(
  index,
  focus,
  edition,
  scenario.criteria,
  [],
  3,
  scenario.settings.weights,
);
export const demoUrl = '/workspace/?demo=1';
export const workspaceUrl = '/workspace/';
