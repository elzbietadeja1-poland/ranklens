'use client';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  W,
  index,
  defaults,
  demoWorkspace,
  parseComparison,
  sharedWorkspace,
} from '@/lib/rankings';
export type State = {
  account: any;
  focus: string;
  edition: number;
  peers: Record<string, string[]>;
  criteria: Record<string, boolean>;
  settings: typeof defaults;
  internal: Record<string, Record<string, any>>;
  targets: Record<string, any>;
  issues: any[];
  requests: any[];
  saved: any[];
  rounds: any[];
  instRequests: any[];
  leads: any[];
  exports: Record<string, number>;
  metrics: { guestSessions: number; guestComparisons: number; registrations: number };
  seq: number;
  onboarded: boolean;
  demo?: boolean;
  shared?: boolean;
};
const KEY = 'ranklens.v2.workspace';
function initial(): State {
  return { ...W.blank(), settings: structuredClone(defaults) };
}
type Context = {
  s: State;
  ready: boolean;
  notice: string;
  change: (fn: (draft: State) => void, message?: string) => void;
  notify: (message: string) => void;
  download: (name: string, body: string) => Promise<boolean>;
  downloadPdf: (name: string, body: Uint8Array) => Promise<boolean>;
  startDemo: () => void;
  exitPreview: () => void;
};
const Workspace = createContext<Context | null>(null);
export function Provider({ children }: { children: ReactNode }) {
  const [s, set] = useState<State>(initial),
    [ready, setReady] = useState(false),
    [notice, notify] = useState('');
  const previousWorkspace = useRef<State | null>(null);
  useEffect(() => {
    let mounted = true;
    (async () => {
      let restored = initial();
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (!parsed || !Array.isArray(parsed.issues) || !parsed.peers)
            throw Error('Invalid workspace');
          if (parsed.account && !W.ROLES[parsed.account.role]) throw Error('Unknown role');
          if (parsed.focus && !index.institution(parsed.focus)) throw Error('Unknown institution');
          restored = {
            ...initial(),
            ...parsed,
            settings: {
              ...defaults,
              ...parsed.settings,
              weights: { ...defaults.weights, ...parsed.settings?.weights },
            },
          };
          if (mounted) set(restored);
        }
      } catch {
        notify('Saved workspace could not be loaded. A temporary workspace is open.');
      } finally {
        if (mounted) {
          try {
            const selection = parseComparison(window.location.href);
            if (new URL(window.location.href).searchParams.get('demo') === '1') {
              previousWorkspace.current = structuredClone(restored);
              set({ ...initial(), ...demoWorkspace() });
            } else if (selection) {
              // Keep a public shared comparison separate from saved institutional work.
              previousWorkspace.current = structuredClone(restored);
              set({ ...initial(), ...sharedWorkspace(selection) });
            }
          } catch (e) {
            notify(e instanceof Error ? e.message : 'Could not open shared comparison.');
          }
        }
        if (mounted) setReady(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => notify(''), 6000);
    return () => clearTimeout(id);
  }, [notice]);
  function change(fn: (draft: State) => void, message?: string) {
    try {
      const next = structuredClone(s);
      fn(next);
      set(next);
      if (s.demo || s.shared) {
        if (message) notify(message);
        return;
      }
      const body = JSON.stringify(next);
      try {
        localStorage.setItem(KEY, body);
      } catch {
        notify('Storage is full or unavailable. Export a backup from Settings.');
      }
      if (message) notify(message);
    } catch (e) {
      notify(e instanceof Error ? e.message : 'This action could not be completed.');
    }
  }
  async function download(name: string, body: string) {
    try {
      const url = URL.createObjectURL(
        new Blob([body], {
          type: name.endsWith('.csv') ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8',
        }),
      );
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return true;
    } catch {
      notify('Export failed. Try again.');
      return false;
    }
  }
  async function downloadPdf(name: string, body: Uint8Array) {
    try {
      const url = URL.createObjectURL(
        new Blob([new Uint8Array(body)], { type: 'application/pdf' }),
      );
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = name;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return true;
    } catch {
      notify('PDF export failed. Try again.');
      return false;
    }
  }
  function startDemo() {
    if (!s.demo && !s.shared) previousWorkspace.current = structuredClone(s);
    set({ ...initial(), ...demoWorkspace() });
    notify('Sample workspace opened. Changes in this demo are temporary.');
  }
  function exitPreview() {
    set(previousWorkspace.current || initial());
    previousWorkspace.current = null;
    window.history.replaceState(null, '', window.location.pathname);
    notify('Your saved workspace is unchanged.');
  }
  return (
    <Workspace.Provider
      value={{ s, ready, notice, change, notify, download, downloadPdf, startDemo, exitPreview }}
    >
      {children}
    </Workspace.Provider>
  );
}
export function useWorkspace() {
  const value = useContext(Workspace);
  if (!value) throw Error('Workspace provider missing');
  return value;
}
export function startSession(s: State, role: string, home: string, seat?: string) {
  s.account = W.makeAccount(role, home || null, seat);
  s.focus = home || index.all()[0].id;
  s.edition = index.editions[index.editions.length - 1];
  if (role === 'guest') s.metrics.guestSessions++;
}
