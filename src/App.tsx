import { useEffect, useState } from 'react';
import { AlertTriangle, LogOut, RefreshCw } from 'lucide-react';
import { AppShell } from './components/layout/AppShell';
import { AppErrorBoundary } from './components/shared/AppErrorBoundary';
import { AuthProvider, useAuth } from './core/auth/AuthContext';
import { ThemeProvider } from './core/theme/ThemeProvider';
import { MODULE_REGISTRY } from './core/modules/registry';
import type { ModuleId } from './core/types/domain';
import { AuthScreen } from './modules/auth/AuthScreen';
import { AssistantView } from './modules/ai/AssistantView';
import { LandingPage } from './modules/marketing/LandingPage';
import { CustomersView } from './modules/customers/CustomersView';
import { DashboardView } from './modules/dashboard/DashboardView';
import { BusinessIntelligenceView } from './modules/intelligence/BusinessIntelligenceView';
import { SupportChatView } from './modules/support/SupportChatView';
import { SupportInboxView } from './modules/support/SupportInboxView';
import { ExpensesView } from './modules/expenses/ExpensesView';
import { FinanceView } from './modules/finance/FinanceView';
import { InventoryView } from './modules/inventory/InventoryView';
import { BusinessOnboardingScreen } from './modules/onboarding/BusinessOnboardingScreen';
import { BillingView } from './modules/billing/BillingView';
import { PurchasesView } from './modules/purchases/PurchasesView';
import { ReportsView } from './modules/reports/ReportsView';
import { SalesView } from './modules/sales/SalesView';
import { SettingsView, type SettingsTab } from './modules/settings/SettingsView';
import { PlannedModuleView } from './modules/shared/PlannedModuleView';
import { getSupabaseClient } from './core/supabase/client';
import { SUBSCRIPTION_TEST_MODE } from './core/config/featureFlags';
import { SuppliersView } from './modules/suppliers/SuppliersView';
import { PWAInstallPrompt } from './components/shared/PWAInstallPrompt';
import { LockedIndustryWorkspaceView } from './modules/industry/LockedIndustryWorkspaceView';
import { PlatformAdminView } from './modules/admin/PlatformAdminView';
import { DealershipWorkspaceView } from './modules/industry/DealershipWorkspaceView';
import { HotelWorkspaceView } from './modules/industry/HotelWorkspaceView';
import { RealEstateWorkspaceView, RestaurantWorkspaceView, LogisticsWorkspaceView, ManufacturingWorkspaceView } from './modules/industry/SpecialistIndustryDashboards';
import { RestaurantPOSView } from './modules/industry/RestaurantPOSView';

const VALID_MODULE_IDS = new Set<ModuleId>(MODULE_REGISTRY.map((m) => m.id));

