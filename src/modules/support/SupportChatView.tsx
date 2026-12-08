import { useEffect, useState } from 'react';
import { LifeBuoy, MessageCircle, Plus, Send } from 'lucide-react';
import { useAuth } from '../../core/auth/AuthContext';
import { getSupabaseClient } from '../../core/supabase/client';

interface Conversation { id: string; subject: string; status: string; updated_at: string; }
interface Message { id: string; sender_role: string; content: string; created_at: string; }

interface SupportChatViewProps {
  compact?: boolean;
}

export function SupportChatView({ compact = false }: SupportChatViewProps) {
  const { user, activeOrganisation } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const db = getSupabaseClient();

  const loadConversations = async (showLoading = true) => {
    if (!db || !user) return;
    if (showLoading) setLoading(true);
    const { data, error: queryError } = await db.from('veltro_support_conversations').select('id,subject,status,updated_at').eq('user_id', user.id).order('updated_at', { ascending: false });
    if (queryError) setError(queryError.message);
    else {
      setConversations(data ?? []);
      if (!selectedId && data?.length) setSelectedId(data[0].id);
    }
    if (showLoading) setLoading(false);
  };

  const loadMessages = async (id: string) => {
    if (!db) return;
    const { data, error: queryError } = await db.from('veltro_support_messages').select('id,sender_role,content,created_at').eq('conversation_id', id).order('created_at', { ascending: true });
    if (queryError) setError(queryError.message); else setMessages(data ?? []);
  };

  useEffect(() => { void loadConversations(); }, [user?.id]);
  useEffect(() => { if (selectedId) void loadMessages(selectedId); else setMessages([]); }, [selectedId]);
  useEffect(() => {
    if (!selectedId) return;
    const interval = window.setInterval(() => {
      void loadConversations(false);
      void loadMessages(selectedId);
    }, 5000);
    return () => window.clearInterval(interval);
  }, [selectedId, user?.id]);

  const send = async () => {
    const content = draft.trim();
    if (!db || !user || !content || sending) return;
    setSending(true); setError(null);
    try {
      let conversationId = selectedId;
      if (!conversationId) {
        const { data, error: createError } = await db.from('veltro_support_conversations').insert({ user_id: user.id, customer_email: user.email ?? '', organization_id: activeOrganisation?.id ?? null, subject: content.slice(0, 80) || 'Customer support' }).select('id').single();
        if (createError) throw createError;
        conversationId = data.id;
        setSelectedId(conversationId);
      }
      const { error: messageError } = await db.from('veltro_support_messages').insert({ conversation_id: conversationId, sender_user_id: user.id, sender_role: 'customer', content });
      if (messageError) throw messageError;
      setDraft('');
      await loadConversations();
      await loadMessages(conversationId);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Message could not be sent.'); }
    finally { setSending(false); }
  };

  return <div className={compact ? 'flex h-full min-h-0 flex-col bg-white' : 'mx-auto max-w-5xl space-y-5'}>
    {!compact && <header className="flex items-center gap-3 border-b border-slate-200 pb-5"><div className="rounded-xl bg-blue-50 p-3 text-blue-700"><LifeBuoy className="h-6 w-6"/></div><div><p className="text-xs font-semibold uppercase tracking-wider text-blue-700">Veltro customer care</p><h1 className="font-display text-2xl font-semibold text-slate-950">How can we help?</h1><p className="mt-1 text-sm text-slate-600">Send us a message. Your conversation history stays here.</p></div></header>}
    {error && <p role="alert" className={compact ? 'mx-3 mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-800' : 'rounded-lg bg-amber-50 p-3 text-sm text-amber-800'}>{error}</p>}
    <div className={compact ? 'flex min-h-0 flex-1 flex-col overflow-hidden' : 'grid min-h-[520px] overflow-hidden rounded-xl border border-slate-200 bg-white md:grid-cols-[260px_1fr]'}>
      <aside className={compact ? 'flex max-h-28 shrink-0 gap-2 overflow-x-auto border-b border-slate-200 p-2' : 'border-b border-slate-200 p-3 md:border-b-0 md:border-r'}>
        <button type="button" onClick={() => { setSelectedId(null); setMessages([]); }} className={compact ? 'flex shrink-0 items-center justify-center gap-1 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white' : 'mb-3 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-3 py-2.5 text-sm font-semibold text-white'}><Plus className="h-4 w-4"/>New</button>
        {!compact && <h2 className="px-2 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Previous conversations</h2>}
        {loading ? <p className="p-2 text-xs text-slate-500">Loading…</p> : conversations.map((conversation) => <button key={conversation.id} type="button" onClick={() => setSelectedId(conversation.id)} className={compact ? `max-w-40 shrink-0 rounded-lg border px-3 py-2 text-left ${selectedId === conversation.id ? 'border-blue-200 bg-blue-50 text-blue-900' : 'border-slate-200 text-slate-700'}` : `mb-1 w-full rounded-lg p-3 text-left ${selectedId === conversation.id ? 'bg-blue-50 text-blue-900' : 'hover:bg-slate-50 text-slate-700'}`}><span className="block truncate text-xs font-medium">{conversation.subject}</span><span className="mt-1 block text-[10px] capitalize text-slate-500">{conversation.status} · {new Date(conversation.updated_at).toLocaleDateString()}</span></button>)}
      </aside>
      <section className={compact ? 'flex min-h-0 flex-1 flex-col' : 'flex min-h-[520px] flex-col'}>
        <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-3"><MessageCircle className="h-4 w-4 shrink-0 text-blue-700"/><h2 className="truncate text-xs font-semibold text-slate-900">{selectedId ? conversations.find((item) => item.id === selectedId)?.subject ?? 'Support conversation' : 'New support conversation'}</h2></div>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">{messages.length ? messages.map((message) => <div key={message.id} className={`flex ${message.sender_role === 'customer' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[88%] rounded-2xl px-3 py-2 ${message.sender_role === 'customer' ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-800'}`}><p className="whitespace-pre-wrap text-xs">{message.content}</p><p className={`mt-1 text-[9px] ${message.sender_role === 'customer' ? 'text-blue-100' : 'text-slate-500'}`}>{new Date(message.created_at).toLocaleString()}</p></div></div>) : <div className="flex h-full min-h-32 flex-col items-center justify-center text-center"><MessageCircle className="h-7 w-7 text-slate-300"/><p className="mt-2 text-xs font-medium text-slate-700">Start a conversation</p><p className="mt-1 text-[11px] text-slate-500">Our support team will reply here.</p></div>}</div>
        <div className="flex shrink-0 items-end gap-2 border-t border-slate-200 p-3"><textarea aria-label="Your support message" value={draft} onChange={(event) => setDraft(event.target.value)} rows={2} maxLength={8000} placeholder="Write your message…" className="min-h-11 min-w-0 flex-1 resize-none rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-500"/><button type="button" onClick={() => void send()} disabled={sending || !draft.trim()} className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-blue-700 px-3 py-3 text-xs font-semibold text-white disabled:opacity-50"><Send className="h-3.5 w-3.5"/>Send</button></div>
      </section>
    </div>
  </div>;
}
