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
          supabase.from('sale_items').select('sale_id, product_name, quantity, unit_price, unit_cost').eq('organization_id', organisationId),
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