function readModuleFromHash(): ModuleId {
  try {
    const raw = window.location.hash.replace(/^#\/?/, '').trim() as ModuleId;
    return VALID_MODULE_IDS.has(raw) ? raw : 'dashboard';
  } catch {
    return 'dashboard';
  }
}

function ProtectedWorkspaceRouter() {
  const {
    status,
    user,
    hasLoadedOrgs,
    memberships,
    activeOrganisation,
    activeRole,
    workspaceLoadError,
    refreshMemberships,
    signOut,
  } = useAuth();

  const [activeModule, setActiveModule] = useState<ModuleId>(() => readModuleFromHash());
  // Record genuine in-app activity for the secure Platform Admin user directory.
  // Browser interaction is throttled client-side; the RPC also caps database writes
  // to one update every five minutes per account.
  useEffect(() => {
    if (status !== 'authenticated' || !user?.id) return;
    const db = getSupabaseClient() as any;
    if (!db) return;
    let lastAttemptAt = 0;
    const recordActivity = () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - lastAttemptAt < 60_000) return;
      lastAttemptAt = now;
      void db.rpc('record_platform_user_activity').then(({ error }: { error: unknown }) => {
        if (error) console.warn('Veltro activity timestamp could not be updated.');
      }).catch(() => {
        // Activity analytics must never interrupt normal workspace usage.
      });
    };
    recordActivity();
    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'touchstart'];
    events.forEach((eventName) => window.addEventListener(eventName, recordActivity, { passive: true }));
    const onVisible = () => recordActivity();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', recordActivity);
    return () => {
      events.forEach((eventName) => window.removeEventListener(eventName, recordActivity));
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', recordActivity);
    };
  }, [status, user?.id]);

  const [platformAdminAccess, setPlatformAdminAccess] = useState<'checking' | 'granted' | 'denied'>('checking');
  const [supportAgentAccess, setSupportAgentAccess] = useState<'checking' | 'granted' | 'denied'>('checking');
  const [platformAdminMode, setPlatformAdminMode] = useState(true);
  const [requestedSettingsTab, setRequestedSettingsTab] = useState<SettingsTab>('auth_orgs');

  useEffect(() => {
    if (status === 'signed_out' || status === 'unconfigured') {
      setPlatformAdminAccess('denied');
      setPlatformAdminMode(true);
      return;
    }
    if (status !== 'authenticated' || !hasLoadedOrgs || !user) {
      setPlatformAdminAccess('checking');
      return;
    }

    let cancelled = false;
    setPlatformAdminAccess('checking');
    const db = getSupabaseClient() as any;
    if (!db) {
      setPlatformAdminAccess('denied');
      return;
    }
    void db.rpc('is_platform_admin').then(({ data, error }: { data: unknown; error: unknown }) => {
      if (cancelled) return;
      const authorised = !error && data === true;
      setPlatformAdminAccess(authorised ? 'granted' : 'denied');
      setPlatformAdminMode(authorised);
    }).catch(() => {
      if (!cancelled) {
        setPlatformAdminAccess('denied');
        setPlatformAdminMode(false);
      }
    });
    return () => { cancelled = true; };
  }, [status, hasLoadedOrgs, user?.id]);

  useEffect(() => {
    if (status !== 'authenticated') {
      setSupportAgentAccess('denied');
      return;
    }
    if (!hasLoadedOrgs) {
      setSupportAgentAccess('checking');
      return;
    }
    let cancelled = false;
    setSupportAgentAccess('checking');
    const db = getSupabaseClient() as any;
    if (!db) {
      setSupportAgentAccess('denied');
      return;
    }
    void db.rpc('is_veltro_support_agent').then(({ data, error }: { data: unknown; error: unknown }) => {
      if (!cancelled) setSupportAgentAccess(!error && data === true ? 'granted' : 'denied');
    }).catch(() => {
      if (!cancelled) setSupportAgentAccess('denied');
    });
    return () => { cancelled = true; };
  }, [status, hasLoadedOrgs, user?.id]);


  const [subscriptionLoading, setSubscriptionLoading] = useState(true);
  const [subscriptionAccess, setSubscriptionAccess] = useState<{
    allowed: boolean;
    status: string | null;
    features: Record<string, boolean>;
    planName: string | null;
    trialEndsAt: string | null;
    periodEndsAt: string | null;
  }>({ allowed: false, status: null, features: {}, planName: null, trialEndsAt: null, periodEndsAt: null });

  useEffect(() => {
    let cancelled = false;
    let trialExpiryTimer: number | undefined;
    const loadSubscription = async () => {
      if (!activeOrganisation) {
        setSubscriptionAccess({ allowed: false, status: null, features: {}, planName: null, trialEndsAt: null, periodEndsAt: null });
        setSubscriptionLoading(false);
        return;
      }
      if (SUBSCRIPTION_TEST_MODE) {
        // Temporary feedback-testing mode: hide paywalls and expose workspace modules.
        // This is a UI entitlement override only; Supabase RLS and server-side
        // authorization remain unchanged.
        setSubscriptionAccess({
          allowed: true,
          status: 'testing',
          features: {
            dashboard: true, inventory: true, sales: true, customers: true,
            purchases: true, suppliers: true, expenses: true, finance: true,
            reports: true, ai_assistant: true, invoice_scanner: true,
            industry: true, advanced_reports: true, multi_location: true,
            advanced_analytics: true, api_exports: true,
          },
          planName: 'Testing mode',
          trialEndsAt: null,
          periodEndsAt: null,
        });
        setSubscriptionLoading(false);
        return;
      }

      // Platform Admin is a trusted, database-verified role. It bypasses customer
      // subscription and plan-feature gates for platform testing, not membership/RLS.
      if (platformAdminAccess === 'granted') {
        setSubscriptionAccess({
          allowed: true,
          status: 'platform_admin',
          features: {
            dashboard: true, inventory: true, sales: true, customers: true,
            purchases: true, suppliers: true, expenses: true, finance: true,
            reports: true, ai_assistant: true, invoice_scanner: true,
            industry: true, advanced_reports: true, multi_location: true,
            advanced_analytics: true, api_exports: true,
          },
          planName: 'Platform Admin',
          trialEndsAt: null,
          periodEndsAt: null,
        });
        setSubscriptionLoading(false);
        return;
      }
      const db = getSupabaseClient() as any;
      if (!db) {
        setSubscriptionAccess({ allowed: false, status: null, features: {}, planName: null, trialEndsAt: null, periodEndsAt: null });
        setSubscriptionLoading(false);
        return;
      }
      setSubscriptionLoading(true);
      const { data: sub, error: subError } = await db.from('organization_subscriptions')
        .select('status,trial_ends_at,current_period_ends_at,cancel_at_period_end,plan_id')
        .eq('organization_id', activeOrganisation.id).maybeSingle();
      let plan: any = null;
      if (!subError && sub?.plan_id) {
        const { data } = await db.from('subscription_plans')
          .select('name,features').eq('id', sub.plan_id).maybeSingle();
        plan = data;
      }
      const now = Date.now();
      const trialValid = sub?.status === 'trialing' &&
        Boolean(sub.trial_ends_at) && new Date(sub.trial_ends_at).getTime() > now;
      const paidValid = sub?.status === 'active' &&
        (!sub.current_period_ends_at || new Date(sub.current_period_ends_at).getTime() > now);
      const cancellationValid = sub?.status === 'cancelled' && sub.cancel_at_period_end === true &&
        Boolean(sub.current_period_ends_at) && new Date(sub.current_period_ends_at).getTime() > now;
      if (trialExpiryTimer !== undefined) window.clearTimeout(trialExpiryTimer);
      if (trialValid && sub?.trial_ends_at) {
        const remainingMs = new Date(sub.trial_ends_at).getTime() - now;
        trialExpiryTimer = window.setTimeout(() => { void loadSubscription(); }, Math.max(0, remainingMs) + 1000);
      }
      if (!cancelled) {
        setSubscriptionAccess({
          allowed: !subError && Boolean(plan) && (trialValid || paidValid || cancellationValid),
          status: sub?.status ?? null,
          features: plan?.features && typeof plan.features === 'object' ? plan.features : {},
          planName: plan?.name ?? null,
          trialEndsAt: sub?.trial_ends_at ?? null,
          periodEndsAt: sub?.current_period_ends_at ?? null,
        });
        setSubscriptionLoading(false);
      }
    };
    void loadSubscription();
    const refreshOnReturn = () => { void loadSubscription(); };
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') refreshOnReturn();
    };
    window.addEventListener('focus', refreshOnReturn);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      cancelled = true;
      if (trialExpiryTimer !== undefined) window.clearTimeout(trialExpiryTimer);
      window.removeEventListener('focus', refreshOnReturn);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, [activeOrganisation?.id, platformAdminAccess]);



  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('reference') || subscriptionLoading || !activeOrganisation) {
      return;
    }
    if (activeRole === 'owner') {
      setActiveModule('billing');
      window.location.hash = '#/billing';
    } else {
      setActiveModule('dashboard');
      window.location.hash = '';
    }
  }, [activeRole, activeOrganisation?.id, subscriptionLoading]);

  useEffect(() => {
    const onHashChange = () => {
      setActiveModule(readModuleFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // A module selected in one workspace must never remain open after switching
  // to a different industry workspace.
  useEffect(() => {
    if (!activeOrganisation) return;
    const workspaceFamily: Record<string, string> = {
      car_dealership: 'dealer',
      hotel: 'hotel',
      restaurant: 'restaurant',
      real_estate: 'real_estate',
      logistics: 'logistics',
      manufacturing: 'manufacturing',
    };
    const moduleFamily = (moduleId: string) => {
      if (moduleId.startsWith('dealer_')) return 'dealer';
      if (moduleId.startsWith('hotel_')) return 'hotel';
      if (moduleId.startsWith('restaurant_')) return 'restaurant';
      if (moduleId.startsWith('real_estate_')) return 'real_estate';
      if (moduleId.startsWith('logistics_')) return 'logistics';
      if (moduleId.startsWith('manufacturing_')) return 'manufacturing';
      return null;
    };
    const selectedFamily = moduleFamily(activeModule);
    const currentFamily = workspaceFamily[activeOrganisation.business_type] ?? null;
    if (selectedFamily && selectedFamily !== currentFamily) {
      setActiveModule('dashboard');
      window.location.hash = '';
    }
  }, [activeOrganisation?.id, activeOrganisation?.business_type, activeModule]);

  const handleSelectModule = (moduleId: ModuleId, settingsTab?: SettingsTab) => {
    if (!subscriptionAccess.allowed && moduleId !== 'dashboard' && moduleId !== 'support' && !(moduleId === 'billing' && activeRole === 'owner')) {
      if (activeRole === 'owner') {
        setActiveModule('billing');
        window.location.hash = '#/billing';
      }
      return;
    }
    if (settingsTab) {
      setRequestedSettingsTab(settingsTab);
    }
    setActiveModule(moduleId);
    try {
      window.location.hash = moduleId === 'dashboard' ? '' : `#/${moduleId}`;
    } catch {
      // ignore hash write errors
    }
  };

  // Gate 1: Unconfigured, Signed Out, or Password Recovery -> Auth Portal
  if (status === 'signed_out') {
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    if (path === '/login') return <AuthScreen initialMode="signin" />;
    if (path === '/signup') return <AuthScreen initialMode="signup" />;
    return <LandingPage />;
  }

  if (
    status === 'unconfigured' ||
    status === 'password_recovery' ||
    status === 'invitation_setup'
  ) {
    return <AuthScreen />;
  }

  // Gate 2: Session or Organisation Memberships Loading
  if (status === 'loading' || (status === 'authenticated' && !hasLoadedOrgs)) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="bg-white border border-slate-200 rounded-lg px-6 py-5 text-center space-y-2 max-w-sm w-full">
          <div className="text-sm font-semibold text-slate-900 font-display">
            Veltro Business
          </div>
          <p className="text-xs text-slate-500">
            Verifying authenticated session and organisation memberships...
          </p>
        </div>
      </div>
    );
  }

  if (status === 'authenticated' && hasLoadedOrgs && supportAgentAccess === 'checking') {
    return <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4"><div className="rounded-xl border border-slate-200 bg-white p-6 text-center"><p className="text-sm font-semibold text-slate-900">Verifying support access…</p></div></div>;
  }

  if (status === 'authenticated' && supportAgentAccess === 'granted') {
    return <SupportInboxView />;
  }

  if (status === 'authenticated' && hasLoadedOrgs && platformAdminAccess === 'checking') {
    return <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4"><div className="rounded-xl border border-slate-200 bg-white p-6 text-center"><p className="text-sm font-semibold text-slate-900">Verifying Platform Admin access…</p><p className="mt-1 text-xs text-slate-500">Checking the authorised Veltro platform-owner account.</p></div></div>;
  }

  if (status === 'authenticated' && platformAdminAccess === 'granted' && platformAdminMode) {
    return <PlatformAdminView onOpenBusiness={() => setPlatformAdminMode(false)} />;
  }

  // Gate 3: RLS / Expired Session / Missing Schema Diagnostic Screen (never bypasses security)
  if (workspaceLoadError) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-10">
        <section
          role="alert"
          className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 max-w-lg w-full space-y-5"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <div className="text-xs font-medium text-slate-500">
                Workspace Access Diagnostic
              </div>
              <h1 className="font-display text-lg font-semibold text-slate-900">
                {workspaceLoadError.kind === 'expired_session'
                  ? 'Authentication session expired'
                  : workspaceLoadError.kind === 'permission_denied'
                    ? 'Organisation access denied by Row Level Security'
                    : workspaceLoadError.kind === 'missing_schema'
                      ? 'Required Supabase tables not found'
                      : 'Unable to load business workspace'}
              </h1>
            </div>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            {workspaceLoadError.diagnostic}
          </p>

          <div className="p-3 rounded-md bg-slate-50 border border-slate-200 text-xs font-mono text-slate-700 break-words">
            {workspaceLoadError.message}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-200">
            {workspaceLoadError.kind !== 'expired_session' && (
              <button
                type="button"
                onClick={() => void refreshMemberships()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-700 text-white text-xs font-medium hover:bg-blue-800 transition-colors"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry Connection</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{workspaceLoadError.kind === 'expired_session' ? 'Sign In Again' : 'Sign Out'}</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  // Gate 4: Authenticated user with no organisation -> Guided Business Onboarding
  if (memberships.length === 0 || !activeOrganisation) {
    return <BusinessOnboardingScreen />;
  }

  // Subscription status is re-evaluated from the active organisation only.
  if (subscriptionLoading) {
    return <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4"><div className="rounded-xl border border-slate-200 bg-white p-6 text-center"><p className="text-sm font-semibold text-slate-900">Checking subscription access…</p><p className="mt-1 text-xs text-slate-500">Verifying this business workspace before loading its records.</p></div></div>;
  }

  if (!subscriptionAccess.allowed && activeModule !== 'support' && (activeModule !== 'billing' || activeRole !== 'owner')) {
    return (
      <AppShell activeModule="dashboard" onSelectModule={handleSelectModule}>
        {activeOrganisation && ['car_dealership', 'hotel', 'restaurant', 'real_estate', 'logistics', 'manufacturing'].includes(activeOrganisation.business_type ?? '')
          ? <LockedIndustryWorkspaceView onSelectModule={handleSelectModule} />
          : <DashboardView onSelectModule={handleSelectModule} subscriptionLocked />}
      </AppShell>
    );
  }

  // Gate 5: Authenticated & Organisation Member -> Protected Workspace Routes
  const moduleFeature: Partial<Record<ModuleId, string>> = {
    inventory: 'inventory', sales: 'sales', customers: 'customers',
    purchases: 'purchases', suppliers: 'suppliers', expenses: 'expenses',
    finance: 'finance', reports: 'reports', ai_assistant: 'ai_assistant',
    dealer_stock: 'industry', dealer_leads: 'industry', dealer_test_drives: 'industry',
    dealer_deals: 'industry', dealer_workshop: 'industry', dealer_reports: 'industry',
    hotel_reservations: 'industry', hotel_rooms: 'industry', hotel_housekeeping: 'industry', hotel_reports: 'industry',
    restaurant_operations: 'industry', restaurant_pos: 'industry',
    real_estate_leases: 'industry', real_estate_reports: 'industry',
    logistics_dispatch: 'industry', logistics_tracking: 'industry', logistics_reports: 'industry',
    manufacturing_orders: 'industry', manufacturing_quality: 'industry', manufacturing_reports: 'industry',
  };

  const renderModule = () => {
    const requiredFeature = moduleFeature[activeModule];
    if (requiredFeature && subscriptionAccess.features[requiredFeature] !== true) {
      return <div className="mx-auto max-w-xl rounded-xl border border-amber-200 bg-amber-50 p-6">
        <h2 className="text-lg font-semibold text-slate-900">Feature not included in this plan</h2>
        <p className="mt-2 text-sm text-slate-700">Your current subscription does not include this feature. Contact the account Owner to review or upgrade the plan.</p>
        {activeRole === 'owner' && <button type="button" onClick={() => handleSelectModule('billing')} className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white">Review subscription</button>}
      </div>;
    }
    switch (activeModule) {
      case 'dashboard':
        switch (activeOrganisation?.business_type) {
          case 'car_dealership': return <DealershipWorkspaceView activeModule="dashboard" />;
          case 'hotel': return <HotelWorkspaceView activeModule="dashboard" />;
          case 'real_estate': return <RealEstateWorkspaceView />;
          case 'restaurant': return <RestaurantWorkspaceView />;
          case 'logistics': return <LogisticsWorkspaceView />;
          case 'manufacturing': return <ManufacturingWorkspaceView />;
          default: return <DashboardView onSelectModule={handleSelectModule} />;
        }
      case 'dealer_stock': return <DealershipWorkspaceView activeModule={activeModule} />;
      case 'dealer_leads': return <DealershipWorkspaceView activeModule={activeModule} />;
      case 'dealer_test_drives': return <DealershipWorkspaceView activeModule={activeModule} />;
      case 'dealer_deals': return <DealershipWorkspaceView activeModule={activeModule} />;
      case 'dealer_workshop': return <DealershipWorkspaceView activeModule={activeModule} />;
      case 'dealer_reports': return <DealershipWorkspaceView activeModule={activeModule} />;
      case 'hotel_reservations': return <HotelWorkspaceView activeModule={activeModule} />;
      case 'hotel_rooms': return <HotelWorkspaceView activeModule={activeModule} />;
      case 'hotel_housekeeping': return <HotelWorkspaceView activeModule={activeModule} />;
      case 'hotel_reports': return <HotelWorkspaceView activeModule={activeModule} />;
      case 'restaurant_operations': return <RestaurantWorkspaceView activeModule={activeModule} />;
      case 'restaurant_pos': return <RestaurantPOSView />;
      case 'real_estate_leases':
      case 'real_estate_reports': return <RealEstateWorkspaceView activeModule={activeModule} />;
      case 'logistics_dispatch':
      case 'logistics_tracking':
      case 'logistics_reports': return <LogisticsWorkspaceView activeModule={activeModule} />;
      case 'manufacturing_orders':
      case 'manufacturing_quality':
      case 'manufacturing_reports': return <ManufacturingWorkspaceView activeModule={activeModule} />;
      case 'inventory':
        return <InventoryView onSelectModule={handleSelectModule} />;
      case 'sales':
        return <SalesView onSelectModule={handleSelectModule} />;
      case 'customers':
        return <CustomersView />;
      case 'purchases':
        return <PurchasesView />;
      case 'suppliers':
        return <SuppliersView />;
      case 'expenses':
        return <ExpensesView />;
      case 'finance':
        return <FinanceView />;
      case 'business_intelligence':
        return <BusinessIntelligenceView />;
      case 'support':
        return <SupportChatView />;
      case 'reports':
        return <ReportsView canExport={subscriptionAccess.features.api_exports === true} />;
      case 'ai_assistant':
        return <AssistantView />;
      case 'billing':
        return <BillingView />;
      case 'settings':
        return <SettingsView requestedTab={requestedSettingsTab} />;
      default:
        return (
          <PlannedModuleView
            moduleId={activeModule}
            onSelectModule={handleSelectModule}
          />
        );
    }
  };

  return (
    <AppShell activeModule={activeModule} onSelectModule={handleSelectModule}>
      {platformAdminAccess === 'granted' && (
        <div className="mb-4 flex justify-end">
          <button type="button" onClick={() => setPlatformAdminMode(true)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
            Open Platform Admin
          </button>
        </div>
      )}
      {renderModule()}
    </AppShell>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
      <AppErrorBoundary>
        <ProtectedWorkspaceRouter />
      </AppErrorBoundary>
      <PWAInstallPrompt />
    </AuthProvider>
    </ThemeProvider>
  );
}
