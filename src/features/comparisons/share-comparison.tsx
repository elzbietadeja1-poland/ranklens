'use client';
import { useRef, useState } from 'react';
import { Link } from 'lucide-react';
import { comparisonLink } from '@/lib/rankings';
import { useWorkspace } from '@/features/workspace/workspace-provider';
export function ShareComparison({
  focus,
  peers,
  edition,
}: {
  focus: string;
  peers: string[];
  edition: number;
}) {
  const { notify } = useWorkspace(),
    dialog = useRef<HTMLDialogElement>(null),
    input = useRef<HTMLInputElement>(null),
    [link, setLink] = useState('');
  function open() {
    try {
      setLink(comparisonLink(window.location.href, focus, peers, edition));
      dialog.current?.showModal();
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Could not create comparison link.');
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      notify('Comparison link copied.');
    } catch {
      input.current?.select();
      notify('Select and copy the link from the field.');
    }
  }
  return (
    <>
      <button onClick={open}>
        <Link size={16} />
        Share comparison
      </button>
      <dialog className="source-dialog" ref={dialog} aria-labelledby="share-title">
        <h2 id="share-title">Share this comparison</h2>
        <p>
          The link opens the same institution, edition and peer group. Internal figures, accounts
          and targets are excluded.
        </p>
        <label>
          Comparison link
          <input ref={input} readOnly value={link} />
        </label>
        {/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/)/.test(link) && (
          <p className="muted">
            This is a local address. After publishing, create the link from the hosted application
            to share it with others.
          </p>
        )}
        <div className="actions">
          <button className="primary" onClick={copy}>
            Copy link
          </button>
          <form method="dialog">
            <button>Close</button>
          </form>
        </div>
      </dialog>
    </>
  );
}
