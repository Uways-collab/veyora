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
    users: '2 users',
    locations: '1 location',
    features: ['Inventory and stock tracking', 'Sales and purchase management', 'Supplier and customer records', 'Basic financial records', 'Standard business reports', 'Business intelligence and actionable alerts'],
  },
  {
    name: 'Standard',
    description: 'More control and insight as your business grows.',
    monthly: 24900,
    annual: 249000,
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
];

export function LandingPage() {
  const [annual, setAnnual] = useState(false);
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen overflow-hidden bg-white text-slate-900">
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
              Get started <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </nav>
      </header>

      <main>
        <section id="platform" className="relative isolate overflow-hidden bg-[#f7f9fc]">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_12%_5%,rgba(191,219,254,0.48),transparent_38%),radial-gradient(ellipse_at_92%_38%,rgba(226,232,240,0.9),transparent_40%)]" />
          <div className="mx-auto max-w-7xl px-5 pb-16 pt-16 sm:px-8 sm:pb-20 sm:pt-24 lg:pt-28">
            <div className="mx-auto max-w-4xl text-center">
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm">
                <span className="h-2 w-2 rounded-full bg-blue-600" /> Business management, brought together
              </div>
              <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-[-0.045em] text-[#10223c] sm:text-5xl lg:text-7xl">
                Your whole business.<br className="hidden sm:block" /> <span className="text-blue-700">One clear view.</span>
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
                Veltro connects the work behind your business—from inventory and sales to purchasing, customers, finance and reporting—in one organised workspace.
              </p>
              <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
                <a href="/signup" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#10223c] px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-slate-950/15 transition hover:-translate-y-0.5 hover:bg-[#1b3557]">
                  Create your workspace <ArrowRight className="h-4 w-4" />
                </a>
                <a href="#capabilities" className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50">
                  Explore the platform <ChevronRight className="h-4 w-4" />
                </a>
              </div>
              <p className="mt-4 text-xs font-medium text-slate-500">Start with a 7-day free trial · No credit card required</p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-teal-700" /> Organisation-based access</span>
                <span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-teal-700" /> Built for teams and growing businesses</span>
              </div>
            </div>

            <div className="relative mx-auto mt-14 max-w-6xl sm:mt-16">
              <div className="absolute -inset-5 -z-10 rounded-[2.5rem] bg-blue-200/40 blur-3xl" />
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-[0_30px_90px_-35px_rgba(15,35,65,0.35)] sm:rounded-3xl sm:p-2">
                <img
                  src="https://res.cloudinary.com/wvhlx8ym/image/upload/v1796728997/Screenshot_2026-12-08_122238.png"
                  alt="Veltro Biz desktop dashboard showing the business overview and management interface"
                  className="block h-auto w-full rounded-xl object-contain sm:rounded-2xl"
                  fetchPriority="high"
                />
              </div>
              <div className="absolute -bottom-9 right-3 w-[27%] min-w-[112px] max-w-[210px] overflow-hidden rounded-[1.35rem] border-[5px] border-white bg-white shadow-2xl shadow-slate-900/20 sm:-bottom-12 sm:right-8 sm:rounded-[1.8rem] sm:border-[7px]">
                <img
                  src="https://res.cloudinary.com/wvhlx8ym/image/upload/v1796729173/WhatsApp_Image_2026-12-08_at_12.25.34_PM.jpg"
                  alt="Veltro Biz mobile dashboard displayed on a phone"
                  className="block h-auto w-full object-contain"
                  loading="lazy"
                />
              </div>
              <p className="mt-12 text-center text-[11px] font-medium tracking-wide text-slate-400 sm:mt-16">A look inside Veltro Biz · Desktop and mobile</p>
            </div>
          </div>
        </section>

        <section className="border-y border-slate-200 bg-white py-12">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-7 px-5 sm:px-8 md:grid-cols-4 md:gap-10">
            {[
              ['01', 'Know your stock', 'Follow products and stock movements.'],
              ['02', 'Stay on top of sales', 'Keep orders, payments and customers connected.'],
              ['03', 'Understand performance', 'Use reports to see what is happening.'],
              ['04', 'Coordinate your team', 'Give people access for their role.'],
            ].map(([number, title, text]) => (
              <div key={number}>
                <span className="text-xs font-bold tracking-[0.16em] text-blue-700">{number}</span>
                <h2 className="mt-2 text-sm font-bold text-[#10223c] sm:text-base">{title}</h2>
                <p className="mt-1.5 text-xs leading-5 text-slate-500 sm:text-sm">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="capabilities" className="bg-white py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">The platform</p>
                <h2 className="mt-4 max-w-xl font-display text-3xl font-bold leading-tight tracking-tight text-[#10223c] sm:text-5xl">Less scattered work. More connected operations.</h2>
              </div>
              <p className="max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">Running a business means keeping many moving parts in sync. Veltro brings essential daily workflows together, so information recorded in one part of the business can support decisions in another.</p>
            </div>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {capabilities.map(({ icon: Icon, title, text }) => (
                <article key={title} className="group rounded-2xl border border-slate-200 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-slate-900/[0.06]">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-50 text-blue-700 ring-1 ring-slate-200 transition group-hover:bg-blue-50"><Icon className="h-5 w-5" /></div>
                  <h3 className="mt-5 font-display text-base font-bold text-[#10223c]">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
                </article>
              ))}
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
              <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#10223c] sm:text-5xl">One platform. Workspaces for different industries.</h2>
              <p className="mt-5 text-sm leading-7 text-slate-600 sm:text-base">Choose the business workspace that fits your operation, with tools and navigation shaped around the work your team does.</p>
            </div>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {industries.map(({ icon: Icon, name, text }) => (
                <article key={name} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-900/[0.05]">
                  <Icon className="h-6 w-6 text-blue-700" />
                  <h3 className="mt-5 font-display text-lg font-bold text-[#10223c]">{name}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
                </article>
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
              <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#10223c] sm:text-5xl">Choose the room you need to grow.</h2>
              <p className="mt-5 text-sm leading-7 text-slate-600 sm:text-base">Select a plan based on your team size and the level of operational visibility you need.</p>
              <p className="mt-2 text-xs font-semibold text-teal-700">Every plan starts with a 7-day free trial. No credit card required.</p>
              <div className="mt-7 inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
                <button type="button" onClick={() => setAnnual(false)} className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${!annual ? 'bg-[#10223c] text-white' : 'text-slate-600 hover:bg-slate-100'}`}>Monthly</button>
                <button type="button" onClick={() => setAnnual(true)} className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${annual ? 'bg-[#10223c] text-white' : 'text-slate-600 hover:bg-slate-100'}`}>Yearly <span className="ml-1 text-teal-600">2 months free</span></button>
              </div>
            </div>
            <div className="mt-12 grid items-stretch gap-5 lg:grid-cols-3">
              {plans.map((plan) => (
                <article key={plan.name} className={`relative flex flex-col rounded-2xl border bg-white p-6 shadow-sm sm:p-7 ${plan.popular ? 'border-blue-400 shadow-xl shadow-blue-900/10 ring-1 ring-blue-200' : 'border-slate-200'}`}>
                  {plan.popular && <div className="absolute -top-3 left-6 rounded-full bg-blue-700 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-white">Most popular</div>}
                  <h3 className="font-display text-xl font-bold text-[#10223c]">{plan.name}</h3>
                  <p className="mt-2 min-h-10 text-sm leading-6 text-slate-600">{plan.description}</p>
                  <div className="mt-6"><span className="font-display text-4xl font-bold tracking-tight text-[#10223c]">{formatNaira(annual ? plan.annual : plan.monthly)}</span><span className="ml-1 text-xs text-slate-500">/{annual ? 'year' : 'month'}</span></div>
                  <div className="mt-4 flex gap-2 text-xs font-semibold text-slate-600"><span className="rounded-lg bg-slate-100 px-2.5 py-1.5"><Users className="mr-1 inline h-3.5 w-3.5" />{plan.users}</span><span className="rounded-lg bg-slate-100 px-2.5 py-1.5">{plan.locations}</span></div>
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
                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">Veltro offers workspaces for retail and general businesses, car dealerships, restaurants, hotels, and logistics and distribution teams.</p>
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
            <h2 className="mx-auto mt-4 max-w-2xl font-display text-3xl font-bold tracking-tight sm:text-5xl">Give your business one place to move forward.</h2>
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
          <div className="mt-7 flex flex-col gap-3 border-t border-slate-100 pt-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between"><span>© {new Date().getFullYear()} Veltro. All rights reserved.</span><div className="flex flex-wrap gap-x-5 gap-y-2"><a href="tel:+234812959134" className="hover:text-slate-900">+234 812 959 134</a><a href="mailto:hubproductpro@gmail.com" className="hover:text-slate-900">hubproductpro@gmail.com</a></div></div>
        </div>
      </footer>
    </div>
  );
}
