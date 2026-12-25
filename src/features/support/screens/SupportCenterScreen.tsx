import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus, MessageSquare, Paperclip, Send, Loader, Image as ImageIcon, X, Circle,
  Search, ShieldCheck, Wallet, CreditCard, UserRound, Wrench, BookOpen, Headphones, ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../../shared/context/AuthContext';
import * as supportApi from '../../../shared/api/support';
import type { SupportCase, SupportMessage, SupportAttachment } from '../../../shared/api/support';
import { ApiError } from '../../../shared/api/types';
import { FeatureAlert } from '../../../shared/components/FeatureAlert';
import { PageTop } from '../../../shared/components/PageTop';
import { BackButton } from '../../../shared/components/BackButton';
import { PageHeader } from '../../../shared/components/PageHeader';
import { SupportAgentChat } from '../components/SupportAgentChat';

interface SupportCenterScreenProps {
  goBack: () => void;
  navigate?: (screen: 'help-center') => void;
}

const CATEGORIES = [
  { id: 'account', label: 'Account & sign-in', hint: 'Profile, password and access', icon: UserRound },
  { id: 'wallet', label: 'Wallet & transfers', hint: 'Balances, deposits and withdrawals', icon: Wallet },
  { id: 'payments', label: 'Payments & bills', hint: 'Pay-ins, cash-outs and services', icon: CreditCard },
  { id: 'kyc', label: 'Identity verification', hint: 'NIN, BVN and verification status', icon: ShieldCheck },
  { id: 'technical', label: 'Technical issue', hint: 'App errors and troubleshooting', icon: Wrench },
  { id: 'general', label: 'Something else', hint: 'Any other question', icon: MessageSquare },
];

function statusColor(s: string) {
  if (s === 'open') return 'var(--positive)';
  if (s === 'pending') return 'var(--primary)';
  return 'var(--muted-foreground)';
}

