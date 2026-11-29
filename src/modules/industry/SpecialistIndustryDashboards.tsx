import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { AlertCircle, ArrowUpRight, CheckCircle2, ClipboardCheck, Factory, Home, Loader2, Plus, RefreshCw, Truck, Utensils } from 'lucide-react';
import { getSupabaseClient } from '../../core/supabase/client';
import { useAuth } from '../../core/auth/AuthContext';

type RowRecord = Record<string, any>;
type Field = { name: string; label: string; type?: string; required?: boolean; options?: (string | { value: string; label: string })[]; wide?: boolean; min?: string; step?: string };

type BoardContext = { rows: RowRecord[]; loading: boolean; saving: boolean; error: string | null; notice: string | null; create: (e: FormEvent<HTMLFormElement>) => Promise<void>; changeStatus: (row: RowRecord, status: string) => Promise<void>; updateField: (row: RowRecord, field: string, value: unknown) => Promise<void>; refresh: () => Promise<void>; form: boolean; setForm: (v: boolean) => void; fields: Field[]; currency: string; canManage: boolean };
const cls = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500';
const label = 'block space-y-1 text-xs font-medium text-slate-700';
const titleCase = (s: string) => s.replaceAll('_', ' ').replace(/\b\w/g, c => c.toUpperCase());
const money = (v: unknown, currency: string) => { const n = Number(v) || 0; try { return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 }).format(n); } catch { return n.toLocaleString() + ' ' + currency; } };
const dateText = (v: unknown) => v ? new Date(String(v)).toLocaleDateString() : '—';

function useBoard(table: string, sort: string, fields: Field[], defaults: RowRecord): BoardContext {
  const { activeOrganisation, activeRole } = useAuth();
  const db = getSupabaseClient() as any;
  const [rows, setRows] = useState<RowRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string|null>(null);
  const [notice, setNotice] = useState<string|null>(null);
  const [form, setForm] = useState(false);
  const currency = activeOrganisation?.base_currency ?? 'NGN';
  const canManage = ['owner','admin','manager'].includes(activeRole ?? '');
  const refresh = useCallback(async () => {
    if (!db || !activeOrganisation) { setRows([]); setLoading(false); return; }
    setLoading(true); setError(null);
    const { data, error: queryError } = await db.from(table).select('*').eq('organization_id', activeOrganisation.id).order(sort, { ascending: false }).limit(500);
    if (queryError) { setRows([]); setError('Could not load this workspace: ' + queryError.message); }
    else setRows(data ?? []);
    setLoading(false);
  }, [db, activeOrganisation?.id, table, sort]);
  useEffect(() => { void refresh(); }, [refresh]);
  const create = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (!db || !activeOrganisation) return;
    if (!canManage) { setError('You do not have permission to create records in this workspace.'); return; }
    setSaving(true); setError(null); setNotice(null);
    const fd = new FormData(e.currentTarget);
    const payload: RowRecord = { organization_id: activeOrganisation.id };
    for (const f of fields) {
      const raw = String(fd.get(f.name) ?? '').trim();
      if (f.type === 'number') payload[f.name] = raw === '' ? (defaults[f.name] ?? 0) : Number(raw);
      else if (f.type === 'datetime-local') payload[f.name] = raw ? new Date(raw).toISOString() : null;
      else payload[f.name] = raw || defaults[f.name] || null;
    }
    if (fd.has('table_id')) payload.table_id = String(fd.get('table_id') ?? '') || null;
    if (fd.has('covers')) payload.covers = Number(fd.get('covers') ?? 1);
    const { error: insertError } = await db.from(table).insert(payload);
    if (insertError) setError(insertError.code === '23505' ? 'That reference already exists in this organisation.' : insertError.message);
    else { setNotice('Record created successfully.'); setForm(false); await refresh(); }
    setSaving(false);
  };
  const updateField = async (row: RowRecord, field: string, value: unknown) => {
    if (!db || !activeOrganisation || !canManage) return;
    setSaving(true); setError(null); setNotice(null);
    const { data, error: updateError } = await db.from(table).update({ [field]: value }).eq('id', row.id).eq('organization_id', activeOrganisation.id).select('id').maybeSingle();
    if (updateError) setError('Record update failed: ' + updateError.message);
    else if (!data) setError('No record was updated. Check your organisation access and permissions.');
    else { setNotice('Record details updated.'); await refresh(); }
    setSaving(false);
  };
  const changeStatus = async (row: RowRecord, status: string) => {
    if (!db || !activeOrganisation || !canManage) return;
    setSaving(true); setError(null); setNotice(null);
    const { data, error: updateError } = await db.from(table).update({ status }).eq('id', row.id).eq('organization_id', activeOrganisation.id).select('id').maybeSingle();
    if (updateError) setError('Workflow update failed: ' + updateError.message);
    else if (!data) setError('No record was updated. Check your organisation access and permissions.');
    else { setNotice('Workflow status updated.'); await refresh(); }
    setSaving(false);
  };
  return { rows, loading, saving, error, notice, create, changeStatus, updateField, refresh, form, setForm, fields, currency, canManage };
}

