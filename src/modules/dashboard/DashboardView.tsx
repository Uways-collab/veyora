import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  CircleDollarSign,
  ReceiptText,
  CheckCircle2,
  RefreshCw,
  Settings,
  Users,
  X,
  LockKeyhole,
  Package,
  Plus,
  ShoppingCart,
  Wallet,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../../core/auth/AuthContext';
import { formatCurrencyDisplay } from '../../core/constants/businessOptions';
import {
  fetchOrganisationAuditLogs,
  type AuditFetchErrorKind,
} from '../../core/supabase/audit';
import type { AuditLogEntry, ModuleId } from '../../core/types/domain';
import type { SettingsTab } from '../settings/SettingsView';
import { getSupabaseClient } from '../../core/supabase/client';

interface DashboardViewProps {
  onSelectModule: (moduleId: ModuleId, settingsTab?: SettingsTab) => void;
  subscriptionLocked?: boolean;
}

type ChartWindow = '7D' | '30D' | '90D' | '12M';
type ChartStyle = 'area' | 'line' | 'bar';
interface RecentSale {
  id: string;
  sale_number: string | null;
  customer_name: string | null;
  sold_at: string | null;
  total_amount: number | string;
  payment_status: string | null;
}

interface ChartSale { sold_at: string | null; total_amount: number | string; }

interface DashboardMetrics {
  totalSales: number;
  orders: number;
  productsSold: number;
  todayProfit: number;
  inventoryItems: number;
  customers: number;
  currency: string;
}

const EMPTY_METRICS: DashboardMetrics = {
  totalSales: 0,
  orders: 0,
  productsSold: 0,
  todayProfit: 0,
  inventoryItems: 0,
  customers: 0,
  currency: 'USD',
};


const CHART_WINDOW_LABELS: Record<ChartWindow, string> = {
  '7D': 'Last 7 days',
  '30D': 'Last 30 days',
  '90D': 'Last 90 days',
  '12M': 'Last 12 months',
};

