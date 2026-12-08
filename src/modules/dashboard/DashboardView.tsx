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
            : chartSales.length === 0 ? <div className="flex min-h-[260px] flex-col items-center justify-center text-center"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700"><BarChart3 className="h-6 w-6" /></div><p className="mt-3 text-sm font-semibold text-slate-800">Your sales chart is ready</p><p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">Record your first sale and your real revenue trend will appear here. No sample figures are used.</p><button type="button" onClick={() => onSelectModule('sales')} className="mt-3 text-xs font-semibold text-blue-700 hover:text-blue-800">Record a sale <ArrowRight className="ml-1 inline h-3 w-3" /></button></div>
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