function RecordForm({ ctx, onClose, submitLabel, extraFields = [] }: { ctx: BoardContext; onClose: () => void; submitLabel: string; extraFields?: Field[] }) {
  return <form onSubmit={ctx.create} className="grid gap-3 border-b border-blue-100 bg-blue-50/40 p-4 sm:grid-cols-2 xl:grid-cols-3">
    {[...ctx.fields, ...extraFields].map(f => <label key={f.name} className={label + (f.wide ? ' sm:col-span-2 xl:col-span-3' : '')}>
      {f.label}{f.required ? ' *' : ''}
      {f.options ? <select name={f.name} required={f.required} defaultValue="" className={cls}><option value="">Select…</option>{f.options.map(o => <option key={typeof o === 'string' ? o : o.value} value={typeof o === 'string' ? o : o.value}>{typeof o === 'string' ? titleCase(o) : o.label}</option>)}</select>
      : f.type === 'textarea' ? <textarea name={f.name} required={f.required} rows={3} className={cls}/>
      : <input name={f.name} type={f.type ?? 'text'} required={f.required} min={f.min} step={f.step} className={cls}/>}
    </label>)}
    <div className="flex justify-end gap-2 sm:col-span-2 xl:col-span-3"><button type="button" onClick={onClose} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold">Cancel</button><button disabled={ctx.saving} className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{ctx.saving ? 'Saving…' : submitLabel}</button></div>
  </form>;
}
function Shell({ eyebrow, heading, description, icon, ctx, children }: { eyebrow:string; heading:string; description:string; icon:ReactNode; ctx:BoardContext; children:ReactNode }) {
  return <div className="space-y-5">
    <header className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between"><div><div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-700">{icon}{eyebrow}</div><h1 className="text-2xl font-semibold tracking-tight text-slate-950">{heading}</h1><p className="mt-1 max-w-2xl text-sm text-slate-600">{description}</p></div><button onClick={() => void ctx.refresh()} disabled={ctx.loading || ctx.saving} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold"><RefreshCw className="h-4 w-4"/> Refresh</button></header>
    {ctx.error && <div role="alert" className="flex gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"><AlertCircle className="h-4 w-4 shrink-0"/>{ctx.error}</div>}
    {ctx.notice && <div role="status" className="flex gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800"><CheckCircle2 className="h-4 w-4 shrink-0"/>{ctx.notice}</div>}
    {children}
  </div>;
}
function Metric({ label: name, value, hint }: { label:string; value:string; hint:string }) { return <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">{name}</p><p className="mt-2 text-2xl font-semibold text-slate-950 tabular-nums">{value}</p><p className="mt-1 text-[11px] text-slate-500">{hint}</p></div>; }
function StatusSelect({ row, ctx, options }: { row:RowRecord; ctx:BoardContext; options:string[] }) { return <select disabled={!ctx.canManage||ctx.saving} aria-label="Update workflow status" value={row.status} onChange={e => void ctx.changeStatus(row,e.target.value)} className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-semibold">{[row.status,...options].filter((v,i,a)=>a.indexOf(v)===i).map(s=><option key={s} value={s}>{titleCase(s)}</option>)}</select>; }

const propertyFields: Field[] = [
 {name:'property_name',label:'Property / estate name',required:true},{name:'unit_reference',label:'Unit reference',required:true},{name:'tenant_name',label:'Tenant full name',required:true},{name:'tenant_email',label:'Tenant email',type:'email'},{name:'tenant_phone',label:'Tenant phone',type:'tel'},
 {name:'lease_start',label:'Lease start',type:'date',required:true},{name:'lease_end',label:'Lease end',type:'date',required:true},{name:'monthly_rent',label:'Monthly rent',type:'number',min:'0',step:'0.01',required:true},{name:'security_deposit',label:'Security deposit',type:'number',min:'0',step:'0.01'},{name:'rent_due_day',label:'Rent due day (1–28)',type:'number',min:'1',step:'1'},{name:'status',label:'Lease status',options:['draft','active','ended','terminated']},{name:'notes',label:'Property / tenant notes',type:'textarea',wide:true}
];
const restaurantFields: Field[] = [
 {name:'order_number',label:'Order number',required:true},{name:'order_type',label:'Service type',options:['dine_in','takeaway','delivery']},{name:'table_label',label:'Table / pickup reference'},{name:'customer_name',label:'Customer name'},
 {name:'items_summary',label:'Order notes / initial summary',type:'textarea',wide:true},{name:'notes',label:'Allergies / service notes',type:'textarea',wide:true}
];
const logisticsFields: Field[] = [
 {name:'tracking_number',label:'Tracking number',required:true},{name:'recipient_name',label:'Recipient name',required:true},{name:'recipient_phone',label:'Recipient phone',type:'tel'},{name:'origin',label:'Pickup location',required:true},{name:'destination',label:'Delivery destination',required:true},{name:'scheduled_at',label:'Dispatch time',type:'datetime-local'},{name:'status',label:'Delivery status',options:['pending','assigned','in_transit','delivered','failed','returned']},{name:'proof_of_delivery_url',label:'Proof of delivery URL'},{name:'notes',label:'Dispatch notes',type:'textarea',wide:true}
];
const productionFields: Field[] = [
 {name:'order_number',label:'Production order number',required:true},{name:'product_name',label:'Finished product',required:true},{name:'planned_quantity',label:'Planned quantity',type:'number',min:'0.001',step:'0.001',required:true},{name:'completed_quantity',label:'Completed quantity',type:'number',min:'0',step:'0.001'},{name:'planned_start',label:'Planned start',type:'date'},{name:'due_date',label:'Due date',type:'date'},{name:'status',label:'Production stage',options:['planned','released','in_progress','quality_check','completed','cancelled']},{name:'notes',label:'Production / quality notes',type:'textarea',wide:true}
];

export function RealEstateWorkspaceView({ activeModule = 'dashboard' }: { activeModule?: string }) {
 const ctx=useBoard('real_estate_leases','created_at',propertyFields,{security_deposit:0,rent_due_day:1,status:'draft'});
 const active=ctx.rows.filter(r=>r.status==='active');
 const rent=active.reduce((n,r)=>n+Number(r.monthly_rent||0),0);
 const ending=active.filter(r=>{const d=(new Date(r.lease_end).getTime()-Date.now())/86400000;return d>=0&&d<=30;});
 const followUp=active.filter(r=>Number(r.rent_due_day||1)<new Date().getDate());
 const leasePage=activeModule==='real_estate_leases';
 return <Shell eyebrow="Property operations" heading={leasePage?"Properties & leases":"Property portfolio reports"} description={leasePage?"Maintain tenant agreements, rental terms and lease status.":"Monitor active tenancies, contractual rent and upcoming renewals."} icon={<Home className="h-4 w-4"/>} ctx={ctx}>
  {leasePage ? <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
   <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4"><div><h2 className="font-semibold text-slate-900">Lease register</h2><p className="mt-1 text-xs text-slate-500">Tenant agreements, rental terms and expiry tracking.</p></div>{ctx.canManage&&<button onClick={()=>ctx.setForm(!ctx.form)} className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white"><Plus className="h-4 w-4"/> New lease</button>}</div>
   {ctx.form&&ctx.canManage&&<RecordForm ctx={ctx} onClose={()=>ctx.setForm(false)} submitLabel="Save lease"/>}
   {ctx.loading?<div className="p-12 text-center text-sm text-slate-500"><Loader2 className="mr-2 inline h-4 w-4 animate-spin"/>Loading property register…</div>:<div className="overflow-x-auto"><table className="min-w-full text-left text-xs"><thead className="bg-slate-50 text-slate-500"><tr>{['Property / unit','Tenant','Lease period','Monthly rent','Security deposit','Status'].map(x=><th key={x} className="whitespace-nowrap px-4 py-3">{x}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{ctx.rows.map(r=><tr key={r.id}><td className="px-4 py-3 font-semibold">{r.property_name}<div className="text-[10px] font-normal text-slate-500">{r.unit_reference}</div></td><td className="px-4 py-3">{r.tenant_name}<div className="text-[10px] text-slate-500">{r.tenant_phone||r.tenant_email||''}</div></td><td className="whitespace-nowrap px-4 py-3">{dateText(r.lease_start)} – {dateText(r.lease_end)}</td><td className="px-4 py-3">{money(r.monthly_rent,ctx.currency)}</td><td className="px-4 py-3">{money(r.security_deposit,ctx.currency)}</td><td className="px-4 py-3"><StatusSelect row={r} ctx={ctx} options={r.status==='draft'?['active','terminated']:r.status==='active'?['ended','terminated']:[]}/></td></tr>)}</tbody></table>{!ctx.rows.length&&<p className="p-10 text-center text-xs text-slate-500">No lease records yet. Add the first tenant agreement.</p>}</div>}
  </section> : <>
   <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Active leases" value={String(active.length)} hint="Current tenancies"/><Metric label="Scheduled monthly rent" value={money(rent,ctx.currency)} hint="Contracted rent, not cash received"/><Metric label="Renewals due soon" value={String(ending.length)} hint="Lease ends within 30 days"/><Metric label="Rent follow-up" value={String(followUp.length)} hint="Due day has passed; verify payment status"/></div>
   <section className="grid gap-3 lg:grid-cols-2"><div className="rounded-xl border border-slate-200 bg-white p-4"><h3 className="font-semibold">Lease renewals</h3><p className="mt-1 text-xs text-slate-500">Agreements ending in the next 30 days.</p>{ending.length?ending.map(r=><div key={r.id} className="mt-3 flex justify-between border-t border-slate-100 pt-3 text-xs"><span>{r.property_name} · {r.unit_reference}<small className="block text-slate-500">{r.tenant_name}</small></span><b>{dateText(r.lease_end)}</b></div>):<p className="mt-4 text-xs text-slate-500">No upcoming lease expiries in this window.</p>}</div><div className="rounded-xl border border-slate-200 bg-white p-4"><h3 className="font-semibold">Rent schedule</h3><p className="mt-1 text-xs text-slate-500">Contractual due dates only; payments are not inferred or marked as received here.</p>{active.slice(0,8).map(r=><div key={r.id} className="mt-3 flex justify-between border-t border-slate-100 pt-3 text-xs"><span>{r.tenant_name}<small className="block text-slate-500">{r.property_name} · due day {r.rent_due_day}</small></span><b>{money(r.monthly_rent,ctx.currency)}</b></div>)}</div></section>
  </>}
 </Shell>;
}

export function LogisticsWorkspaceView({ activeModule = 'dashboard' }: { activeModule?: string }) {
 const ctx=useBoard('delivery_jobs','created_at',logisticsFields,{status:'pending'});
 const n=(...s:string[])=>ctx.rows.filter(r=>s.includes(r.status)).length;
 const active=ctx.rows.filter(r=>['assigned','in_transit'].includes(r.status));
 const dispatchPage=activeModule==='logistics_dispatch';
 const trackingPage=activeModule==='logistics_tracking';
 const reportsPage=activeModule==='logistics_reports';
 const heading=dispatchPage?'Dispatch & deliveries':trackingPage?'Delivery tracking':reportsPage?'Logistics reports':'Logistics control tower';
 return <Shell eyebrow="Fleet operations" heading={heading} description={dispatchPage?"Create consignments, allocate dispatch and manage delivery hand-offs.":trackingPage?"Monitor every consignment, update delivery milestones and review proof of delivery.":reportsPage?"Review dispatch volume, delivery completion and operational exceptions.":"Coordinate consignments from pickup through dispatch, delivery progress and proof of delivery."} icon={<Truck className="h-4 w-4"/>} ctx={ctx}>
  {dispatchPage ? <section className="rounded-xl border border-slate-200 bg-white">
   <div className="flex items-center justify-between border-b border-slate-100 p-4"><div><h2 className="font-semibold">Dispatch manifest</h2><p className="mt-1 text-xs text-slate-500">Register a consignment and prepare it for dispatch.</p></div>{ctx.canManage&&<button onClick={()=>ctx.setForm(!ctx.form)} className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white"><Plus className="h-4 w-4"/> Create consignment</button>}</div>
   {ctx.form&&ctx.canManage&&<RecordForm ctx={ctx} onClose={()=>ctx.setForm(false)} submitLabel="Create dispatch"/>}
   {ctx.loading?<p className="p-10 text-center text-xs text-slate-500">Loading dispatch manifest…</p>:<div className="divide-y divide-slate-100">{ctx.rows.map(r=><article key={r.id} className="grid gap-3 p-4 md:grid-cols-[1fr_1.2fr_auto] md:items-center"><div><p className="text-sm font-semibold">{r.tracking_number}</p><p className="mt-1 text-xs text-slate-500">{r.recipient_name} · {r.recipient_phone||'No phone'}</p></div><div className="flex items-center gap-2 text-xs"><span className="max-w-[42%] truncate rounded-md bg-slate-100 px-2 py-1">{r.origin}</span><ArrowUpRight className="h-3 w-3 shrink-0"/><span className="max-w-[42%] truncate rounded-md bg-slate-100 px-2 py-1">{r.destination}</span></div><span className="text-xs font-semibold">{titleCase(r.status)}</span></article>)}</div>}
  </section> : trackingPage ? <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
   <div className="border-b border-slate-100 p-4"><h2 className="font-semibold">Live delivery board</h2><p className="mt-1 text-xs text-slate-500">Update milestones and open proof-of-delivery evidence.</p></div>
   {ctx.loading?<p className="p-10 text-center text-xs text-slate-500">Loading tracking records…</p>:<div className="overflow-x-auto"><table className="min-w-full text-left text-xs"><thead className="bg-slate-50 text-slate-500"><tr>{['Tracking number','Recipient','Route','Scheduled','Status','Proof'].map(x=><th key={x} className="whitespace-nowrap px-4 py-3">{x}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{ctx.rows.map(r=><tr key={r.id}><td className="px-4 py-3 font-semibold">{r.tracking_number}</td><td className="px-4 py-3">{r.recipient_name}<small className="block text-slate-500">{r.recipient_phone||''}</small></td><td className="px-4 py-3">{r.origin} → {r.destination}</td><td className="whitespace-nowrap px-4 py-3">{dateText(r.scheduled_at)}</td><td className="px-4 py-3"><StatusSelect row={r} ctx={ctx} options={r.status==='pending'?['assigned','failed']:r.status==='assigned'?['in_transit','failed']:r.status==='in_transit'?['delivered','failed','returned']:r.status==='failed'?['pending']:[]}/></td><td className="px-4 py-3">{r.proof_of_delivery_url?<a className="font-semibold text-blue-700" href={r.proof_of_delivery_url} target="_blank" rel="noreferrer">Open proof</a>:'—'}</td></tr>)}</tbody></table>{!ctx.rows.length&&<p className="p-10 text-center text-xs text-slate-500">No delivery records to track yet.</p>}</div>}
  </section> : reportsPage ? <>
   <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Awaiting assignment" value={String(n('pending'))} hint="Ready for dispatch allocation"/><Metric label="On the road" value={String(n('assigned','in_transit'))} hint="Assigned or currently travelling"/><Metric label="Delivered" value={String(n('delivered'))} hint="Completed consignments"/><Metric label="Exceptions" value={String(n('failed','returned'))} hint="Failed or returned deliveries"/></div>
   <section className="rounded-xl border border-slate-200 bg-white p-4"><h2 className="font-semibold">Delivery status breakdown</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{['pending','assigned','in_transit','delivered','failed','returned'].map(s=><div key={s} className="flex items-center justify-between rounded-lg bg-slate-50 p-3 text-xs"><span>{titleCase(s)}</span><b>{n(s)}</b></div>)}</div></section>
  </> : <>
   <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Awaiting assignment" value={String(n('pending'))} hint="Ready for dispatch allocation"/><Metric label="On the road" value={String(n('assigned','in_transit'))} hint="Assigned or currently travelling"/><Metric label="Delivered" value={String(n('delivered'))} hint="Completed consignments"/><Metric label="Exceptions" value={String(n('failed','returned'))} hint="Require operations follow-up"/></div>
   <section className="grid gap-3 lg:grid-cols-2"><div className="rounded-xl border border-slate-200 bg-white p-4"><h3 className="font-semibold">Active fleet movement</h3>{active.map(r=><div key={r.id} className="mt-3 flex justify-between border-t border-slate-100 pt-3 text-xs"><span>{r.tracking_number}<small className="block text-slate-500">{r.origin} → {r.destination}</small></span><b>{titleCase(r.status)}</b></div>)}{!active.length&&<p className="mt-4 text-xs text-slate-500">No active deliveries.</p>}</div><div className="rounded-xl border border-slate-200 bg-white p-4"><h3 className="font-semibold">Delivery exceptions</h3>{ctx.rows.filter(r=>['failed','returned'].includes(r.status)).map(r=><div key={r.id} className="mt-3 flex justify-between border-t border-slate-100 pt-3 text-xs"><span>{r.tracking_number}<small className="block text-slate-500">{r.recipient_name}</small></span><b>{titleCase(r.status)}</b></div>)}{!ctx.rows.some(r=>['failed','returned'].includes(r.status))&&<p className="mt-4 text-xs text-slate-500">No delivery exceptions.</p>}</div></section>
  </>}
 </Shell>;
}

export function ManufacturingWorkspaceView({ activeModule = 'dashboard' }: { activeModule?: string }) {
 const ctx=useBoard('manufacturing_orders','created_at',productionFields,{completed_quantity:0,status:'planned'});
 const n=(...s:string[])=>ctx.rows.filter(r=>s.includes(r.status)).length;
 const totalPlanned=ctx.rows.reduce((v,r)=>v+Number(r.planned_quantity||0),0);
 const totalDone=ctx.rows.reduce((v,r)=>v+Number(r.completed_quantity||0),0);
 const active=ctx.rows.filter(r=>['released','in_progress','quality_check'].includes(r.status));
 const ordersPage=activeModule==='manufacturing_orders';
 const qualityPage=activeModule==='manufacturing_quality';
 const reportsPage=activeModule==='manufacturing_reports';
 return <Shell eyebrow="Production floor" heading={ordersPage?"Production orders":qualityPage?"Quality control":reportsPage?"Production reports":"Manufacturing overview"} description={ordersPage?"Create work orders, update output and manage production stages.":qualityPage?"Inspect completed output awaiting quality approval.":reportsPage?"Review planned output, completed quantities and production-stage distribution.":"Monitor work in progress, output and quality workload."} icon={<Factory className="h-4 w-4"/>} ctx={ctx}>
  {ordersPage ? <section className="rounded-xl border border-slate-200 bg-white">
   <div className="flex items-center justify-between border-b border-slate-100 p-4"><div><h2 className="font-semibold">Production work orders</h2><p className="mt-1 text-xs text-slate-500">Batch planning, work-in-progress and output reporting.</p></div>{ctx.canManage&&<button onClick={()=>ctx.setForm(!ctx.form)} className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white"><Plus className="h-4 w-4"/> New work order</button>}</div>
   {ctx.form&&ctx.canManage&&<RecordForm ctx={ctx} onClose={()=>ctx.setForm(false)} submitLabel="Save work order"/>}
   {ctx.loading?<p className="p-10 text-center text-xs text-slate-500">Loading production plan…</p>:<div className="overflow-x-auto"><table className="min-w-full text-left text-xs"><thead className="bg-slate-50 text-slate-500"><tr>{['Work order','Product','Planned','Completed','Progress','Due date','Production stage'].map(x=><th key={x} className="whitespace-nowrap px-4 py-3">{x}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{ctx.rows.map(r=>{const pct=Number(r.planned_quantity)>0?Math.min(100,Math.round(Number(r.completed_quantity||0)/Number(r.planned_quantity)*100)):0;return <tr key={r.id}><td className="px-4 py-3 font-semibold">{r.order_number}</td><td className="px-4 py-3">{r.product_name}</td><td className="px-4 py-3">{Number(r.planned_quantity).toLocaleString()}</td><td className="px-4 py-3"><input aria-label={'Completed quantity for '+r.order_number} type="number" min="0" max={r.planned_quantity} step="0.001" defaultValue={r.completed_quantity||0} disabled={!ctx.canManage||ctx.saving||['completed','cancelled'].includes(r.status)} onBlur={e=>{const value=Number(e.currentTarget.value);if(value>=0&&value<=Number(r.planned_quantity)&&value!==Number(r.completed_quantity||0))void ctx.updateField(r,'completed_quantity',value);}} className="w-24 rounded-md border border-slate-200 px-2 py-1"/></td><td className="min-w-32 px-4 py-3"><div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-blue-600" style={{width:pct+'%'}}/></div><span className="text-[10px] text-slate-500">{pct}%</span></td><td className="whitespace-nowrap px-4 py-3">{dateText(r.due_date)}</td><td className="px-4 py-3"><StatusSelect row={r} ctx={ctx} options={r.status==='planned'?['released','cancelled']:r.status==='released'?['in_progress','cancelled']:r.status==='in_progress'?['quality_check','cancelled']:r.status==='quality_check'?['completed','in_progress']:[]}/></td></tr>})}</tbody></table>{!ctx.rows.length&&<p className="p-10 text-center text-xs text-slate-500">No production work orders yet.</p>}</div>}
  </section> : qualityPage ? <section className="rounded-xl border border-slate-200 bg-white p-4"><div className="flex items-center gap-2"><ClipboardCheck className="h-4 w-4 text-blue-700"/><h2 className="font-semibold">Quality control queue</h2></div><p className="mt-1 text-xs text-slate-500">Work orders awaiting quality review before completion.</p>{ctx.rows.filter(r=>r.status==='quality_check').map(r=><div key={r.id} className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs"><span><b>{r.order_number} · {r.product_name}</b><small className="block text-slate-500">{r.completed_quantity} of {r.planned_quantity} units reported</small></span><button disabled={!ctx.canManage||ctx.saving} onClick={()=>void ctx.changeStatus(r,'completed')} className="rounded-md bg-emerald-700 px-3 py-2 text-[10px] font-semibold text-white">Approve & complete</button></div>)}{!ctx.rows.some(r=>r.status==='quality_check')&&<p className="mt-4 text-xs text-slate-500">No batches waiting for quality inspection.</p>}</section> : reportsPage ? <>
   <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Active work orders" value={String(active.length)} hint="Released, in progress or QA"/><Metric label="Planned output" value={totalPlanned.toLocaleString()} hint="Units across recent orders"/><Metric label="Completed output" value={totalDone.toLocaleString()} hint="Reported completed units"/><Metric label="Awaiting quality" value={String(n('quality_check'))} hint="Requires inspection approval"/></div>
   <section className="rounded-xl border border-slate-200 bg-white p-4"><h2 className="font-semibold">Production stage breakdown</h2><div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{['planned','released','in_progress','quality_check','completed','cancelled'].map(s=><div key={s} className="flex items-center justify-between rounded-lg bg-slate-50 p-3 text-xs"><span>{titleCase(s)}</span><b>{n(s)}</b></div>)}</div></section>
  </> : <>
   <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Active work orders" value={String(active.length)} hint="Released, in progress or QA"/><Metric label="Planned output" value={totalPlanned.toLocaleString()} hint="Units across recent orders"/><Metric label="Completed output" value={totalDone.toLocaleString()} hint="Reported completed units"/><Metric label="Awaiting quality" value={String(n('quality_check'))} hint="Requires inspection approval"/></div>
   <section className="rounded-xl border border-slate-200 bg-white p-4"><h2 className="font-semibold">Current production activity</h2>{active.slice(0,8).map(r=><div key={r.id} className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs"><span><b>{r.order_number} · {r.product_name}</b><small className="block text-slate-500">{r.completed_quantity||0} / {r.planned_quantity} units</small></span><b>{titleCase(r.status)}</b></div>)}{!active.length&&<p className="mt-3 text-xs text-slate-500">No active production work orders.</p>}</section>
  </>}
 </Shell>;
}
