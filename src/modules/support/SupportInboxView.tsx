import { useEffect, useState } from 'react';
import { LifeBuoy, LogOut, MessageCircle, Send } from 'lucide-react';
import { useAuth } from '../../core/auth/AuthContext';
import { getSupabaseClient } from '../../core/supabase/client';

interface Conversation { id: string; user_id: string; customer_email: string; subject: string; status: string; updated_at: string; }
interface Message { id: string; sender_role: string; content: string; created_at: string; }

export function SupportInboxView() {
  const { user, signOut } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const db = getSupabaseClient();

  const loadConversations = async (showLoading = true) => {
    if (!db) return;
    if (showLoading) setLoading(true);
    const { data, error: queryError } = await db.from('veltro_support_conversations').select('id,user_id,customer_email,subject,status,updated_at').order('updated_at', { ascending: false });
    if (queryError) setError(queryError.message); else { setConversations(data ?? []); if (!selectedId && data?.length) setSelectedId(data[0].id); }
    if (showLoading) setLoading(false);
  };
  const loadMessages = async (id: string) => {
    if (!db) return;
    const { data, error: queryError } = await db.from('veltro_support_messages').select('id,sender_role,content,created_at').eq('conversation_id', id).order('created_at', { ascending: true });
    if (queryError) setError(queryError.message); else setMessages(data ?? []);
  };
  useEffect(() => { void loadConversations(); }, []);
  useEffect(() => { if (selectedId) void loadMessages(selectedId); else setMessages([]); }, [selectedId]);
  useEffect(() => {
    const interval = window.setInterval(() => {
      void loadConversations(false);
      if (selectedId) void loadMessages(selectedId);
    }, 5000);
    return () => window.clearInterval(interval);
  }, [selectedId]);

  const send = async () => {
    const content = draft.trim();
    if (!db || !user || !selectedId || !content || sending) return;
    setSending(true); setError(null);
    const { error: messageError } = await db.from('veltro_support_messages').insert({ conversation_id: selectedId, sender_user_id: user.id, sender_role: 'support', content });
    if (messageError) setError(messageError.message);
    else { setDraft(''); await loadMessages(selectedId); await loadConversations(); }
    setSending(false);
  };
  const setStatus = async (status: 'open' | 'pending' | 'closed') => {
    if (!db || !selectedId) return;
    const { error: updateError } = await db.from('veltro_support_conversations').update({ status }).eq('id', selectedId);
    if (updateError) setError(updateError.message); else await loadConversations();
  };

  return <div className="min-h-screen bg-slate-50 p-4 sm:p-8">
    <div className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5"><div className="flex items-center gap-3"><div className="rounded-xl bg-blue-50 p-3 text-blue-700"><LifeBuoy className="h-6 w-6"/></div><div><p className="text-xs font-semibold uppercase tracking-wider text-blue-700">Veltro Support</p><h1 className="font-display text-2xl font-semibold text-slate-950">Customer conversations</h1><p className="mt-1 text-xs text-slate-500">Support-only workspace. Business records and organisation settings are not available here.</p></div></div><button type="button" onClick={() => void signOut()} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"><LogOut className="h-4 w-4"/>Sign out</button></header>
      {error && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{error}</p>}
      <div className="grid min-h-[650px] overflow-hidden rounded-xl border border-slate-200 bg-white md:grid-cols-[340px_1fr]">
        <aside className="border-b border-slate-200 md:border-b-0 md:border-r"><div className="border-b border-slate-200 p-4"><h2 className="text-sm font-semibold text-slate-900">Inbox <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs">{conversations.length}</span></h2></div>{loading ? <p className="p-4 text-sm text-slate-500">Loading conversations…</p> : conversations.map((conversation) => <button key={conversation.id} type="button" onClick={() => setSelectedId(conversation.id)} className={`block w-full border-b border-slate-100 p-4 text-left ${selectedId === conversation.id ? 'bg-blue-50' : 'hover:bg-slate-50'}`}><span className="block truncate text-sm font-semibold text-slate-900">{conversation.subject}</span><span className="mt-1 block text-xs text-slate-500">{conversation.customer_email} · {new Date(conversation.updated_at).toLocaleString()}</span><span className="mt-1 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[10px] capitalize text-slate-600">{conversation.status}</span></button>)}</aside>
        <section className="flex min-h-[650px] flex-col"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4"><div className="flex items-center gap-2"><MessageCircle className="h-4 w-4 text-blue-700"/><h2 className="text-sm font-semibold text-slate-900">{conversations.find((item) => item.id === selectedId)?.subject ?? 'Select a conversation'}</h2></div>{selectedId && <div className="flex gap-2">{(['open','pending','closed'] as const).map((status) => <button key={status} type="button" onClick={() => void setStatus(status)} className={`rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize ${conversations.find((item) => item.id === selectedId)?.status === status ? 'border-blue-300 bg-blue-50 text-blue-800' : 'border-slate-200 text-slate-600'}`}>{status}</button>)}</div>}</div>
        <div className="flex-1 space-y-3 overflow-y-auto p-5">{messages.map((message) => <div key={message.id} className={`flex ${message.sender_role === 'support' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[85%] rounded-2xl px-4 py-3 ${message.sender_role === 'support' ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-800'}`}><p className="whitespace-pre-wrap text-sm">{message.content}</p><p className={`mt-2 text-[10px] ${message.sender_role === 'support' ? 'text-blue-100' : 'text-slate-500'}`}>{new Date(message.created_at).toLocaleString()}</p></div></div>)}</div>
        {selectedId && <div className="flex items-end gap-2 border-t border-slate-200 p-4"><textarea aria-label="Support reply" value={draft} onChange={(event) => setDraft(event.target.value)} rows={2} maxLength={8000} placeholder="Reply to customer…" className="min-h-12 flex-1 resize-y rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"/><button type="button" onClick={() => void send()} disabled={sending || !draft.trim()} className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"><Send className="h-4 w-4"/>Send</button></div>}</section>
      </div>
    </div>
  </div>;
}
