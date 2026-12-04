import { useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, ArrowDownRight, ArrowUpRight, Lightbulb, RefreshCw } from 'lucide-react';
import { useAuth } from '../../core/auth/AuthContext';
import { getSupabaseClient } from '../../core/supabase/client';

interface InsightData {
  revenue: number;
  expenseTotal: number;
  salesCount: number;
  customerCount: number;
  productCount: number;
  lowStockCount: number;
  sales: Array<{ sold_at: string | null; total_amount: number | string }>;
}

const EMPTY: InsightData = { revenue: 0, expenseTotal: 0, salesCount: 0, customerCount: 0, productCount: 0, lowStockCount: 0, sales: [] };

function money(value: number, currency: string) {
  try { return new Intl.NumberFormat('en-NG', { style: 'currency', currency, maximumFractionDigits: 0 }).format(value); }
  catch { return `${currency} ${Math.round(value).toLocaleString('en-NG')}`; }
}

export function BusinessIntelligenceView() {
  const { activeOrganisation } = useAuth();
  const [data, setData] = useState<InsightData>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const currency = activeOrganisation?.base_currency ?? 'NGN';

  const load = async () => {
    if (!activeOrganisation) return;
    const db = getSupabaseClient();
    if (!db) { setError('The data service is not configured.'); setLoading(false); return; }
    setLoading(true);
    setError(null);
    try {
      const orgId = activeOrganisation.id;
      const [sales, expenses, customers, products, stock] = await Promise.all([
        db.from('sales').select('sold_at,total_amount,status').eq('organization_id', orgId).neq('status', 'cancelled').order('sold_at', { ascending: false }).limit(1000),
        db.from('expenses').select('amount,status').eq('organization_id', orgId).eq('status', 'recorded').limit(1000),
        db.from('customers').select('id', { count: 'exact', head: true }).eq('organization_id', orgId).eq('is_active', true),
        db.from('products').select('id', { count: 'exact', head: true }).eq('organization_id', orgId).eq('is_active', true),
        db.from('inventory_balances').select('quantity,reorder_level').eq('organization_id', orgId).limit(1000),
      ]);
      const failure = sales.error ?? expenses.error ?? customers.error ?? products.error ?? stock.error;
      if (failure) throw failure;
      const saleRows = sales.data ?? [];
      const expenseRows = expenses.data ?? [];
      const lowStockCount = (stock.data ?? []).filter((row) => Number(row.quantity ?? 0) <= Number(row.reorder_level ?? 0)).length;
      setData({
        revenue: saleRows.reduce((sum, row) => sum + (Number(row.total_amount) || 0), 0),
        expenseTotal: expenseRows.reduce((sum, row) => sum + (Number(row.amount) || 0), 0),
        salesCount: saleRows.length,
        customerCount: customers.count ?? 0,
        productCount: products.count ?? 0,
        lowStockCount,
        sales: saleRows.map((row) => ({ sold_at: typeof row.sold_at === 'string' ? row.sold_at : null, total_amount: typeof row.total_amount === 'number' || typeof row.total_amount === 'string' ? row.total_amount : 0 })),
      });
    } catch (cause) {
      setData(EMPTY);
      setError(cause instanceof Error ? cause.message : 'Business insights could not be loaded.');
    } finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, [activeOrganisation?.id]);

  const recommendations = useMemo(() => {
    const items: Array<{ title: string; detail: string; level: 'warning' | 'info' }> = [];
    if (data.salesCount === 0) items.push({ title: 'Start recording sales', detail: 'Your workspace has no completed sales yet, so sales trends cannot be evaluated.', level: 'info' });
    if (data.lowStockCount > 0) items.push({ title: 'Review replenishment', detail: `${data.lowStockCount} stock line(s) are at or below their reorder level. Check availability before accepting more orders.`, level: 'warning' });
    if (data.expenseTotal > data.revenue && data.salesCount > 0) items.push({ title: 'Review operating spend', detail: 'Recorded expenses exceed recorded sales value for the data currently available. This is a monitoring signal, not a profit calculation.', level: 'warning' });
    if (data.customerCount === 0) items.push({ title: 'Build your customer register', detail: 'Adding customer records helps you understand repeat business and outstanding relationships.', level: 'info' });
    if (items.length === 0) items.push({ title: 'Keep your records current', detail: 'Your basic operating indicators are in place. Review this page regularly as new transactions are recorded.', level: 'info' });
    return items;
  }, [data]);

  const maxSale = Math.max(1, ...data.sales.slice(0, 12).map((row) => Number(row.total_amount) || 0));

  return <div className="space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-5">
      <div><p className="text-xs font-semibold uppercase tracking-wider text-blue-700">Veltro Business Intelligence</p><h1 className="mt-1 font-display text-2xl font-semibold text-slate-950">Understand what needs attention</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Practical insights from records already in {activeOrganisation?.name ?? 'your workspace'}. No invoice uploads or extra AI processing.</p></div>
      <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}/>Refresh</button>
    </header>
    {error && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{error}</p>}
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[['Recorded sales', money(data.revenue, currency), data.salesCount + ' transactions'], ['Recorded expenses', money(data.expenseTotal, currency), 'Non-voided expenses'], ['Active customers', data.customerCount.toLocaleString(), 'Customer records'], ['Active products', data.productCount.toLocaleString(), data.lowStockCount + ' stock alerts']].map(([label, value, hint]) => <article key={label} className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-3 font-display text-2xl font-semibold text-slate-950">{loading ? '…' : value}</p><p className="mt-1 text-xs text-slate-500">{hint}</p></article>)}
    </section>
    <section className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
      <article className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2"><Activity className="h-4 w-4 text-blue-700"/><h2 className="text-sm font-semibold text-slate-900">Recent sales activity</h2></div>
        {data.sales.length === 0 ? <p className="mt-5 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">Sales activity will appear here after transactions are recorded.</p> : <div className="mt-5 space-y-3">{data.sales.slice(0, 8).map((sale, index) => <div key={index} className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2"><span className="text-xs text-slate-500">{sale.sold_at ? new Date(sale.sold_at).toLocaleDateString() : 'Date unavailable'}</span><span className="text-sm font-semibold text-slate-900">{money(Number(sale.total_amount) || 0, currency)}</span></div>)}</div>}
      </article>
      <article className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2"><Lightbulb className="h-4 w-4 text-amber-600"/><h2 className="text-sm font-semibold text-slate-900">Recommended actions</h2></div>
        <div className="mt-4 space-y-3">{recommendations.map((item) => <div key={item.title} className="flex gap-3 rounded-lg border border-slate-100 p-3"><span className={`mt-0.5 ${item.level === 'warning' ? 'text-amber-600' : 'text-blue-600'}`}>{item.level === 'warning' ? <AlertTriangle className="h-4 w-4"/> : <ArrowUpRight className="h-4 w-4"/>}</span><div><p className="text-sm font-semibold text-slate-900">{item.title}</p><p className="mt-1 text-xs leading-5 text-slate-600">{item.detail}</p></div></div>)}</div>
      </article>
    </section>
    <p className="text-xs text-slate-500">Insights are based only on records the signed-in user is allowed to access. Sales minus expenses is not presented as accounting profit; inventory cost, refunds and accrual timing may affect actual results.</p>
  </div>;
}
