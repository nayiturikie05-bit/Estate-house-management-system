import { useEffect, useState } from 'react';
import { ArrowRight, Building2, Check, KeyRound, ShieldCheck, Users } from 'lucide-react';
import { api, setAuthToken } from '../lib/api';
import { formatRwf, ROLE_LABELS, SUBSCRIPTION_PLANS } from '../lib/format';
import type { BillingCycle, SubscriptionTier, UserRole, WorkspaceSnapshot } from '../types/estate';

interface AuthLandingProps {
  onAuthenticated: (workspace: WorkspaceSnapshot) => void;
}

const DEMO_ROLES: { role: UserRole; summary: string }[] = [
  { role: 'property_owner', summary: 'Portfolio overview, properties, buildings, NOI' },
  { role: 'estate_manager', summary: 'Tenants, apartments, rent verification, maintenance' },
  { role: 'landlord', summary: 'Owned apartments, rental income, lease monitoring' },
  { role: 'tenant', summary: 'Own unit, rent balance, MoMo/Airtel pay, repairs' },
  { role: 'maintenance_staff', summary: 'Assigned repairs, costs, technician completion' },
  { role: 'security_staff', summary: 'Visitor gate registry, vehicle plates, deliveries' },
  { role: 'super_admin', summary: 'Platform companies, subscriptions, support & audit' },
];

