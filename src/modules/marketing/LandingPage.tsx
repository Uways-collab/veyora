import {
  ArrowRight, BarChart3, Barcode, Boxes, Building2, Check, ChevronRight,
  ClipboardList, FileText, Hotel, PackageCheck, ScanLine, ShieldCheck,
  ShoppingBag, Sparkles, Truck, Users, Wallet, Utensils, CarFront, Moon, Sun,
} from 'lucide-react';
import { useState } from 'react';
import { useTheme } from '../../core/theme/ThemeProvider';

const plans = [
  {
    name: 'Starter',
    description: 'The essentials to bring your daily operations together.',
    monthly: 9900,
    annual: 99000,
    businesses: '1 business',
    users: '2 users',
    locations: '1 location',
    features: ['Inventory and stock tracking', 'Sales and purchase management', 'Supplier and customer records', 'Basic financial records', 'Standard business reports', 'Business intelligence and actionable alerts'],
  },
  {
    name: 'Standard',
    description: 'More control and insight as your business grows.',
    monthly: 24900,
    annual: 249000,
    businesses: '3 businesses',
    users: '5 users',
    locations: '3 locations',
    popular: true,
    features: ['Everything in Starter', 'Advanced inventory and receiving', 'Staff roles and permissions', 'Profit and margin analysis', 'Business health indicators', 'Expense and stock alerts', 'AI business assistant'],
  },
  {
    name: 'Premium',
    description: 'Advanced visibility for established, growing teams.',
    monthly: 49900,
    annual: 499000,
    businesses: '10 businesses',
    users: '15 users',
    locations: '10 locations',
    features: ['Everything in Standard', 'Advanced analytics and dashboards', 'Cash-flow visibility', 'Custom reports', 'Advanced business intelligence', 'Priority support and onboarding'],
  },
];

const formatNaira = (value: number) => '₦' + value.toLocaleString('en-NG');

function Brand() {
  return (
    <a href="/" className="inline-flex items-center" aria-label="Veltro Biz home">
      <img src="https://res.cloudinary.com/mmhrp33c/image/upload/v1795765615/2a0b9d10-ea30-11f1-9c24-171f5719750a.png" alt="" className="h-10 w-10 shrink-0 object-contain" />
      <span className="ml-2 font-display text-lg font-bold tracking-tight text-[#10223c]">Veltro Biz</span>
    </a>
  );
}

const capabilities = [
  { icon: Boxes, title: 'Inventory, under control', text: 'Keep product records, stock levels and movements organised. See what is available and what needs attention.' },
  { icon: ShoppingBag, title: 'Sales that stay connected', text: 'Record sales and payments, manage customers, follow outstanding balances and keep a clear transaction history.' },
  { icon: PackageCheck, title: 'Purchasing and receiving', text: 'Manage suppliers, purchases, goods received and purchase returns without losing sight of stock changes.' },
  { icon: Wallet, title: 'Expenses and finance', text: 'Record business expenses and review financial activity with mapped payment methods and financial accounts.' },
  { icon: BarChart3, title: 'Reports that explain the numbers', text: 'Explore sales, inventory, purchases and finance reporting to understand performance beyond a single total.' },
  { icon: Barcode, title: 'Barcode-ready workflows', text: 'Use camera or hardware barcode scanners across sales and stock workflows, and print product barcode labels.' },
  { icon: Users, title: 'People and permissions', text: 'Give owners, managers and staff access that reflects their responsibilities in the organisation.' },
  { icon: Sparkles, title: 'An AI business assistant', text: 'Ask questions about your business and get help interpreting operational information in one place.' },
];

const industries = [
  { icon: Building2, name: 'Retail & general business', text: 'Bring products, sales, customers, suppliers and day-to-day records into one operating space.' },
  { icon: CarFront, name: 'Car dealerships', text: 'Organise vehicle inventory, customer activity, sales and the records that support each deal.' },
  { icon: Utensils, name: 'Restaurants', text: 'Support restaurant operations with product and stock control, sales workflows and POS capabilities.' },
  { icon: Hotel, name: 'Hotels', text: 'Use a dedicated hotel workspace for the operational needs of hospitality teams.' },
  { icon: Truck, name: 'Logistics & distribution', text: 'Coordinate inventory, sales, dispatch, delivery tracking, expenses and logistics reporting.' },
  { icon: Building2, name: 'Construction & fabrication', text: 'Manage materials, stock, sales, suppliers, expenses and project-related business records for aluminium, glass and fabrication teams.' },
];

