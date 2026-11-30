import WorkspaceApp from '@/features/workspace/workspace-app';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'Workspace — RankLens' };
export default function WorkspacePage() {
  return <WorkspaceApp />;
}