/** User enterprise support centre — cases, thread chat, image/file upload. */
export function SupportCenterScreen({ goBack, navigate }: SupportCenterScreenProps) {
  const { status: authStatus } = useAuth();
  const [cases, setCases] = useState<SupportCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<'list' | 'thread' | 'new' | 'agent'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [active, setActive] = useState<SupportCase | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<SupportAttachment[]>([]);
  const [sending, setSending] = useState(false);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('general');
  const [body, setBody] = useState('');
  const filteredCases = useMemo(() => cases.filter((item) => `${item.subject} ${item.category} ${item.status}`.toLowerCase().includes(searchQuery.trim().toLowerCase())), [cases, searchQuery]);
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const loadCases = useCallback(async () => {
    if (authStatus !== 'authenticated') {
      setCases([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await supportApi.listMyCases();
      setCases(res.cases || []);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load cases');
    } finally {
      setLoading(false);
    }
  }, [authStatus]);

  useEffect(() => {
    void loadCases();
  }, [loadCases]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const openCase = async (c: SupportCase) => {
    setError(null);
    setActive(c);
    setView('thread');
    try {
      const full = await supportApi.getCase(c.id);
      setActive(full);
      setMessages(full.messages || []);
    } catch {
      setMessages([]);
      setError('Could not load this support conversation. Try again.');
    }
  };

  const onPickFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    try {
      const next: SupportAttachment[] = [];
      for (const f of Array.from(files).slice(0, 3 - attachments.length)) {
        next.push(await supportApi.fileToAttachment(f));
      }
      setAttachments((prev) => [...prev, ...next].slice(0, 3));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Attachment failed');
    }
  };

  const sendReply = async () => {
    if (!active || (!input.trim() && !attachments.length)) return;
    setSending(true);
    try {
      const msg = await supportApi.postMessage(active.id, input.trim() || '(attachment)', attachments);
      setMessages((prev) => [...prev, msg]);
      setInput('');
      setAttachments([]);
      void loadCases();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Send failed');
    } finally {
      setSending(false);
    }
  };

  const createNew = async () => {
    if (!subject.trim() || !body.trim()) return;
    setSending(true);
    try {
      const created = await supportApi.createCase({
        subject: subject.trim(),
        category,
        body: body.trim(),
        attachments,
      });
      setSubject('');
      setBody('');
      setAttachments([]);
      setView('list');
      await loadCases();
      await openCase(created);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not open case');
    } finally {
      setSending(false);
    }
  };

  if (authStatus !== 'authenticated') {
    return (
      <div className="flex flex-col h-full" style={{ background: 'var(--background)' }}>
        <PageTop />
        <Header title="Support Centre" onBack={goBack} />
        <div className="px-5">
          <FeatureAlert reason="generic" message="Sign in to open support cases with our team." />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full" style={{ background: 'var(--background)' }}>
      <PageTop />

      {view === 'agent' && <SupportAgentChat onBack={() => setView('list')} />}

      {view === 'list' && (
        <>
          <Header title="Support" onBack={goBack} right={
            <button type="button" onClick={() => setView('new')} className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }} aria-label="Create support request"><Plus size={19} /></button>
          } />
          <div className="flex-1 overflow-y-auto px-5 pb-8">
            <section className="rounded-[26px] p-5 mb-5 overflow-hidden relative" style={{ background: 'var(--foreground)', color: 'var(--background)' }}>
              <div className="absolute -right-8 -top-10 w-36 h-36 rounded-full opacity-10" style={{ border: '1px solid currentColor' }} />
              <div className="relative">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] opacity-70"><Headphones size={13} /> Convia support</span>
                <h2 className="text-[25px] leading-tight font-bold mt-3 tracking-tight">How can we help?</h2>
                <p className="text-[13px] leading-relaxed mt-2 opacity-70 max-w-[300px]">Find an answer, check a request, or talk to our support assistant.</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <button type="button" onClick={() => setView('agent')} className="h-11 px-4 rounded-full inline-flex items-center gap-2 text-sm font-bold" style={{ background: 'var(--background)', color: 'var(--foreground)' }}><MessageSquare size={16} /> Chat with support <ChevronRight size={15} /></button>
                  <button type="button" onClick={() => navigate?.('help-center')} className="h-11 px-4 rounded-full inline-flex items-center gap-2 text-sm font-semibold" style={{ background: 'rgba(255,255,255,0.12)', color: 'var(--background)', border: '1px solid rgba(255,255,255,0.22)' }}><BookOpen size={15} /> Help articles</button>
                </div>
              </div>
            </section>
            <label className="h-12 rounded-2xl px-4 flex items-center gap-3 mb-5" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
              <Search size={17} style={{ color: 'var(--muted-foreground)' }} />
              <input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search your support requests" className="flex-1 min-w-0 bg-transparent outline-none text-sm" style={{ color: 'var(--foreground)' }} />
              {searchQuery && <button type="button" onClick={() => setSearchQuery('')} aria-label="Clear search"><X size={15} style={{ color: 'var(--muted-foreground)' }} /></button>}
            </label>
            <div className="flex items-center justify-between mb-3"><div><h3 className="text-sm font-bold" style={{ color: 'var(--foreground)' }}>Browse by topic</h3><p className="text-xs mt-1" style={{ color: 'var(--muted-foreground)' }}>Choose what you need help with</p></div><BookOpen size={18} style={{ color: 'var(--muted-foreground)' }} /></div>
            <div className="grid grid-cols-2 gap-2.5 mb-6">
              {CATEGORIES.filter((item) => !searchQuery || `${item.label} ${item.hint}`.toLowerCase().includes(searchQuery.toLowerCase())).map((item) => {
                const Icon = item.icon;
                return <button key={item.id} type="button" onClick={() => { setCategory(item.id); setSubject(''); setBody(''); setView('new'); }} className="rounded-2xl p-3.5 text-left min-h-[112px]" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
                  <span className="w-9 h-9 rounded-xl flex items-center justify-center mb-3" style={{ background: 'var(--muted)', color: 'var(--foreground)' }}><Icon size={17} /></span>
                  <span className="block text-[13px] font-bold" style={{ color: 'var(--foreground)' }}>{item.label}</span>
                  <span className="block text-[11px] leading-snug mt-1" style={{ color: 'var(--muted-foreground)' }}>{item.hint}</span>
                </button>;
              })}
            </div>
            <div className="flex items-center justify-between mb-3"><div><h3 className="text-sm font-bold" style={{ color: 'var(--foreground)' }}>Your requests</h3><p className="text-xs mt-1" style={{ color: 'var(--muted-foreground)' }}>Track replies and updates from the team</p></div><button type="button" onClick={() => void loadCases()} className="text-xs font-semibold" style={{ color: 'var(--foreground)' }}>Refresh</button></div>
            {error && <FeatureAlert reason="generic" message={error} />}
            {loading && cases.length === 0 && <div className="flex justify-center py-8"><Loader className="animate-spin" style={{ color: 'var(--muted-foreground)' }} /></div>}
            {!loading && !error && filteredCases.length === 0 && <div className="rounded-2xl p-5 text-center" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}><MessageSquare size={23} className="mx-auto mb-2" style={{ color: 'var(--muted-foreground)' }} /><p className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>{searchQuery ? 'No matching requests' : 'No support requests yet'}</p><p className="text-xs mt-1" style={{ color: 'var(--muted-foreground)' }}>{searchQuery ? 'Try another search term.' : 'When you contact the team, your conversations will appear here.'}</p></div>}
            <div className="flex flex-col gap-2">{filteredCases.map((c) => <button key={c.id} type="button" onClick={() => void openCase(c)} className="text-left p-4 rounded-2xl" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
              <div className="flex items-center justify-between gap-3 mb-2"><span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide" style={{ color: 'var(--muted-foreground)' }}><Circle size={8} fill={statusColor(c.status)} color={statusColor(c.status)} />{c.status} · {c.category}</span><ChevronRight size={15} style={{ color: 'var(--muted-foreground)' }} /></div>
              <p className="text-sm font-bold" style={{ color: 'var(--foreground)' }}>{c.subject}</p><p className="text-xs mt-1 truncate" style={{ color: 'var(--muted-foreground)' }}>{c.messages?.[0]?.body || 'Open conversation to view updates'}</p>
            </button>)}</div>
          </div>
        </>
      )}
      {view === 'new' && (
        <>
          <Header title="New case" onBack={() => setView('list')} />
          <div className="flex-1 overflow-y-auto px-5 pb-8">
            <label style={labelStyle}>Subject</label>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Brief summary"
              className="w-full px-4 py-3 rounded-[14px] mb-4 outline-none"
              style={inputStyle}
            />
            <label style={labelStyle}>Category</label>
            <div className="flex flex-wrap gap-2 mb-4">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className="px-3 py-1.5 rounded-full"
                  style={{
                    background: category === c.id ? 'var(--primary)' : 'var(--muted)',
                    color: category === c.id ? '#fff' : 'var(--foreground)',
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <label style={labelStyle}>Message</label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={5}
              placeholder="Describe the issue…"
              className="w-full px-4 py-3 rounded-[14px] mb-4 outline-none resize-none"
              style={inputStyle}
            />
            <AttachmentBar
              attachments={attachments}
              onRemove={(i) => setAttachments((p) => p.filter((_, idx) => idx !== i))}
              onAdd={() => fileRef.current?.click()}
            />
            <input
              ref={fileRef}
              type="file"
              accept="image/*,.pdf,.txt"
              multiple
              className="hidden"
              onChange={(e) => void onPickFiles(e.target.files)}
            />
            <button
              type="button"
              disabled={sending || !subject.trim() || !body.trim()}
              onClick={() => void createNew()}
              className="w-full py-3.5 rounded-[16px] text-white mt-4"
              style={{ background: 'var(--primary)', fontWeight: 700, opacity: sending ? 0.6 : 1 }}
            >
              {sending ? 'Opening…' : 'Open case'}
            </button>
          </div>
        </>
      )}

      {view === 'thread' && active && (
        <>
          <Header
            title={active.subject}
            onBack={() => {
              setView('list');
              setActive(null);
            }}
            subtitle={`${active.status} · ${active.category}`}
          />
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3">
            {error && <FeatureAlert reason="generic" message={error} />}
            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} mine={m.senderRole === 'user'} />
            ))}
          </div>
          {active.status !== 'closed' ? (
            <div className="px-4 pb-5 pt-2" style={{ borderTop: '1px solid var(--border)' }}>
              <AttachmentBar
                attachments={attachments}
                onRemove={(i) => setAttachments((p) => p.filter((_, idx) => idx !== i))}
                onAdd={() => fileRef.current?.click()}
              />
              <input
                ref={fileRef}
                type="file"
                accept="image/*,.pdf,.txt"
                multiple
                className="hidden"
                onChange={(e) => void onPickFiles(e.target.files)}
              />
              <div className="flex items-end gap-2 mt-2">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && void sendReply()}
                  placeholder="Write a reply…"
                  className="flex-1 px-4 py-3 rounded-[14px] outline-none"
                  style={inputStyle}
                />
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => void sendReply()}
                  className="w-11 h-11 rounded-2xl flex items-center justify-center"
                  style={{ background: 'var(--primary)' }}
                >
                  {sending ? <Loader size={18} className="animate-spin" color="#fff" /> : <Send size={18} color="#fff" />}
                </button>
              </div>
            </div>
          ) : (
            <p className="text-center py-4" style={{ color: 'var(--muted-foreground)', fontSize: 13 }}>
              This case is closed. Open a new case if you still need help.
            </p>
          )}
        </>
      )}
    </div>
  );
}

