import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  title: 'RankLens — Rankings intelligence',
  description: 'Understand your university’s position, progress and peer landscape.',
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