export function AuthLanding({ onAuthenticated }: AuthLandingProps) {
  const [authTab, setAuthTab] = useState<'demo' | 'login' | 'register' | 'admin'>('demo');
  const [selectedDemoRole, setSelectedDemoRole] = useState<UserRole>('property_owner');
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [superAdminClaimed, setSuperAdminClaimed] = useState(false);

  // Login form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('+250 788 ');
  const [regPassword, setRegPassword] = useState('');
  const [regCompany, setRegCompany] = useState('');
  const [regCity, setRegCity] = useState('Kigali');
  const [regRole, setRegRole] = useState<UserRole>('property_owner');
  const [regPlan, setRegPlan] = useState<SubscriptionTier>('professional');

  // Claim Admin form
  const [adminName, setAdminName] = useState('Nayituriki Emmanuel');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .authStatus()
      .then((res) => setSuperAdminClaimed(res.superAdminClaimed))
      .catch(() => {});
  }, []);

  async function handleDemoLaunch() {
    setError(null);
    setLoading(true);
    try {
      const res = await api.launchDemo(selectedDemoRole);
      setAuthToken(res.token);
      onAuthenticated(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to launch demo workspace');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.login(loginEmail, loginPassword);
      setAuthToken(res.token);
      onAuthenticated(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.register({
        fullName: regName,
        email: regEmail,
        phone: regPhone,
        password: regPassword,
        companyName: regCompany,
        city: regCity,
        country: 'Rwanda',
        role: regRole,
        plan: regPlan,
      });
      setAuthToken(res.token);
      onAuthenticated(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleClaimAdmin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.claimAdmin(adminName, adminEmail, adminPassword);
      setAuthToken(res.token);
      onAuthenticated(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Admin setup failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-[#0B1F3A] flex flex-col">
      {/* Top Bar Contract: 3 zones, single-line controls, no taglines or extra widgets in brand zone */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a href="#top" className="text-lg font-bold tracking-tight text-[#0B1F3A] whitespace-nowrap shrink-0">
            Estate House
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#workspace-access" className="hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0">
              Platform
            </a>
            <a href="#modules" className="hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0">
              Modules
            </a>
            <a href="#pricing" className="hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0">
              Pricing
            </a>
            <a href="#security" className="hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0">
              Security
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setAuthTab('login');
                document.getElementById('workspace-access')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-4 py-2 text-xs font-medium bg-[#0B1F3A] hover:bg-[#132D52] text-white rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          </div>
        </div>
      </header>

      {/* Split Hero & Workspace Access */}
      <main id="top" className="flex-1">
        <section id="workspace-access" className="max-w-7xl mx-auto px-6 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Column: Brand Narrative + Interactive Workspace Auth */}
            <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
              <div>
                <p className="text-xs font-semibold text-[#9A6F08] tracking-wide mb-2">
                  Smart Property Management · Simplified Living
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-[#0B1F3A] leading-[1.12] [text-wrap:balance]">
                  Centralized Operations for Residential Estates and Apartment Buildings
                </h1>
                <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                  Manage multi-building estates, unit occupancy, tenant leases, verified MTN MoMo and Airtel Money rent
                  collections, maintenance workflows, utilities, and financial statements from one multi-tenant platform.
                </p>
              </div>

              {/* Auth / Demo Launcher Surface */}
              <div className="bg-white border border-slate-200 rounded-lg p-6">
                <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F4F6F9] rounded-md mb-5">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('demo');
                      setError(null);
                    }}
                    className={`flex-1 px-3 py-2 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                      authTab === 'demo' ? 'bg-white text-[#0B1F3A] shadow-xs' : 'text-slate-600 hover:text-[#0B1F3A]'
                    }`}
                  >
                    Interactive Demo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('login');
                      setError(null);
                    }}
                    className={`flex-1 px-3 py-2 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                      authTab === 'login' ? 'bg-white text-[#0B1F3A] shadow-xs' : 'text-slate-600 hover:text-[#0B1F3A]'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('register');
                      setError(null);
                    }}
                    className={`flex-1 px-3 py-2 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                      authTab === 'register'
                        ? 'bg-white text-[#0B1F3A] shadow-xs'
                        : 'text-slate-600 hover:text-[#0B1F3A]'
                    }`}
                  >
                    Register Company
                  </button>
                  {!superAdminClaimed && (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab('admin');
                        setError(null);
                      }}
                      className={`flex-1 px-3 py-2 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                        authTab === 'admin'
                          ? 'bg-white text-[#0B1F3A] shadow-xs'
                          : 'text-slate-600 hover:text-[#0B1F3A]'
                      }`}
                    >
                      Claim Admin
                    </button>
                  )}
                </div>

                {error && (
                  <div className="mb-4 px-3.5 py-2.5 bg-red-50 border border-red-200 text-red-800 text-xs rounded-md">
                    {error}
                  </div>
                )}

                {authTab === 'demo' && (
                  <div className="space-y-4">
                    <div>
                      <label htmlFor="demo-role-select" className="block text-xs font-medium text-slate-700 mb-1.5">
                        Select Workspace Role to Preview (Kigali Premier Estates Sandbox)
                      </label>
                      <select
                        id="demo-role-select"
                        value={selectedDemoRole}
                        onChange={(e) => setSelectedDemoRole(e.target.value as UserRole)}
                        className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                      >
                        {DEMO_ROLES.map((item) => (
                          <option key={item.role} value={item.role}>
                            {ROLE_LABELS[item.role]} — {item.summary}
                          </option>
                        ))}
                      </select>
                    </div>
                    <p className="text-xs text-slate-500">
                      Launches an isolated sandbox organization with 12 Kigali properties, live apartments, tenant leases,
                      MTN MoMo &amp; Airtel Money receipts, maintenance tickets, and role switching.
                    </p>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleDemoLaunch}
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0B1F3A] hover:bg-[#132D52] disabled:opacity-60 text-white text-sm font-medium rounded-md transition-colors"
                    >
                      {loading ? 'Opening Workspace...' : `Open ${ROLE_LABELS[selectedDemoRole]} Workspace`}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {authTab === 'login' && (
                  <form onSubmit={handleLogin} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Work Email</label>
                      <input
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="you@company.rw"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
                      <input
                        type="password"
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full px-5 py-2.5 bg-[#0B1F3A] hover:bg-[#132D52] disabled:opacity-60 text-white text-sm font-medium rounded-md transition-colors"
                    >
                      {loading ? 'Signing In...' : 'Sign In to Organization'}
                    </button>
                  </form>
                )}

                {authTab === 'register' && (
                  <form onSubmit={handleRegister} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                        <input
                          type="text"
                          required
                          value={regName}
                          onChange={(e) => setRegName(e.target.value)}
                          placeholder="Nayituriki Emmanuel"
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                        <input
                          type="text"
                          required
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Company / Estate Name</label>
                        <input
                          type="text"
                          required
                          value={regCompany}
                          onChange={(e) => setRegCompany(e.target.value)}
                          placeholder="Horizon Properties Ltd"
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
                        <input
                          type="text"
                          required
                          value={regCity}
                          onChange={(e) => setRegCity(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Account Role</label>
                        <select
                          value={regRole}
                          onChange={(e) => setRegRole(e.target.value as UserRole)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                        >
                          <option value="property_owner">Property Owner</option>
                          <option value="estate_manager">Estate Manager</option>
                          <option value="landlord">Landlord</option>
                          <option value="tenant">Tenant</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Subscription Plan</label>
                        <select
                          value={regPlan}
                          onChange={(e) => setRegPlan(e.target.value as SubscriptionTier)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                        >
                          <option value="starter">Starter (10,000 RWF/mo)</option>
                          <option value="professional">Professional (30,000 RWF/mo)</option>
                          <option value="enterprise">Enterprise (75,000 RWF/mo)</option>
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                        <input
                          type="email"
                          required
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="owner@company.rw"
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Password (8+ chars)</label>
                        <input
                          type="password"
                          required
                          minLength={8}
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full px-5 py-2.5 bg-[#0B1F3A] hover:bg-[#132D52] disabled:opacity-60 text-white text-sm font-medium rounded-md transition-colors"
                    >
                      {loading ? 'Creating Organization...' : 'Create Estate Account'}
                    </button>
                  </form>
                )}

                {authTab === 'admin' && !superAdminClaimed && (
                  <form onSubmit={handleClaimAdmin} className="space-y-3">
                    <p className="text-xs text-slate-600">
                      First-run platform setup: claim the Super Administrator account with a secure password (or enter the
                      configured environment admin passcode).
                    </p>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Administrator Name</label>
                      <input
                        type="text"
                        required
                        value={adminName}
                        onChange={(e) => setAdminName(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Administrator Email</label>
                      <input
                        type="email"
                        required
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                        placeholder="admin@estatehouse.rw"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Admin Password / Passcode</label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full px-5 py-2.5 bg-[#0B1F3A] hover:bg-[#132D52] disabled:opacity-60 text-white text-sm font-medium rounded-md transition-colors"
                    >
                      {loading ? 'Claiming Super Admin...' : 'Claim Platform Super Admin'}
                    </button>
                  </form>
                )}
              </div>
            </div>

            {/* Right Column: Stretched Architectural Visual */}
            <div className="lg:col-span-6 relative rounded-lg overflow-hidden border border-slate-200 min-h-[360px]">
              <img
                src="/src/assets/images/estate_hero_aerial_1797118893622.jpg"
                alt="Modern residential apartment estate at twilight"
                referrerPolicy="no-referrer"
                className="w-full h-full lg:h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071426]/85 via-[#071426]/25 to-transparent flex flex-col justify-end p-6 sm:p-8 text-white">
                <p className="text-xs text-[#E8C563] font-medium">Rwanda &amp; International Multi-Estate Architecture</p>
                <h2 className="text-xl sm:text-2xl font-semibold mt-1">
                  Built for Landlords, Estate Managers, Tenants &amp; Site Teams
                </h2>
                <p className="text-xs sm:text-sm text-slate-200 mt-2 max-w-lg">
                  One isolated multi-tenant system connecting property portfolios, verified mobile money payments,
                  technician dispatch, and gatehouse security.
                </p>
              </div>
            </div>
          </div>

          {/* Full-width 4-column Benchmark Portfolio Strip (below hero split) */}
          <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { value: '12', label: 'Properties', detail: 'Multi-building estates' },
              { value: '240', label: 'Apartments', detail: 'Floor & meter tracked' },
              { value: '185', label: 'Tenants', detail: 'Active lease agreements' },
              { value: '8', label: 'Maintenance requests', detail: 'End-to-end work orders' },
            ].map((stat) => (
              <div key={stat.label} className="bg-white border border-slate-200 rounded-lg p-5">
                <div className="font-mono tabular-nums text-3xl font-bold text-[#0B1F3A]">{stat.value}</div>
                <div className="text-sm font-semibold text-[#0B1F3A] mt-1">{stat.label}</div>
                <div className="text-xs text-slate-500 mt-0.5">{stat.detail}</div>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-500 mt-2.5">
            Illustrative Kigali portfolio figures shown above; live figures update automatically inside your workspace.
          </p>
        </section>

        {/* Core Modules Section */}
        <section id="modules" className="bg-white border-y border-slate-200 py-14">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-10">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A] [text-wrap:balance]">
                Complete Residential Property Lifecycle
              </h2>
              <p className="text-sm text-slate-600 mt-2">
                Purpose-built operational modules engineered for Kigali estates, African urban developments, and
                international property managers.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  title: 'Apartments & Estates',
                  meta: 'Buildings · Floors · Meters',
                  desc: 'Track every building, floor, bedroom count, electricity & water meter, parking slot, and occupancy status.',
                  img: '/src/assets/images/estate_kigali_heights_1797118892975.jpg',
                },
                {
                  title: 'Tenants, Rent & Verified Receipts',
                  meta: 'MTN MoMo · Airtel Money · Bank',
                  desc: 'Manage lease dates, security deposits, automated monthly invoices, verified payment references, and printable receipts.',
                  img: '/src/assets/images/apartment_interior_suite_1797118893797.jpg',
                },
                {
                  title: 'Maintenance, Utilities & Gate Security',
                  meta: '6-Stage Workflow · Visitor Log',
                  desc: 'Route repair tickets from tenant submission to confirmation, log REG/WASAC meter readings, and authorize gate visitors.',
                  img: '/src/assets/images/estate_gwiza_courtyard_1797118893459.jpg',
                },
              ].map((card) => (
                <div key={card.title} className="border border-slate-200 rounded-lg overflow-hidden bg-white">
                  <div className="aspect-4/3 bg-slate-100 overflow-hidden">
                    <img
                      src={card.img}
                      alt={card.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5">
                    <p className="text-xs text-[#9A6F08] font-medium">{card.meta}</p>
                    <h3 className="text-base font-semibold text-[#0B1F3A] mt-1">{card.title}</h3>
                    <p className="text-sm text-slate-600 mt-2 leading-relaxed">{card.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Subscription Pricing Section */}
        <section id="pricing" className="max-w-7xl mx-auto px-6 py-14">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1F3A]">Subscription Packages</h2>
              <p className="text-sm text-slate-600 mt-1">
                Proposed SaaS subscription tiers for individual landlords, estate managers, and property companies.
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-md">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                  billingCycle === 'monthly' ? 'bg-[#0B1F3A] text-white' : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                  billingCycle === 'annual' ? 'bg-[#0B1F3A] text-white' : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                Annual (2 Months Free)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(['starter', 'professional', 'enterprise'] as SubscriptionTier[]).map((tierKey) => {
              const plan = SUBSCRIPTION_PLANS[tierKey];
              const price = billingCycle === 'monthly' ? plan.monthlyRwf : plan.annualRwf;
              const isHighlighted = tierKey === 'professional';
              return (
                <div
                  key={tierKey}
                  className={`rounded-lg p-6 flex flex-col justify-between bg-white border ${
                    isHighlighted ? 'border-[#C59B27]' : 'border-slate-200'
                  }`}
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-lg font-bold text-[#0B1F3A]">{plan.name}</h3>
                      <span className="text-xs font-medium text-[#9A6F08]">{plan.propertyLimit}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{plan.audience}</p>
                    <div className="mt-5 pb-5 border-b border-slate-100">
                      <span className="font-mono tabular-nums text-2xl font-bold text-[#0B1F3A]">
                        {formatRwf(price)}
                      </span>
                      <span className="text-xs text-slate-500">
                        {' '}
                        / {billingCycle === 'monthly' ? 'month' : 'year'}
                      </span>
                      <div className="text-xs text-slate-600 mt-1">{plan.apartmentLimit}</div>
                    </div>
                    <ul className="mt-5 space-y-2.5">
                      {plan.highlights.map((feat) => (
                        <li key={feat} className="flex items-center gap-2 text-sm text-slate-700">
                          <Check className="w-4 h-4 text-[#15803D] shrink-0" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setRegPlan(tierKey);
                      setAuthTab('register');
                      document.getElementById('workspace-access')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className={`mt-6 w-full py-2.5 px-4 text-xs font-medium rounded-md transition-colors ${
                      isHighlighted
                        ? 'bg-[#0B1F3A] hover:bg-[#132D52] text-white'
                        : 'border border-slate-300 hover:bg-slate-50 text-[#0B1F3A]'
                    }`}
                  >
                    Select {plan.name}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Security & Governance Section */}
        <section id="security" className="bg-white border-t border-slate-200 py-12">
          <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#0B1F3A] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-[#0B1F3A]">Multi-Tenant Company Isolation</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Each registered property management company operates in an isolated tenant scope enforced on every
                  server endpoint.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Users className="w-5 h-5 text-[#0B1F3A] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-[#0B1F3A]">7-Role Access Control</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Dedicated views and permissions for Super Admin, Owner, Manager, Landlord, Tenant, Maintenance, and
                  Security staff.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <KeyRound className="w-5 h-5 text-[#0B1F3A] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-[#0B1F3A]">Verified Payment Discipline</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Mobile money and bank settlements require official provider transaction references or authorized staff
                  confirmation.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="bg-[#0B1F3A] text-slate-300 py-6">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#E8C563]" />
            <span className="font-medium text-white">Estate House Management System</span>
            <span aria-hidden="true">·</span>
            <span>Smart Property Management, Simplified Living</span>
          </div>
          <div>Project Owner: Nayituriki Emmanuel</div>
        </div>
      </footer>
    </div>
  );
}
