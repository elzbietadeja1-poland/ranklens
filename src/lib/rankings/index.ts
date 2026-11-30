import analytics from './analytics.cjs';
import intelligence from './intelligence.cjs';
import workspace from '../workspace/rules.cjs';
import dataset from '../../data/rankings.cjs';
import experience from './experience.cjs';
export const demoWorkspace: () => Record<string, any> = experience.demoWorkspace;
export const comparisonLink = experience.comparisonLink;
export const parseComparison = experience.parseComparison;
export const sharedWorkspace: (
  selection: NonNullable<ReturnType<typeof experience.parseComparison>>,
) => Record<string, any> = experience.sharedWorkspace;
export const changes = experience.changes;
// Compatibility boundary: original JS rules are preserved verbatim and regression-tested.
// React state, component props and platform APIs are TypeScript; migrate individual rule
// signatures with parity tests rather than altering the original algorithms during redesign.
export const RL: Omit<typeof analytics, 'groupStanding' | 'targetStatus' | 'midpoint'> & {
  groupStanding: (...args: any[]) => any;
  targetStatus: (...args: any[]) => any;
  midpoint: (r: any) => number;
} = analytics as any;
export const RLI = intelligence;
export const W: any = workspace;
export const data = dataset;
export const index = analytics.makeIndex(dataset);
export const defaults = {
  tolerance: 1,
  weights: { rank: 45, size: 25, ownership: 15, region: 15 },
};
export type { Rank, Institution } from '@/types/rankings';