function Header({
  title,
  onBack,
  right,
  subtitle,
}: {
  title: string;
  onBack: () => void;
  right?: React.ReactNode;
  subtitle?: string;
}) {
  return (
    <PageHeader
      title={title}
      subtitle={subtitle}
      leading={<BackButton onClick={onBack} />}
      trailing={right}
      className="mb-4"
    />
  );
}

function MessageBubble({ message, mine }: { message: SupportMessage; mine: boolean }) {
  const isSystem = message.senderRole === 'system';
  if (isSystem) {
    return (
      <p className="text-center my-3" style={{ color: 'var(--muted-foreground)', fontSize: 12 }}>
        {message.body}
      </p>
    );
  }
  const atts = Array.isArray(message.attachments) ? message.attachments : [];
  return (
    <div className={`flex flex-col mb-3 ${mine ? 'items-end' : 'items-start'}`}>
      <div
        className="px-3.5 py-2.5 rounded-[16px] max-w-[85%]"
        style={{
          background: mine ? 'var(--primary)' : 'var(--card)',
          color: mine ? '#fff' : 'var(--foreground)',
          border: mine ? 'none' : '1px solid var(--border)',
          fontSize: 14,
          lineHeight: 1.45,
        }}
      >
        {message.body}
        {atts.map((a, i) => (
          <div key={i} className="mt-2">
            {a.mimeType?.startsWith('image/') && a.dataUrl ? (
              <img src={a.dataUrl} alt={a.name} className="rounded-lg max-h-40 max-w-full" />
            ) : (
              <span style={{ fontSize: 12, opacity: 0.9 }}>
                <Paperclip size={12} className="inline" /> {a.name}
              </span>
            )}
          </div>
        ))}
      </div>
      <span style={{ color: 'var(--muted-foreground)', fontSize: 10, marginTop: 4 }}>
        {mine ? 'You' : message.senderRole === 'agent' ? 'Support' : message.senderRole} ·{' '}
        {new Date(message.createdAt).toLocaleString()}
      </span>
    </div>
  );
}

function AttachmentBar({
  attachments,
  onRemove,
  onAdd,
}: {
  attachments: SupportAttachment[];
  onRemove: (i: number) => void;
  onAdd: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={onAdd}
        className="flex items-center gap-1.5 px-3 py-2 rounded-full"
        style={{ background: 'var(--muted)', fontSize: 12, color: 'var(--foreground)' }}
      >
        <ImageIcon size={14} /> Attach
      </button>
      {attachments.map((a, i) => (
        <span
          key={i}
          className="flex items-center gap-1 px-2 py-1 rounded-full"
          style={{ background: 'var(--muted)', fontSize: 11, color: 'var(--foreground)' }}
        >
          {a.name.slice(0, 16)}
          <button type="button" onClick={() => onRemove(i)} aria-label="Remove">
            <X size={12} />
          </button>
        </span>
      ))}
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  color: 'var(--muted-foreground)',
  fontSize: 12,
  fontWeight: 600,
  display: 'block',
  marginBottom: 6,
};

const inputStyle: React.CSSProperties = {
  background: 'var(--muted)',
  color: 'var(--foreground)',
  border: '1px solid var(--border)',
  fontSize: 14,
};
