import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, Bot, BookOpen, ChevronRight, MessageCircle, Paperclip, Search, Send, X } from 'lucide-react';
import { useAuth } from '../../../shared/context/AuthContext';
import * as supportApi from '../../../shared/api/support';
import type { SupportAttachment, SupportCase, SupportMessage } from '../../../shared/api/support';
import { SupportAgentChat } from '../components/SupportAgentChat';

const CATEGORIES = [['general', 'General'], ['payments', 'Payments'], ['wallet', 'Wallet'], ['account', 'Account'], ['kyc', 'Verification'], ['technical', 'Technical']] as const;
const CLOSED = ['closed', 'resolved'];
const card = 'w-full rounded-3xl border border-[var(--border)] bg-[var(--card)] p-4 text-left';
const field = 'w-full rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 text-base outline-none focus:border-[var(--foreground)]';
const primary = 'w-full rounded-2xl bg-[var(--foreground)] py-4 font-semibold text-[var(--background)] disabled:opacity-40';
const muted = 'text-[var(--muted-foreground)]';
const when = (iso: string) => new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const label = (s: string) => s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

function Header({ title, sub, onBack }: { title: string; sub?: string; onBack: () => void }) {
  return (
    <header className="flex items-center gap-3 border-b border-[var(--border)] px-4 pb-3 pt-[calc(env(safe-area-inset-top)+12px)]">
      <button onClick={onBack} aria-label="Back" className="rounded-full p-2"><ArrowLeft size={20} /></button>
      <div className="min-w-0">
        <h1 className="truncate text-lg font-bold">{title}</h1>
        {sub && <p className={`text-xs ${muted}`}>{sub}</p>}
      </div>
    </header>
  );
}
const Shell = ({ children }: { children: ReactNode }) => (
  <div className="mx-auto flex h-full w-full max-w-2xl flex-col bg-[var(--background)] text-[var(--foreground)]">{children}</div>
);

