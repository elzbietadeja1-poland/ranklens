'use client';
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main>
      <h1>We could not open this workspace.</h1>
      <p>Your saved data has not been removed.</p>
      <button onClick={reset}>Try again</button>
    </main>
  );
}
