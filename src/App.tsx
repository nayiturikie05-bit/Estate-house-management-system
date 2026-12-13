import { useState } from 'react';
import {
  BarChart3,
  Bell,
  Building2,
  CreditCard,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  ShieldCheck,
  Users,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { AdminSubscriptionsSection } from './components/AdminSubscriptionsSection';
import { AuthLanding } from './components/AuthLanding';
import { OperationsSection } from './components/OperationsSection';
import { OverviewSection } from './components/OverviewSection';
import { PropertiesApartmentsSection } from './components/PropertiesApartmentsSection';
import { ReceiptModal } from './components/ReceiptModal';
import { TenantsFinanceSection } from './components/TenantsFinanceSection';
import { api, setAuthToken } from './lib/api';
import { ROLE_LABELS } from './lib/format';
import type { RentInvoice, UserRole, WorkspaceSnapshot } from './types/estate';

type NavTab =
  | 'overview'
  | 'properties'
  | 'apartments'
  | 'tenants'
  | 'payments'
  | 'maintenance'
  | 'utilities'
  | 'visitors'
  | 'reports'
  | 'communications'
  | 'subscriptions'
  | 'admin';

interface NavItem {
  id: NavTab;
  label: string;
  icon: typeof LayoutDashboard;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'overview',
    label: 'Dashboard',
    icon: LayoutDashboard,
    roles: ['super_admin', 'property_owner', 'estate_manager', 'landlord', 'tenant', 'maintenance_staff', 'security_staff'],
  },
  {
    id: 'properties',
    label: 'Properties',
    icon: Building2,
    roles: ['super_admin', 'property_owner', 'estate_manager', 'landlord', 'maintenance_staff', 'security_staff'],
  },
  {
    id: 'apartments',
    label: 'Apartments',
    icon: Home,
    roles: ['super_admin', 'property_owner', 'estate_manager', 'landlord', 'tenant'],
  },
  {
    id: 'tenants',
    label: 'Tenants',
    icon: Users,
    roles: ['super_admin', 'property_owner', 'estate_manager', 'landlord'],
  },
  {
    id: 'payments',
    label: 'Rent & Payments',
    icon: Receipt,
    roles: ['super_admin', 'property_owner', 'estate_manager', 'landlord', 'tenant'],
  },
  {
    id: 'maintenance',
    label: 'Maintenance',
    icon: Wrench,
    roles: ['super_admin', 'property_owner', 'estate_manager', 'landlord', 'tenant', 'maintenance_staff'],
  },
  {
    id: 'utilities',
    label: 'Utilities',
    icon: Zap,
    roles: ['super_admin', 'property_owner', 'estate_manager', 'tenant', 'maintenance_staff'],
  },
  {
    id: 'visitors',
    label: 'Gate & Visitors',
    icon: ShieldCheck,
    roles: ['super_admin', 'property_owner', 'estate_manager', 'security_staff'],
  },
  {
    id: 'reports',
    label: 'Financial Reports',
    icon: BarChart3,
    roles: ['super_admin', 'property_owner', 'estate_manager', 'landlord'],
  },
  {
    id: 'communications',
    label: 'Notices & Docs',
    icon: Bell,
    roles: ['super_admin', 'property_owner', 'estate_manager', 'landlord', 'tenant', 'maintenance_staff', 'security_staff'],
  },
  {
    id: 'subscriptions',
    label: 'Subscription Plan',
    icon: CreditCard,
    roles: ['super_admin', 'property_owner', 'estate_manager'],
  },
  {
    id: 'admin',
    label: 'Platform Admin',
    icon: ShieldCheck,
    roles: ['super_admin'],
  },
];