export function SupportCenterScreen({ goBack, navigate }: { goBack: () => void; navigate?: (screen: 'help-center') => void }) {
  const { authStatus } = useAuth() as any;
  const [view, setView] = useState<'list' | 'thread' | 'new' | 'agent'>('list');
  const [cases, setCases] = useState<SupportCase[]>([]);
  const [active, setActive] = useState<SupportCase | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [input, setInput] = useState('');
  const [files, setFiles] = useState<SupportAttachment[]>([]);
  const [busy, setBusy] = useState(false);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('general');
  const [body, setBody] = useState('');
  const scroller = useRef<HTMLDivElement>(null);
  const fail = (e: unknown, fallback: string) => setError(e instanceof Error && e.message ? e.message : fallback);

  const loadCases = useCallback(async () => {
    if (authStatus !== 'authenticated') { setLoading(false); return; }
    try { setCases((await supportApi.listMyCases()).cases ?? []); setError(''); }
    catch (e) { fail(e, 'Could not load your conversations.'); }
    finally { setLoading(false); }
  }, [authStatus]);
  useEffect(() => { void loadCases(); }, [loadCases]);

  const caseId = view === 'thread' ? active?.id : undefined;
  // Live chat: check for new replies every 5 seconds while the conversation is open and visible.
  useEffect(() => {
    if (!caseId) return;
    let live = true;
    const pull = () => {
      if (document.hidden) return;
      supportApi.getCase(caseId)
        .then((full) => { if (live) { setActive(full); setMessages(full.messages ?? []); setError(''); } })
        .catch(() => live && setError('Connection lost. Retrying…'));
    };
    pull();
    const timer = window.setInterval(pull, 5000);
    return () => { live = false; window.clearInterval(timer); };
  }, [caseId]);
  useEffect(() => { scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' }); }, [messages.length]);

  const open = (c: SupportCase) => { setActive(c); setMessages([]); setInput(''); setFiles([]); setError(''); setView('thread'); };
  const pick = async (list: FileList | null) => {
    try {
      const next = await Promise.all(Array.from(list ?? []).slice(0, 3 - files.length).map(supportApi.fileToAttachment));
      setFiles((f) => [...f, ...next]);
    } catch (e) { fail(e, 'Could not attach that file.'); }
  };
  const send = async () => {
    if (!active || busy || (!input.trim() && !files.length)) return;
    setBusy(true);
    try {
      const msg = await supportApi.postMessage(active.id, input.trim() || '(attachment)', files);
      setMessages((m) => (m.some((x) => x.id === msg.id) ? m : [...m, msg]));
      setInput(''); setFiles([]); setError('');
    } catch (e) { fail(e, 'Message not sent. Try again.'); }
    finally { setBusy(false); }
  };
  const create = async () => {
    setBusy(true);
    try {
      const created = await supportApi.createCase({ subject: subject.trim(), category, body: body.trim() });
      setSubject(''); setBody('');
      void loadCases();
      open(created);
    } catch (e) { fail(e, 'Could not start the conversation.'); }
    finally { setBusy(false); }
  };

  if (view === 'agent') return <SupportAgentChat onBack={() => setView('list')} />;

  const alert = error && <p role="alert" className="px-4 py-2 text-sm text-red-500">{error}</p>;

  if (view === 'new') return (
    <Shell>
      <Header title="Talk to our team" sub="Tell us what happened" onBack={() => setView('list')} />
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map(([id, name]) => (
            <button key={id} onClick={() => setCategory(id)} aria-pressed={category === id}
              className={`rounded-full border border-[var(--border)] px-4 py-2 text-sm ${category === id ? 'bg-[var(--foreground)] text-[var(--background)]' : ''}`}>{name}</button>
          ))}
        </div>
        <input className={field} maxLength={120} placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
        <textarea className={`${field} min-h-36`} maxLength={4000} placeholder="Describe the problem. Include amounts, dates and references." value={body} onChange={(e) => setBody(e.target.value)} />
        <p className={`text-xs ${muted}`}>Never share your password, PIN or authenticator code. Our team will not ask for them.</p>
        {alert}
        <button className={primary} disabled={busy || subject.trim().length < 3 || !body.trim()} onClick={create}>{busy ? 'Starting…' : 'Start conversation'}</button>
      </div>
    </Shell>
  );

  if (view === 'thread' && active) {
    const closed = CLOSED.includes(active.status);
    return (
      <Shell>
        <Header title={active.subject} sub={`${label(active.status)} · replies appear here automatically`} onBack={() => { setView('list'); void loadCases(); }} />
        <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
          {messages.map((m) => {
            const mine = m.senderRole === 'user';
            if (m.senderRole === 'system') return <p key={m.id} className={`text-center text-xs ${muted}`}>{m.body}</p>;
            return (
              <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                <div className={`max-w-[85%] whitespace-pre-wrap break-words rounded-3xl px-4 py-3 text-sm ${mine ? 'rounded-br-md bg-[var(--foreground)] text-[var(--background)]' : 'rounded-bl-md border border-[var(--border)] bg-[var(--card)]'}`}>
                  {m.body}
                  {m.attachments?.map((a) => <a key={a.name} href={a.dataUrl?.startsWith('data:') ? a.dataUrl : undefined} download={a.name} className="mt-2 block underline">{a.name}</a>)}
                </div>
                <span className={`mt-1 text-[11px] ${muted}`}>{mine ? 'You' : 'Support'} · {when(m.createdAt)}</span>
              </div>
            );
          })}
        </div>
        {alert}
        {closed ? (
          <div className="p-4"><button className={primary} onClick={() => setView('new')}>This conversation is closed. Start a new one</button></div>
        ) : (
          <div className="border-t border-[var(--border)] px-3 pt-3 pb-[calc(env(safe-area-inset-bottom)+12px)]">
            {files.map((f, i) => (
              <button key={i} onClick={() => setFiles((all) => all.filter((_, j) => j !== i))} className="mb-2 mr-2 inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1 text-xs">{f.name}<X size={12} /></button>
            ))}
            <div className="flex items-end gap-2">
              <label className="cursor-pointer rounded-full p-3" aria-label="Attach file"><Paperclip size={20} />
                <input type="file" multiple hidden onChange={(e) => { void pick(e.target.files); e.target.value = ''; }} />
              </label>
              <textarea rows={1} className={`${field} max-h-32 flex-1 resize-none !p-3`} placeholder="Write a message" value={input} onChange={(e) => setInput(e.target.value)} />
              <button onClick={send} disabled={busy || (!input.trim() && !files.length)} aria-label="Send" className="rounded-full bg-[var(--foreground)] p-3 text-[var(--background)] disabled:opacity-40"><Send size={20} /></button>
            </div>
          </div>
        )}
      </Shell>
    );
  }

  const shown = cases.filter((c) => c.subject.toLowerCase().includes(query.toLowerCase()));
  const tiles = [
    { icon: Bot, title: 'AI assistant', text: 'Instant help with deposits and transactions', go: () => setView('agent') },
    { icon: MessageCircle, title: 'Talk to our team', text: 'Start a conversation with a person', go: () => setView('new') },
    ...(navigate ? [{ icon: BookOpen, title: 'Help centre', text: 'Guides and common questions', go: () => navigate('help-center') }] : []),
  ];
  return (
    <Shell>
      <Header title="Support" onBack={goBack} />
      <div className="flex-1 space-y-3 overflow-y-auto p-4 pb-[calc(env(safe-area-inset-bottom)+24px)]">
        <h2 className="text-2xl font-bold">How can we help?</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {tiles.map((t) => (
            <button key={t.title} onClick={t.go} className={`${card} flex items-center gap-3 sm:flex-col sm:items-start`}>
              <t.icon size={22} />
              <span className="flex-1"><span className="block font-semibold">{t.title}</span><span className={`block text-xs ${muted}`}>{t.text}</span></span>
              <ChevronRight size={16} className="sm:hidden" />
            </button>
          ))}
        </div>
        <h3 className="pt-3 font-bold">Browse by topic</h3>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map(([id, name]) => (
            <button key={id} onClick={() => { setCategory(id); setView('new'); }} className="rounded-full border border-[var(--border)] px-4 py-2 text-sm">{name}</button>
          ))}
        </div>
        <h3 className="pt-3 font-bold">Your conversations</h3>
        {cases.length > 0 && (
          <div className="relative"><Search size={16} className="absolute left-4 top-4" />
            <input className={`${field} !py-3 !pl-10`} placeholder="Search your support requests" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        )}
        {alert}
        {loading && <div className={`${card} h-20 animate-pulse`} />}
        {!loading && !shown.length && !error && <p className={`${card} text-center text-sm ${muted}`}>{query ? 'No matches.' : 'No conversations yet.'}</p>}
        {shown.map((c) => (
          <button key={c.id} onClick={() => open(c)} className={card}>
            <span className="flex items-start justify-between gap-3">
              <span className="min-w-0 truncate font-semibold">{c.subject}</span>
              <span className={`shrink-0 rounded-full border border-[var(--border)] px-2 py-0.5 text-[11px] ${CLOSED.includes(c.status) ? muted : 'text-green-500'}`}>{label(c.status)}</span>
            </span>
            <span className={`mt-1 block text-xs ${muted}`}>{label(c.category)} · {when(c.updatedAt)}</span>
          </button>
        ))}
      </div>
    </Shell>
  );
}
