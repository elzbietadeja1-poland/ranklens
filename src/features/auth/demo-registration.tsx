'use client';
import { useState, type FormEvent } from 'react';
import { Plus, Check, Download, Search, Info } from 'lucide-react';
import { RL, RLI, W, index, defaults } from '@/lib/rankings';
import { useWorkspace } from '@/features/workspace/workspace-provider';
import { Panel } from '@/components/ui/panel';
import { Badge } from '@/components/ui/badge';
import { PeerTable } from '@/components/rankings/peer-table';
import { Empty } from '@/components/ui/empty';
type ContextProps = { focus: string; edition: number };
export function Register({ done }: { done: () => void }) {
  const { s, change } = useWorkspace(),
    [email, setEmail] = useState(''),
    [consent, setConsent] = useState(false),
    [marketing, setMarketing] = useState(false);
  return (
    <>
      <h2>Keep your comparison.</h2>
      <p>Create a device-local demo account to save your work. No email will be sent.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          change((d) => {
            W.registerLead(d, {
              email,
              consent,
              marketing,
              comparison: { focus: s.focus, edition: s.edition, peers: s.peers[s.focus] || [] },
            });
            W.saveComparison(d, d.focus, d.peers[d.focus] || [], d.edition);
          }, 'Demo account created and comparison saved.');
          if (consent && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) done();
        }}
      >
        <label>
          Email
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="checkbox">
          <input
            required
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
          />
          I agree to store this email and comparison on this device.
        </label>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={marketing}
            onChange={(e) => setMarketing(e.target.checked)}
          />
          I would like product updates when a live service is available.
        </label>
        <button className="primary wide">Create free demo account</button>
      </form>
    </>
  );
}