export default function App() {
  const [workspace, setWorkspace] = useState<WorkspaceSnapshot | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [receiptInvoice, setReceiptInvoice] = useState<RentInvoice | null>(null);
  const [switchingRole, setSwitchingRole] = useState(false);

  if (!workspace) {
    return (
      <AuthLanding
        onAuthenticated={(ws) => {
          setWorkspace(ws);
          setActiveTab('overview');
        }}
      />
    );
  }

  const allowedNav = NAV_ITEMS.filter((item) => item.roles.includes(workspace.user.role));
  const currentTab: NavTab = allowedNav.some((item) => item.id === activeTab) ? activeTab : 'overview';
  const currentNavLabel = allowedNav.find((item) => item.id === currentTab)?.label ?? 'Dashboard';

  async function handleDemoRoleSwitch(nextRole: UserRole) {
    setSwitchingRole(true);
    try {
      const res = await api.switchDemoRole(nextRole);
      setAuthToken(res.token);
      setWorkspace(res.workspace);
      setActiveTab('overview');
    } finally {
      setSwitchingRole(false);
    }
  }

  function handleLogout() {
    setAuthToken(null);
    setWorkspace(null);
    setReceiptInvoice(null);
    setActiveTab('overview');
  }

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between bg-[#0B1F3A] text-white">
      <div>
        <div className="h-16 px-5 border-b border-white/10 flex items-center justify-between">
          <span className="text-base font-bold tracking-tight whitespace-nowrap">Estate House</span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 text-slate-300 hover:text-white"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-4 border-b border-white/10">
          <div className="text-xs text-[#E8C563] font-medium truncate">{workspace.company.name}</div>
          <div className="text-xs text-slate-300 mt-0.5 truncate">{ROLE_LABELS[workspace.user.role]}</div>
        </div>

        <nav className="px-3 py-4 space-y-1">
          {allowedNav.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-white/15 text-white'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#E8C563]' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-white/10 space-y-3">
        {workspace.isDemo && (
          <div>
            <label htmlFor="demo-switcher" className="block text-[11px] text-slate-400 mb-1">
              Sandbox Role Switcher
            </label>
            <select
              id="demo-switcher"
              disabled={switchingRole}
              value={workspace.user.role}
              onChange={(e) => handleDemoRoleSwitch(e.target.value as UserRole)}
              className="w-full px-2.5 py-1.5 text-xs bg-[#132D52] border border-white/15 text-white rounded-md"
            >
              {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="min-w-0">
            <div className="text-xs font-medium text-white truncate">{workspace.user.name}</div>
            <div className="text-[11px] text-slate-400 truncate">{workspace.user.email}</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="p-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-md transition-colors shrink-0"
            title="Sign Out"
            aria-label="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-[#0B1F3A] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[252px] shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[260px] h-full">{sidebarContent}</div>
          <div className="flex-1 bg-black/40" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-6 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-[#0B1F3A]"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-400 hidden sm:inline">{workspace.company.name}</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-semibold text-[#0B1F3A] truncate">{currentNavLabel}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline text-xs text-slate-500 whitespace-nowrap">
              {ROLE_LABELS[workspace.user.role]}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3.5 py-1.5 border border-slate-300 hover:bg-slate-50 text-xs font-medium text-[#0B1F3A] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Sign Out
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1400px] w-full mx-auto">
          {currentTab === 'overview' && (
            <OverviewSection
              workspace={workspace}
              onNavigate={(tab) => setActiveTab(tab as NavTab)}
              onOpenReceipt={(inv) => setReceiptInvoice(inv)}
              onQuickMaintenanceStatus={async (ticketId, status) => {
                const res = await api.updateMaintenance(ticketId, { status });
                setWorkspace(res.workspace);
              }}
              onQuickCheckoutVisitor={async (visitorId) => {
                const res = await api.checkoutVisitor(visitorId);
                setWorkspace(res.workspace);
              }}
            />
          )}

          {(currentTab === 'properties' || currentTab === 'apartments') && (
            <PropertiesApartmentsSection
              mode={currentTab}
              workspace={workspace}
              onWorkspaceUpdate={setWorkspace}
            />
          )}

          {(currentTab === 'tenants' || currentTab === 'payments' || currentTab === 'reports') && (
            <TenantsFinanceSection
              mode={currentTab}
              workspace={workspace}
              onWorkspaceUpdate={setWorkspace}
              onOpenReceipt={(inv) => setReceiptInvoice(inv)}
            />
          )}

          {(currentTab === 'maintenance' ||
            currentTab === 'utilities' ||
            currentTab === 'visitors' ||
            currentTab === 'communications') && (
            <OperationsSection
              mode={currentTab}
              workspace={workspace}
              onWorkspaceUpdate={setWorkspace}
            />
          )}

          {(currentTab === 'subscriptions' || currentTab === 'admin') && (
            <AdminSubscriptionsSection
              mode={currentTab}
              workspace={workspace}
              onWorkspaceUpdate={setWorkspace}
            />
          )}
        </main>
      </div>

      {receiptInvoice && (
        <ReceiptModal
          invoice={receiptInvoice}
          company={workspace.company}
          tenant={workspace.tenants.find((t) => t.id === receiptInvoice.tenantId)}
          apartment={workspace.apartments.find((a) => a.id === receiptInvoice.apartmentId)}
          property={workspace.properties.find((p) => p.id === receiptInvoice.propertyId)}
          onClose={() => setReceiptInvoice(null)}
        />
      )}
    </div>
  );
}