export function LandingPage() {
  const [annual, setAnnual] = useState(false);
  const [activeIndustry, setActiveIndustry] = useState('Retail & general business');
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="veltrolanding min-h-screen overflow-hidden bg-white text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/90 backdrop-blur-xl">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 sm:px-8">
          <Brand />
          <div className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
            <a href="#platform" className="transition hover:text-[#10223c]">Platform</a>
            <a href="#capabilities" className="transition hover:text-[#10223c]">Capabilities</a>
            <a href="#industries" className="transition hover:text-[#10223c]">Industries</a>
            <a href="#pricing" className="transition hover:text-[#10223c]">Pricing</a>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <a href="/login" className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100">Log in</a>
            <button type="button" onClick={toggleTheme} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} title={isDark ? 'Switch to light mode' : 'Switch to dark mode'} className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <a href="/signup" className="inline-flex items-center gap-2 rounded-xl bg-[#10223c] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-slate-950/10 transition hover:-translate-y-0.5 hover:bg-[#1b3557]">
              Start free trial <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </nav>
      </header>

      <main>
        <section id="platform" className="relative isolate overflow-hidden bg-[#f5f8fc]">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_80%_20%,rgba(45,120,235,0.16),transparent_42%),radial-gradient(ellipse_at_5%_80%,rgba(37,190,180,0.10),transparent_35%)]" />
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-16 pt-14 sm:px-8 sm:pb-20 sm:pt-20 lg:grid-cols-[0.88fr_1.12fr] lg:gap-8 lg:pt-24">
            <div className="relative z-10">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white/85 px-4 py-2 text-xs font-semibold text-[#17345b] shadow-sm">
                <span className="h-2 w-2 rounded-full bg-teal-500" /> THE BUSINESS WORKSPACE
              </div>
              <h1 className="max-w-2xl font-display text-[2.8rem] font-bold leading-[1.02] tracking-[-0.055em] text-[#0b1d38] sm:text-6xl lg:text-[4.35rem]">
                One workspace.<br /><span className="bg-gradient-to-r from-blue-700 via-blue-600 to-teal-500 bg-clip-text text-transparent">A clearer way to grow.</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-8 text-slate-600 sm:text-lg">
                Manage inventory, sales, purchasing, customers and finances from one connected workspace. Give your team the visibility to make better day-to-day decisions.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a href="/signup" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b1d38] px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-blue-950/15 transition hover:-translate-y-0.5 hover:bg-blue-900">Start free for 7 days <ArrowRight className="h-4 w-4" /></a>
                <a href="#capabilities" className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-[#17345b] transition hover:border-blue-300 hover:bg-blue-50/50">Explore Veltro <ChevronRight className="h-4 w-4" /></a>
              </div>
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-teal-600" /> 7-day free trial</span>
                <span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-teal-600" /> No credit card required</span>
                <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-teal-600" /> Separate business workspaces</span>
              </div>
            </div>
            <div className="relative mx-auto w-full max-w-3xl lg:mr-[-2.5rem]">
              <div className="absolute -inset-8 -z-10 rounded-full bg-gradient-to-br from-blue-300/40 via-sky-200/30 to-teal-200/40 blur-3xl" />
              <div className="absolute -right-4 top-8 -z-10 h-36 w-36 rounded-full bg-teal-300/25 blur-2xl sm:h-52 sm:w-52" />
              <div className="overflow-hidden rounded-[1.6rem] border border-white/80 bg-white/80 p-2 shadow-[0_35px_100px_-38px_rgba(15,35,65,0.45)] ring-1 ring-slate-200/70 sm:rounded-[2rem] sm:p-3">
                <img src="https://res.cloudinary.com/wvhlx8ym/image/upload/v1796730602/mockup.png" alt="Veltro Biz business dashboard on desktop and mobile" className="block h-auto w-full rounded-[1.2rem] object-contain sm:rounded-[1.5rem]" fetchPriority="high" />
              </div>
              <div className="absolute -bottom-5 left-3 hidden items-center gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-xl shadow-slate-900/10 sm:flex">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700"><ShieldCheck className="h-5 w-5" /></span>
                <span><strong className="block text-xs text-[#10223c]">Your business, connected</strong><small className="text-[11px] text-slate-500">A clearer view of daily operations</small></span>
              </div>
            </div>
          </div>
        </section>

        <section aria-label="Veltro platform highlights" className="relative z-10 border-y border-slate-200 bg-white py-7 sm:py-9">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-5 px-5 sm:px-8 md:grid-cols-4 md:gap-8">
            {[
              [Boxes, 'Inventory', 'Stock and barcode workflows'],
              [ShoppingBag, 'Sales & purchasing', 'Connected orders and suppliers'],
              [Wallet, 'Finance', 'Expenses and profit visibility'],
              [ShieldCheck, 'Team access', 'Owner, manager and staff roles'],
            ].map(([Icon, title, text]) => {
              const HighlightIcon = Icon as typeof Boxes;
              return <div key={title as string} className="flex items-center gap-3 border-slate-200 md:border-r md:last:border-0 md:pr-5"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><HighlightIcon className="h-5 w-5" /></span><span><strong className="block text-sm font-bold text-[#10223c]">{title as string}</strong><small className="mt-1 block text-[11px] leading-4 text-slate-500 sm:text-xs">{text as string}</small></span></div>;
            })}
          </div>
        </section>

        <section id="capabilities" className="bg-white py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">The platform</p>
                <h2 className="mt-4 max-w-xl font-display text-3xl font-bold leading-tight tracking-tight text-[#10223c] sm:text-5xl">Everything important, finally in one view.</h2>
              </div>
              <p className="max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">Running a business means keeping many moving parts in sync. Veltro brings essential daily workflows together, so information recorded in one part of the business can support decisions in another.</p>
            </div>
            <div className="mt-12 grid gap-4 md:grid-cols-6">
              {capabilities.map(({ icon: Icon, title, text }, index) => (
                <article key={title} className={`group relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-slate-900/[0.06] ${index === 0 || index === 7 ? 'md:col-span-3 md:min-h-64' : index === 1 || index === 2 ? 'md:col-span-3' : 'md:col-span-2'}`}>
                  <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-blue-50 transition group-hover:bg-blue-100/80" />
                  <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700 ring-1 ring-blue-100"><Icon className="h-5 w-5" /></div>
                  <h3 className="relative mt-5 font-display text-lg font-bold text-[#10223c]">{title}</h3>
                  <p className="relative mt-2 max-w-lg text-sm leading-6 text-slate-600">{text}</p>
                  <span className="relative mt-5 inline-flex items-center gap-1 text-xs font-bold text-blue-700">Explore capability <ChevronRight className="h-3.5 w-3.5" /></span>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden bg-[#f4f7fb] py-20 sm:py-28">
          <div className="pointer-events-none absolute -right-24 top-10 h-72 w-72 rounded-full bg-blue-200/40 blur-3xl" />
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-end">
              <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">One connected workflow</p><h2 className="mt-4 max-w-xl font-display text-3xl font-bold leading-tight tracking-tight text-[#10223c] sm:text-5xl">Your daily operations. Connected.</h2></div>
              <p className="max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">When everyday activity is organised in one workspace, your team can follow the movement from incoming stock to completed sales and clearer business reporting.</p>
            </div>
            <div className="relative mt-12 grid gap-4 md:grid-cols-4">
              <div className="pointer-events-none absolute left-[12%] right-[12%] top-9 hidden h-px bg-gradient-to-r from-blue-200 via-teal-300 to-blue-200 md:block" />
              {[
                [PackageCheck, '01', 'Receive', 'Record purchases, suppliers and goods received.'],
                [Boxes, '02', 'Organise', 'Keep product details and stock movements in view.'],
                [ShoppingBag, '03', 'Sell', 'Connect customers, sales and payment records.'],
                [BarChart3, '04', 'Understand', 'Review reports and make informed next moves.'],
              ].map(([Icon, number, title, description]) => {
                const StepIcon = Icon as typeof PackageCheck;
                return <article key={title as string} className="relative rounded-2xl border border-slate-200/80 bg-white/90 p-6 shadow-[0_18px_55px_-38px_rgba(15,35,65,0.35)] backdrop-blur transition duration-500 hover:-translate-y-1 hover:shadow-xl"><div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-100 bg-white text-blue-700 shadow-sm"><StepIcon className="h-5 w-5" /></div><p className="mt-6 text-[10px] font-bold tracking-[0.2em] text-teal-600">STEP {number as string}</p><h3 className="mt-2 font-display text-lg font-bold text-[#10223c]">{title as string}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{description as string}</p></article>;
              })}
            </div>
          </div>
        </section>

        <section className="overflow-hidden bg-[#10223c] py-20 text-white sm:py-24">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-300">A more complete picture</p>
              <h2 className="mt-4 max-w-xl font-display text-3xl font-bold leading-tight tracking-tight sm:text-5xl">From the first stock entry to the latest report.</h2>
              <p className="mt-5 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">Follow the everyday flow of your business. Receive goods, update stock, make sales, record payments, manage returns and review the results—all with a connected record of activity.</p>
              <a href="/signup" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3.5 text-sm font-bold text-[#10223c] transition hover:-translate-y-0.5 hover:bg-blue-50">Bring your operations together <ArrowRight className="h-4 w-4" /></a>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {[
                [ClipboardList, 'Goods receiving', 'Record what actually arrives.'],
                [ScanLine, 'Barcode workflows', 'Scan products in daily tasks.'],
                [FileText, 'Returns and adjustments', 'Keep changes traceable.'],
                [BarChart3, 'Business reporting', 'Review activity and performance.'],
              ].map(([Icon, title, text]) => {
                const TileIcon = Icon as typeof ClipboardList;
                return <div key={title as string} className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 sm:p-6"><TileIcon className="h-5 w-5 text-blue-300" /><h3 className="mt-7 text-sm font-bold sm:text-base">{title as string}</h3><p className="mt-2 text-xs leading-5 text-slate-300 sm:text-sm">{text as string}</p></div>;
              })}
            </div>
          </div>
        </section>

        <section id="industries" className="bg-[#f7f9fc] py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">Made for the way you operate</p>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#10223c] sm:text-5xl">Built around the way your industry works.</h2>
              <p className="mt-5 text-sm leading-7 text-slate-600 sm:text-base">Choose the business workspace that fits your operation, with tools and navigation shaped around the work your team does.</p>
            </div>
            <div className="mt-12 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_80px_-48px_rgba(15,35,65,0.3)]">
              <div className="flex gap-2 overflow-x-auto border-b border-slate-200 bg-slate-50/80 p-3 sm:p-4" role="tablist" aria-label="Choose your industry">
                {industries.map(({name}) => (
                  <button key={name} type="button" role="tab" aria-selected={activeIndustry === name} onClick={() => setActiveIndustry(name)} className={`shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:text-sm ${activeIndustry === name ? 'bg-[#10223c] text-white shadow-md' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-blue-50'}`}>{name}</button>
                ))}
              </div>
              {industries.filter(({name}) => name === activeIndustry).map(({icon: Icon, name, text}) => (
                <div key={name} role="tabpanel" className="grid gap-8 p-6 sm:p-9 lg:grid-cols-[1fr_0.9fr] lg:items-center">
                  <div><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700"><Icon className="h-6 w-6" /></div><p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-blue-700">A workspace shaped around your work</p><h3 className="mt-3 font-display text-2xl font-bold text-[#10223c] sm:text-3xl">{name}</h3><p className="mt-3 max-w-xl text-sm leading-7 text-slate-600">{text}</p><a href="/signup" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#10223c] px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-900">Choose this workspace <ArrowRight className="h-4 w-4" /></a></div>
                  <div className="rounded-2xl border border-slate-200 bg-[#f7f9fc] p-5 sm:p-6"><div className="flex items-center justify-between"><span className="text-xs font-bold text-slate-500">WORKSPACE PREVIEW</span><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">Connected</span></div><div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-xl border border-slate-200 bg-white p-4"><span className="text-[11px] text-slate-500">Daily operations</span><strong className="mt-2 block text-sm text-[#10223c]">Organised</strong></div><div className="rounded-xl border border-slate-200 bg-white p-4"><span className="text-[11px] text-slate-500">Business records</span><strong className="mt-2 block text-sm text-[#10223c]">In one place</strong></div><div className="col-span-2 rounded-xl border border-blue-100 bg-white p-4"><div className="flex items-center gap-2 text-xs font-bold text-[#10223c]"><Sparkles className="h-4 w-4 text-blue-700" /> Veltro Business Assistant</div><p className="mt-2 text-xs leading-5 text-slate-600">Get help understanding your {name.toLowerCase()} activity and keeping important work in view.</p></div></div></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-white py-20 sm:py-24">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">Designed for real teams</p>
              <h2 className="mt-4 max-w-xl font-display text-3xl font-bold leading-tight tracking-tight text-[#10223c] sm:text-5xl">The right people. The right access.</h2>
              <p className="mt-5 max-w-xl text-sm leading-7 text-slate-600 sm:text-base">Keep your organisation structured as your team grows. Owners oversee the business, managers coordinate their teams, and staff work with the tools they need for their responsibilities.</p>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6 sm:p-8">
              {[
                ['Owner', 'Organisation oversight and business settings'],
                ['Manager', 'Team coordination and operational access'],
                ['Staff', 'Role-based access to assigned work'],
              ].map(([role, description], index) => (
                <div key={role} className={index ? 'mt-4 flex items-start gap-4 border-t border-slate-200 pt-4' : 'flex items-start gap-4'}>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-700 shadow-sm ring-1 ring-slate-200"><Users className="h-5 w-5" /></div>
                  <div><h3 className="text-sm font-bold text-[#10223c]">{role}</h3><p className="mt-1 text-sm leading-6 text-slate-600">{description}</p></div>
                </div>
              ))}
              <div className="mt-6 flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" /><p className="text-xs leading-5 text-slate-600">Organisation-based access controls help keep each business's workspace and records separate.</p></div>
            </div>
          </div>
        </section>

        <section id="pricing" className="bg-slate-50 py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">Straightforward plans</p>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#10223c] sm:text-5xl">Plans that grow with your business.</h2>
              <p className="mt-5 text-sm leading-7 text-slate-600 sm:text-base">Select a plan based on your team size and the level of operational visibility you need.</p>
              <p className="mt-2 text-xs font-semibold text-teal-700">Every plan starts with a 7-day free trial. No credit card required.</p>
              <div className="mt-7 inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
                <button type="button" onClick={() => setAnnual(false)} className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${!annual ? 'bg-[#10223c] text-white' : 'text-slate-600 hover:bg-slate-100'}`}>Monthly</button>
                <button type="button" onClick={() => setAnnual(true)} className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${annual ? 'bg-[#10223c] text-white' : 'text-slate-600 hover:bg-slate-100'}`}>Yearly <span className="ml-1 text-teal-600">2 months free</span></button>
              </div>
            </div>
            <div className="mt-12 grid items-stretch gap-5 lg:grid-cols-3">
              {plans.map((plan) => (
                <article key={plan.name} className={`relative flex flex-col rounded-3xl border bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-7 ${plan.popular ? 'z-10 border-blue-500 shadow-2xl shadow-blue-900/15 ring-2 ring-blue-100 lg:scale-[1.035]' : 'border-slate-200'}`}>
                  {plan.popular && <div className="absolute -top-3 left-6 rounded-full bg-gradient-to-r from-blue-700 to-teal-600 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-white">Most popular</div>}
                  <h3 className="font-display text-xl font-bold text-[#10223c]">{plan.name}</h3>
                  <p className="mt-2 min-h-10 text-sm leading-6 text-slate-600">{plan.description}</p>
                  <div className="mt-6"><span className="font-display text-4xl font-bold tracking-tight text-[#10223c]">{formatNaira(annual ? plan.annual : plan.monthly)}</span><span className="ml-1 text-xs text-slate-500">/{annual ? 'year' : 'month'}</span></div>
                  <div className="mt-4 flex gap-2 text-xs font-semibold text-slate-600"><span className="rounded-lg bg-slate-100 px-2.5 py-1.5">{plan.businesses}</span><span className="rounded-lg bg-slate-100 px-2.5 py-1.5"><Users className="mr-1 inline h-3.5 w-3.5" />{plan.users}</span><span className="rounded-lg bg-slate-100 px-2.5 py-1.5">{plan.locations}</span></div>
                  <a href={`/signup?plan=${plan.name.toLowerCase()}`} className={`mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition ${plan.popular ? 'bg-blue-700 text-white hover:bg-blue-800' : 'bg-[#10223c] text-white hover:bg-[#1b3557]'}`}>Choose {plan.name} <ArrowRight className="h-4 w-4" /></a>
                  <div className="my-6 border-t border-slate-200" />
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Included features</p>
                  <ul className="mt-4 space-y-3">{plan.features.map((feature) => <li key={feature} className="flex items-start gap-2.5 text-sm text-slate-600"><Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" /><span>{feature}</span></li>)}</ul>
                </article>
              ))}
            </div>
            <div className="mx-auto mt-8 flex max-w-4xl flex-col items-start justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
              <div><p className="text-xs font-bold uppercase tracking-wider text-slate-500">For larger organisations</p><h3 className="mt-1 font-display text-lg font-bold text-[#10223c]">Enterprise · Custom pricing</h3><p className="mt-1 text-sm leading-6 text-slate-600">Tailored user limits, locations, integrations and onboarding for complex operations.</p></div>
              <a href="/signup?plan=enterprise" className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-800 transition hover:border-slate-500 hover:bg-slate-50">Discuss Enterprise <ArrowRight className="h-4 w-4" /></a>
            </div>
          </div>
        </section>


        <section className="bg-white py-20 sm:py-24">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">Good to know</p>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#10223c] sm:text-4xl">A few things you may be wondering.</h2>
              <p className="mt-5 max-w-md text-sm leading-7 text-slate-600">A clear picture of what getting started with Veltro looks like.</p>
            </div>
            <div className="divide-y divide-slate-200 border-y border-slate-200">
              <details className="group py-5" open>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-[#10223c]">Can I use Veltro on my phone? <ChevronRight className="h-4 w-4 shrink-0 transition group-open:rotate-90" /></summary>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">Yes. Veltro is designed to work across desktop and mobile browsers, so you can access your business workspace on the go.</p>
              </details>
              <details className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-[#10223c]">Can I give my team different levels of access? <ChevronRight className="h-4 w-4 shrink-0 transition group-open:rotate-90" /></summary>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">Yes. Veltro supports owner, manager and staff roles, with access shaped around each role's responsibilities.</p>
              </details>
              <details className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-[#10223c]">Which types of businesses can use Veltro? <ChevronRight className="h-4 w-4 shrink-0 transition group-open:rotate-90" /></summary>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">Veltro offers workspaces for retail and general businesses, car dealerships, restaurants, hotels, logistics and distribution teams, and construction and fabrication businesses.</p>
              </details>
              <details className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-[#10223c]">Do I need a card to start? <ChevronRight className="h-4 w-4 shrink-0 transition group-open:rotate-90" /></summary>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">No. You can begin with the 7-day free trial without entering card details.</p>
              </details>
            </div>
          </div>
        </section>
        <section className="bg-white py-20 sm:py-24">
          <div className="mx-auto max-w-5xl rounded-3xl bg-[#10223c] px-6 py-12 text-center text-white shadow-xl shadow-slate-900/10 sm:px-12 sm:py-16">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-300">Make the next move</p>
            <h2 className="mx-auto mt-4 max-w-2xl font-display text-3xl font-bold tracking-tight sm:text-5xl">Bring your business into focus.</h2>
            <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">Bring your team and everyday operations into a workspace built to make business management clearer.</p>
            <a href="/signup" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-[#10223c] transition hover:-translate-y-0.5 hover:bg-blue-50">Get started with Veltro <ArrowRight className="h-4 w-4" /></a>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div><Brand /><p className="mt-3 max-w-xs text-xs leading-5 text-slate-500">Connected business operations for teams that want a clearer view of their work.</p></div>
            <div className="flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-slate-500"><a href="#platform" className="hover:text-slate-900">Platform</a><a href="#capabilities" className="hover:text-slate-900">Capabilities</a><a href="#industries" className="hover:text-slate-900">Industries</a><a href="#pricing" className="hover:text-slate-900">Pricing</a><a href="/login" className="hover:text-slate-900">Log in</a></div>
          </div>
          <div className="mt-7 flex flex-col gap-3 border-t border-slate-100 pt-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between"><span>© {new Date().getFullYear()} Veltro Biz. All rights reserved.</span><span className="font-medium text-slate-500">Powered by Product Pro Hub</span></div>
        </div>
      </footer>
    </div>
  );
}