function formatMetricCurrency(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${Math.round(amount).toLocaleString('en-NG')}`;
  }
}

function buildSalesChartData(sales: ChartSale[], window: ChartWindow): Array<{ label: string; total: number }> {
  const now = new Date();
  const count = window === '7D' ? 7 : window === '12M' ? 12 : 6;
  const start = new Date(now);
  if (window === '12M') {
    start.setDate(1); start.setMonth(now.getMonth() - 11); start.setHours(0, 0, 0, 0);
  } else {
    start.setDate(now.getDate() - (window === '7D' ? 6 : window === '30D' ? 29 : 89)); start.setHours(0, 0, 0, 0);
  }
  const totals = Array.from({ length: count }, () => 0);
  for (const sale of sales) {
    if (!sale.sold_at) continue;
    const date = new Date(sale.sold_at);
    if (!Number.isFinite(date.getTime()) || date < start || date > now) continue;
    let index = 0;
    if (window === '12M') index = Math.max(0, Math.min(11, (date.getFullYear() - start.getFullYear()) * 12 + date.getMonth() - start.getMonth()));
    else {
      const elapsed = date.getTime() - start.getTime();
      const totalDays = window === '7D' ? 7 : window === '30D' ? 30 : 90;
      index = Math.max(0, Math.min(count - 1, Math.floor(elapsed / (totalDays * 86400000) * count)));
    }
    const amount = Number(sale.total_amount);
    if (Number.isFinite(amount)) totals[index] += amount;
  }
  return totals.map((total, index) => {
    const labelDate = new Date(start);
    if (window === '12M') labelDate.setMonth(start.getMonth() + index);
    else labelDate.setDate(start.getDate() + Math.floor(index * (window === '7D' ? 1 : window === '30D' ? 5 : 15)));
    return { label: labelDate.toLocaleDateString('en', { month: 'short', day: window === '12M' ? undefined : 'numeric' }), total };
  });
}

function formatTimestamp(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function DashboardView({ onSelectModule, subscriptionLocked = false }: DashboardViewProps) {
  const {
    status,
    activeOrganisation,
    activeRole,
    user,
    profile,
    recentlyCreatedOrgName,
    clearRecentlyCreatedNotice,
  } = useAuth();

  const [chartWindow, setChartWindow] = useState<ChartWindow>('30D');
  const [chartStyle, setChartStyle] = useState<ChartStyle>('area');
  const [metrics, setMetrics] = useState<DashboardMetrics>(EMPTY_METRICS);
  const [metricsLoading, setMetricsLoading] = useState(false);
  const [metricsError, setMetricsError] = useState<string | null>(null);
  const [recentSales, setRecentSales] = useState<RecentSale[]>([]);
  const [chartSales, setChartSales] = useState<ChartSale[]>([]);
  const [topProducts, setTopProducts] = useState<Array<{ name: string; quantity: number }>>([]);
  const [ongoingSale, setOngoingSale] = useState<RecentSale | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [auditErrorKind, setAuditErrorKind] = useState<AuditFetchErrorKind | null>(null);

  const loadLogs = async (orgId: string) => {
    setAuditLoading(true);
    setAuditError(null);
    setAuditErrorKind(null);
    try {
      const result = await fetchOrganisationAuditLogs(orgId, 8);
      setAuditLogs(result.logs);
      setAuditError(result.error);
      setAuditErrorKind(result.errorKind);
    } catch (error) {
      setAuditLogs([]);
      setAuditError(error instanceof Error ? error.message : 'Unable to load workspace activity.');
      setAuditErrorKind('other');
    } finally {
      setAuditLoading(false);
    }
  };

  const canViewWorkspaceActivity = activeRole === 'owner' || activeRole === 'admin';

  useEffect(() => {
    if (!subscriptionLocked && status === 'authenticated' && activeOrganisation && canViewWorkspaceActivity) {
      void loadLogs(activeOrganisation.id);
    } else {
      setAuditLogs([]);
      setAuditError(null);
      setAuditErrorKind(null);
      setAuditLoading(false);
    }
  }, [status, activeOrganisation, canViewWorkspaceActivity, subscriptionLocked]);

  useEffect(() => {
    let cancelled = false;
    const loadMetrics = async (organisationId: string) => {
      const supabase = getSupabaseClient();
      if (!supabase) {
        if (!cancelled) setMetricsError('Supabase client is not configured.');
        return;
      }
      setMetricsLoading(true);
      setMetricsError(null);
      try {
        const [salesResult, recentSalesResult, saleItemsResult, openSalesResult, productsResult, customersResult] = await Promise.all([
          supabase.from('sales').select('id, total_amount, status, sold_at').eq('organization_id', organisationId).neq('status', 'cancelled'),
          supabase.from('sales').select('id, sale_number, customer_name, sold_at, total_amount, payment_status, status').eq('organization_id', organisationId).neq('status', 'cancelled').order('sold_at', { ascending: false }).limit(5),
          supabase.from('sale_items').select('sale_id, product_name_snapshot, product_name, quantity, unit_price, unit_cost_snapshot, unit_cost, cost_price').eq('organization_id', organisationId),
          supabase.from('sales').select('id, sale_number, customer_name, sold_at, total_amount, payment_status, status').eq('organization_id', organisationId).in('status', ['draft', 'pending', 'open', 'in_progress']).order('sold_at', { ascending: false }).limit(1),
          supabase.from('products').select('id', { count: 'exact', head: true }).eq('organization_id', organisationId).eq('is_active', true),
          supabase.from('customers').select('id', { count: 'exact', head: true }).eq('organization_id', organisationId).eq('is_active', true),
        ]);
        const failure = salesResult.error ?? recentSalesResult.error ?? saleItemsResult.error ?? openSalesResult.error ?? productsResult.error ?? customersResult.error;
        if (failure) throw failure;
        const salesRows = (salesResult.data ?? []) as Array<{ id: string; total_amount: number | string; status: string; sold_at: string | null }>;
        const itemRows = (saleItemsResult.data ?? []) as Array<{ sale_id: string; product_name_snapshot?: string | null; product_name?: string | null; quantity: number | string; unit_price?: number | string | null; unit_cost_snapshot?: number | string | null; unit_cost?: number | string | null; cost_price?: number | string | null }>;
        const today = new Date(); today.setHours(0, 0, 0, 0);
        const todaySales = salesRows.filter((row) => row.sold_at && new Date(row.sold_at) >= today);
        const todaySaleIds = new Set<string>(todaySales.map((row) => row.id));
        const todaysItems = itemRows.filter((row) => todaySaleIds.has(String(row.sale_id)));
        const productsByName = new Map<string, number>();
        let productsSold = 0;
        let todayProfit = 0;
        for (const item of todaysItems) {
          const quantity = Number(item.quantity) || 0;
          const unitPrice = Number(item.unit_price) || 0;
          const unitCost = Number(item.unit_cost_snapshot ?? item.unit_cost ?? item.cost_price) || 0;
          productsSold += quantity;
          todayProfit += (unitPrice - unitCost) * quantity;
        }
        const validSaleIds = new Set<string>(salesRows.map((row) => row.id));
        for (const item of itemRows.filter((row) => validSaleIds.has(row.sale_id))) {
          const name = String(item.product_name_snapshot ?? item.product_name ?? 'Product');
          productsByName.set(name, (productsByName.get(name) ?? 0) + (Number(item.quantity) || 0));
        }
        const bestSellers = [...productsByName.entries()].map(([name, quantity]) => ({ name, quantity })).sort((a, b) => b.quantity - a.quantity).slice(0, 5);
        const totalSales = todaySales.reduce((sum, row) => sum + (Number(row.total_amount) || 0), 0);
        if (!cancelled) {
          setRecentSales((recentSalesResult.data ?? []) as RecentSale[]);
          setChartSales(salesRows as ChartSale[]);
          setTopProducts(bestSellers);
          setOngoingSale((openSalesResult.data?.[0] as RecentSale | undefined) ?? null);
          setMetrics({ totalSales, orders: todaySales.length, productsSold, todayProfit, inventoryItems: productsResult.count ?? 0, customers: customersResult.count ?? 0, currency: activeOrganisation?.base_currency ?? 'USD' });
        }
      } catch (error) {
        if (!cancelled) {
          setMetrics(EMPTY_METRICS);
          setRecentSales([]);
          setChartSales([]);
          setTopProducts([]);
          setOngoingSale(null);
          setMetricsError(error instanceof Error ? error.message : 'Unable to load workspace metrics.');
        }
      } finally {
        if (!cancelled) setMetricsLoading(false);
      }
    };

  if (subscriptionLocked) {
      setMetrics(EMPTY_METRICS);
      setRecentSales([]);
      setChartSales([]);
      setTopProducts([]);
      setOngoingSale(null);
      setMetricsLoading(false);
      setMetricsError(null);
      return () => { cancelled = true; };
    }

    if (status === 'authenticated' && activeOrganisation) {
      setMetrics(EMPTY_METRICS);
      setRecentSales([]);
      setChartSales([]);
      setTopProducts([]);
      setOngoingSale(null);
      void loadMetrics(activeOrganisation.id);
    } else {
      setMetrics(EMPTY_METRICS);
      setRecentSales([]);
      setChartSales([]);
      setTopProducts([]);
      setOngoingSale(null);
      setMetricsError(null);
    }
    return () => { cancelled = true; };
  }, [status, activeOrganisation, subscriptionLocked]);

  const salesChart = buildSalesChartData(chartSales, chartWindow);
  const chartMax = Math.max(1, ...salesChart.map((point) => point.total));
  const chartPoints = salesChart.map((point, index) => {
    const x = 28 + (index * 744) / Math.max(1, salesChart.length - 1);
    const y = 188 - (point.total / chartMax) * 156;
    return { ...point, x, y };
  });
  const chartPolyline = chartPoints.map((point) => String(point.x) + ',' + String(point.y)).join(' ');

  const welcomeName = profile?.full_name?.trim() || user?.email || 'there';
  const businessType = activeOrganisation?.business_type ?? 'business';
  const industryLabel: Record<string, string> = {
    car_dealership: 'Car Dealership',
    hotel: 'Hotel & Hospitality',
    restaurant: 'Restaurant & Café',
    real_estate: 'Real Estate',
    logistics: 'Logistics & Fleet',
    manufacturing: 'Manufacturing',
  };
  const previewModules: Record<string, string[]> = {
    car_dealership: ['Vehicle inventory', 'Customer leads & test drives', 'Deals, payments & delivery', 'Workshop & service jobs', 'Dealership reports'],
    hotel: ['Front desk & reservations', 'Room availability', 'Housekeeping & turnover', 'Guest operations', 'Hotel reports'],
    restaurant: ['Point of sale & orders', 'Kitchen workflow', 'Menu & recipes', 'Tables & payments', 'Restaurant reports'],
    real_estate: ['Properties & units', 'Tenant and lease register', 'Rent follow-ups', 'Maintenance workflow', 'Property reports'],
    logistics: ['Dispatch & delivery jobs', 'Fleet operations', 'Driver assignments', 'Proof of delivery', 'Logistics reports'],
    manufacturing: ['Production work orders', 'Materials & output', 'Quality checks', 'Production status', 'Manufacturing reports'],
  };

  if (subscriptionLocked) {
    const ownerCanPay = activeRole === 'owner';
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 bg-slate-50 px-5 py-5 sm:px-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Veltro workspace preview</p>
                <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-slate-950">{activeOrganisation?.name ?? 'Your business'}</h1>
                <p className="mt-1 text-sm text-slate-600">{industryLabel[businessType] ?? 'Business'} dashboard</p>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
                <LockKeyhole className="h-3.5 w-3.5" /> Subscription required
              </span>
            </div>
          </div>
          <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Your {industryLabel[businessType]?.toLowerCase() ?? 'business'} workspace is ready</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">You can preview the workspace structure, but business operations remain locked until a subscription payment succeeds or your card-backed 14-day trial is activated.</p>
              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900"><LockKeyhole className="h-4 w-4 text-amber-600" /> What is included in this workspace</div>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {(previewModules[businessType] ?? ['Dashboard overview', 'Sales & purchases', 'Inventory management', 'Finance & reporting']).map((item) => (
                    <li key={item} className="flex items-center gap-2 text-xs text-slate-600"><span className="h-1.5 w-1.5 rounded-full bg-slate-400" />{item}</li>
                  ))}
                </ul>
              </div>
            </div>
            <aside className="rounded-xl border border-blue-100 bg-blue-50/60 p-5">
              <h3 className="text-sm font-semibold text-slate-900">Activate your subscription</h3>
              <p className="mt-2 text-xs leading-5 text-slate-600">Choose a Veltro plan, complete payment, or verify a card to activate the 14-day trial. A failed or incomplete payment never unlocks business actions.</p>
              {ownerCanPay ? (
                <button type="button" onClick={() => onSelectModule('billing')} className="mt-5 w-full rounded-lg bg-blue-700 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800">View plans & payment</button>
              ) : (
                <p className="mt-5 rounded-lg border border-blue-100 bg-white p-3 text-xs leading-5 text-slate-600">Ask your business Owner to choose a plan and complete payment. Staff access remains locked until the Owner activates the subscription.</p>
              )}
              <p className="mt-3 text-[11px] leading-5 text-slate-500">Your workspace and business type are preserved. Sign-out, sign-in or refreshing the browser does not remove this restriction.</p>
            </aside>
          </div>
        </section>
      </div>
    );
  }

  const metricCards = [
    { id: 'total_sales', label: "Today's Sales", value: formatMetricCurrency(metrics.totalSales, metrics.currency), hint: 'Revenue recorded today', icon: ShoppingCart, tone: 'bg-blue-50 text-blue-700', target: 'sales' as ModuleId },
    { id: 'orders', label: "Today's Orders", value: metrics.orders.toLocaleString(), hint: 'Completed sales today', icon: ReceiptText, tone: 'bg-cyan-50 text-cyan-700', target: 'sales' as ModuleId },
    { id: 'products_sold', label: 'Products Sold', value: metrics.productsSold.toLocaleString(), hint: 'Units sold today', icon: Package, tone: 'bg-violet-50 text-violet-700', target: 'sales' as ModuleId },
    { id: 'profit', label: "Today's Profit", value: formatMetricCurrency(metrics.todayProfit, metrics.currency), hint: 'Based on recorded item costs', icon: CircleDollarSign, tone: 'bg-emerald-50 text-emerald-700', target: 'finance' as ModuleId },
  ];
  const quickActions = [
    { label: 'New sale', detail: 'Record a customer sale', icon: ShoppingCart, target: 'sales' as ModuleId },
    { label: 'Add product', detail: 'Update your catalogue', icon: Package, target: 'inventory' as ModuleId },
    { label: 'Add customer', detail: 'Create a customer record', icon: Users, target: 'customers' as ModuleId },
    { label: 'View reports', detail: 'Explore business performance', icon: BarChart3, target: 'reports' as ModuleId },
  ];

  return (
    <div className="mx-auto w-full max-w-[1480px] space-y-5 sm:space-y-6">
      {recentlyCreatedOrgName && (
        <div role="status" className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <span className="flex min-w-0 items-center gap-2"><CheckCircle2 className="h-4 w-4 shrink-0" /> <span className="truncate"> <strong>{recentlyCreatedOrgName}</strong> is ready to use.</span></span>
          <button type="button" onClick={clearRecentlyCreatedNotice} aria-label="Dismiss confirmation" className="rounded-lg p-1 hover:bg-emerald-100"><X className="h-4 w-4" /></button>
        </div>
      )}

      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">Veltro Biz overview</p>
          <h1 id="dashboard-heading" className="truncate font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Welcome back, {welcomeName.split('@')[0]} <span aria-hidden="true">👋</span></h1>
          <p className="mt-1.5 text-sm text-slate-500">{activeOrganisation?.name ?? 'Your business'} · {industryLabel[businessType] ?? 'Business'} · {formatCurrencyDisplay(activeOrganisation?.base_currency ?? 'USD')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600"><CalendarDays className="h-4 w-4 text-slate-400" /> {new Date().toLocaleDateString('en-NG', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>
          <button type="button" onClick={() => onSelectModule('settings', 'auth_orgs')} className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"><Settings className="h-4 w-4" /> Business settings</button>
        </div>
      </section>

      {metricsError && <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">{metricsError}</p>}

      <section aria-label="Business performance summary" className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4">
        {metricCards.map((card) => {
          const Icon = card.icon;
          return <button key={card.id} type="button" onClick={() => onSelectModule(card.target)} className="group relative min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-[0_2px_12px_rgba(15,23,42,0.035)] transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${card.tone}`}><Icon className="h-5 w-5" /></div>
              <ArrowUpRight className="h-4 w-4 text-slate-300 transition group-hover:text-blue-600" />
            </div>
            <p className="mt-4 text-xs font-medium text-slate-500">{card.label}</p>
            <p className="mt-1 truncate font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-[1.75rem]">{metricsLoading ? '—' : metricsError ? '—' : card.value}</p>
            <p className="mt-1 text-[11px] text-slate-400">{metricsLoading ? 'Updating business data…' : card.hint}</p>
          </button>;
        })}
      </section>

      <section className="grid grid-cols-1 items-stretch gap-4 2xl:grid-cols-12">
        <article aria-labelledby="sales-chart-heading" className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_12px_rgba(15,23,42,0.035)] 2xl:col-span-8">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div><div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><TrendingUp className="h-4 w-4" /></span><h2 id="sales-chart-heading" className="text-sm font-bold text-slate-950">Sales overview</h2></div><p className="mt-1 text-xs text-slate-500">{CHART_WINDOW_LABELS[chartWindow]} · {formatCurrencyDisplay(activeOrganisation?.base_currency ?? 'USD')} revenue</p></div>
            <div className="flex flex-wrap items-center gap-2">
              <div role="group" aria-label="Chart style" className="inline-flex rounded-xl bg-slate-100 p-1">
                {(['area', 'line', 'bar'] as const).map((style) => <button key={style} type="button" aria-pressed={chartStyle === style} onClick={() => setChartStyle(style)} className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold capitalize transition ${chartStyle === style ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>{style}</button>)}
              </div>
              <div role="group" aria-label="Sales chart timeframe" className="inline-flex rounded-xl border border-slate-200 p-1">
                {(['7D', '30D', '90D', '12M'] as const).map((win) => <button key={win} type="button" aria-pressed={chartWindow === win} onClick={() => setChartWindow(win)} className={`rounded-lg px-2 py-1.5 text-[10px] font-bold transition sm:px-2.5 ${chartWindow === win ? 'bg-blue-700 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-50'}`}>{win}</button>)}
              </div>
            </div>
          </div>
          <div className="p-3 sm:p-5">
            {metricsLoading ? <div className="flex min-h-[260px] items-center justify-center text-xs text-slate-400">Loading your sales data…</div>
            : metricsError ? <div className="flex min-h-[260px] items-center justify-center text-center text-xs text-amber-700">The chart is unavailable until business data can be loaded.</div>
            : metrics.orders === 0 ? <div className="flex min-h-[260px] flex-col items-center justify-center text-center"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700"><BarChart3 className="h-6 w-6" /></div><p className="mt-3 text-sm font-semibold text-slate-800">Your sales chart is ready</p><p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">Record your first sale and your real revenue trend will appear here. No sample figures are used.</p><button type="button" onClick={() => onSelectModule('sales')} className="mt-3 text-xs font-semibold text-blue-700 hover:text-blue-800">Record a sale <ArrowRight className="ml-1 inline h-3 w-3" /></button></div>
            : <div className="min-w-0">
              <div className="mb-2 flex items-center justify-between text-[10px] text-slate-400"><span>{formatMetricCurrency(chartMax, metrics.currency)}</span><span>Revenue</span></div>
              <svg viewBox="0 0 800 230" role="img" aria-label={`${chartStyle} sales revenue chart for ${CHART_WINDOW_LABELS[chartWindow]}`} className="h-[210px] w-full overflow-visible sm:h-[250px]">
                <defs><linearGradient id="veltro-sales-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#2563eb" stopOpacity="0.22" /><stop offset="100%" stopColor="#2563eb" stopOpacity="0.015" /></linearGradient></defs>
                {[32, 84, 136, 188].map((y) => <line key={y} x1="24" x2="776" y1={y} y2={y} stroke="#e9eef5" strokeDasharray="3 6" />)}
                {chartStyle === 'bar' ? chartPoints.map((point, index) => <rect key={index} x={point.x - Math.min(22, 250 / chartPoints.length)} y={point.y} width={Math.min(44, 500 / chartPoints.length)} height={188 - point.y} rx="7" fill="#2563eb" opacity="0.86"><title>{point.label}: {formatMetricCurrency(point.total, metrics.currency)}</title></rect>)
                : <><polyline points={chartPolyline} fill="none" stroke="#2563eb" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />{chartStyle === 'area' && <polygon points={`24,188 ${chartPolyline} 776,188`} fill="url(#veltro-sales-fill)" />}{chartStyle === 'area' && <polyline points={chartPolyline} fill="none" stroke="#2563eb" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />}{chartPoints.map((point, index) => <g key={index}><circle cx={point.x} cy={point.y} r="4.5" fill="#fff" stroke="#2563eb" strokeWidth="2.5" /><title>{point.label}: {formatMetricCurrency(point.total, metrics.currency)}</title></g>)}</>}
              </svg>
              <div className="mt-1 grid gap-1 text-center text-[10px] text-slate-500" style={{ gridTemplateColumns: 'repeat(' + salesChart.length + ', minmax(0, 1fr))' }}>{salesChart.map((point, index) => <span key={index} className="truncate">{point.label}</span>)}</div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3"><span className="text-[11px] text-slate-500">{CHART_WINDOW_LABELS[chartWindow]} recorded revenue</span><strong className="font-display text-sm font-bold text-slate-950">{formatMetricCurrency(salesChart.reduce((sum, point) => sum + point.total, 0), metrics.currency)}</strong></div>
            </div>}
          </div>
        </article>

        <article aria-labelledby="quick-actions-heading" className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#10223c] via-[#173b69] to-[#1d4ed8] p-4 text-white shadow-lg shadow-blue-950/10 sm:p-5 2xl:col-span-4">
          <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10"><Plus className="h-5 w-5" /></span><div><h2 id="quick-actions-heading" className="text-sm font-bold">Quick actions</h2><p className="mt-0.5 text-xs text-blue-100/80">Your everyday tasks, one tap away</p></div></div>
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            {quickActions.map((action) => { const Icon = action.icon; return <button key={action.label} type="button" onClick={() => onSelectModule(action.target)} className="group rounded-2xl border border-white/10 bg-white/10 p-3 text-left transition hover:border-white/25 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white"><Icon className="h-5 w-5" /></span><span className="mt-3 block text-xs font-semibold">{action.label}</span><span className="mt-1 block text-[10px] leading-4 text-blue-100/75">{action.detail}</span></button>; })}
          </div>
          <button type="button" onClick={() => onSelectModule('business_intelligence')} className="mt-4 flex w-full items-center justify-between rounded-xl border border-white/15 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-white/10">Explore business intelligence <ArrowRight className="h-4 w-4" /></button>
        </article>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <article aria-labelledby="recent-transactions-heading" className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_12px_rgba(15,23,42,0.035)] xl:col-span-4">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5"><div><h2 id="recent-transactions-heading" className="text-sm font-bold text-slate-950">Recent Transactions</h2><p className="mt-1 text-xs text-slate-500">Latest recorded sales</p></div><button type="button" onClick={() => onSelectModule('sales')} className="shrink-0 text-xs font-semibold text-blue-700">View all <ArrowRight className="ml-1 inline h-3 w-3" /></button></div>
          <div className="divide-y divide-slate-100">
            {recentSales.length === 0 ? <div className="px-5 py-10 text-center text-xs text-slate-500">{metricsLoading ? 'Loading transactions…' : 'No transactions yet'}</div> : recentSales.slice(0, 5).map((sale) => <div key={sale.id} className="flex items-center gap-3 px-4 py-3 sm:px-5"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><ShoppingCart className="h-4 w-4" /></span><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-slate-800">{sale.customer_name || 'Walk-in customer'}</p><p className="mt-0.5 truncate text-[10px] text-slate-400">{sale.sale_number || sale.id.slice(0, 8)} · {sale.sold_at ? formatTimestamp(sale.sold_at) : 'Date unavailable'}</p></div><div className="shrink-0 text-right"><p className="text-xs font-bold text-slate-900">{formatMetricCurrency(Number(sale.total_amount) || 0, metrics.currency)}</p><span className="mt-1 inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-semibold capitalize text-emerald-700">{sale.payment_status || 'Recorded'}</span></div></div>)}
          </div>
        </article>
        <article aria-labelledby="top-products-heading" className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_12px_rgba(15,23,42,0.035)] xl:col-span-4">
          <div className="border-b border-slate-100 px-4 py-4 sm:px-5"><h2 id="top-products-heading" className="text-sm font-bold text-slate-950">Top Products</h2><p className="mt-1 text-xs text-slate-500">Best sellers by units sold</p></div>
          <div className="space-y-4 p-4 sm:p-5">{topProducts.length ? topProducts.map((product, index) => <div key={product.name} className="flex items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600">{index + 1}</span><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><p className="truncate text-xs font-semibold text-slate-800">{product.name}</p><span className="shrink-0 text-[10px] text-slate-500">{product.quantity} sold</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-600" style={{ width: (product.quantity / Math.max(1, topProducts[0].quantity) * 100) + '%' }} /></div></div></div>) : <div className="py-10 text-center text-xs text-slate-500">{metricsLoading ? 'Loading products…' : 'Product sales will appear here once you record sales.'}</div>}</div>
        </article>
        <article aria-labelledby="ongoing-sale-heading" className="min-w-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_12px_rgba(15,23,42,0.035)] xl:col-span-4">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4 sm:px-5"><div className="flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-full ${ongoingSale ? 'bg-emerald-500' : 'bg-slate-300'}`} /><h2 id="ongoing-sale-heading" className="text-sm font-bold text-slate-950">Ongoing Sale</h2></div><span className="text-[10px] text-slate-500">{ongoingSale ? 'In progress' : 'No active sale'}</span></div>
          {ongoingSale ? <div className="p-4 sm:p-5"><p className="text-xs font-semibold text-slate-800">{ongoingSale.customer_name || 'Walk-in customer'}</p><p className="mt-1 text-[10px] text-slate-500">{ongoingSale.sale_number || ongoingSale.id.slice(0, 8)}</p><p className="mt-5 text-xl font-bold text-slate-950">{formatMetricCurrency(Number(ongoingSale.total_amount) || 0, metrics.currency)}</p><button type="button" onClick={() => onSelectModule('sales')} className="mt-4 w-full rounded-xl bg-blue-700 px-4 py-3 text-xs font-semibold text-white hover:bg-blue-800">Continue in Sales</button></div> : <div className="p-4 sm:p-5"><div className="flex min-h-[130px] flex-col items-center justify-center text-center"><ShoppingCart className="h-8 w-8 text-slate-300" /><p className="mt-3 text-xs font-semibold text-slate-700">No sale in progress</p><p className="mt-1 text-[10px] text-slate-500">Start a checkout whenever you're ready.</p></div><button type="button" onClick={() => onSelectModule('sales')} className="w-full rounded-xl bg-blue-700 px-4 py-3 text-xs font-semibold text-white hover:bg-blue-800">Start New Sale</button></div>}
        </article>
      </section>
    </div>
  );
}