import { ArrowUpRight, Building2, CheckCircle2, FileText, Home, ShieldAlert, Wrench } from 'lucide-react';
import { OccupancyBreakdownCard, RevenueExpenseChart } from './Charts';
import {
  formatDate,
  formatDateTime,
  formatRwf,
  INVOICE_STATUS_LABELS,
  MAINTENANCE_STATUS_LABELS,
  ROLE_LABELS,
} from '../lib/format';
import type { RentInvoice, WorkspaceSnapshot } from '../types/estate';

interface OverviewSectionProps {
  workspace: WorkspaceSnapshot;
  onNavigate: (tab: string) => void;
  onOpenReceipt: (invoice: RentInvoice) => void;
  onQuickMaintenanceStatus: (ticketId: string, status: 'in_progress' | 'work_completed' | 'tenant_confirmed') => void;
  onQuickCheckoutVisitor: (visitorId: string) => void;
}

export function OverviewSection({
  workspace,
  onNavigate,
  onOpenReceipt,
  onQuickMaintenanceStatus,
  onQuickCheckoutVisitor,
}: OverviewSectionProps) {
  const { user, properties, apartments, tenants, invoices, maintenance, utilities, visitors, announcements } =
    workspace;
  const role = user.role;

  // Tenant-focused portal overview
  if (role === 'tenant') {
    const myTenant = tenants[0];
    const myApartment = apartments[0];
    const myProperty = properties[0];
    const outstandingRwf = invoices.reduce((sum, inv) => sum + Math.max(0, inv.amountDueRwf - inv.amountPaidRwf), 0);
    const openTickets = maintenance.filter((m) => m.status !== 'tenant_confirmed');

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-xs text-slate-500">Current Rent Balance</div>
            <div className="font-mono tabular-nums text-2xl font-bold text-[#0B1F3A] mt-1">
              {formatRwf(outstandingRwf)}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('payments')}
              className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#9A6F08] hover:underline"
            >
              {outstandingRwf > 0 ? 'Pay via MTN MoMo / Airtel Money' : 'View payment history'}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-xs text-slate-500">Assigned Apartment</div>
            <div className="text-xl font-bold text-[#0B1F3A] mt-1">
              {myApartment ? `Unit ${myApartment.apartmentNumber}` : 'Pending Assignment'}
            </div>
            <div className="text-xs text-slate-600 mt-1">
              {myProperty?.name ?? 'Residential Estate'}
              {myApartment ? ` · Floor ${myApartment.floorNumber} · ${myApartment.buildingName}` : ''}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-xs text-slate-500">Active Maintenance Requests</div>
            <div className="font-mono tabular-nums text-2xl font-bold text-[#0B1F3A] mt-1">{openTickets.length}</div>
            <button
              type="button"
              onClick={() => onNavigate('maintenance')}
              className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#0B1F3A] hover:underline"
            >
              Report a new apartment issue
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {myApartment && myTenant && (
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-5 aspect-4/3 lg:aspect-auto bg-slate-100">
              <img
                src={myApartment.imageUrl}
                alt={`Apartment ${myApartment.apartmentNumber}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="lg:col-span-7 p-6 flex flex-col justify-between space-y-4">
              <div>
                <p className="text-xs text-[#9A6F08] font-medium">
                  {myProperty?.name} · {myApartment.buildingName}
                </p>
                <h3 className="text-xl font-bold text-[#0B1F3A] mt-1">
                  Apartment {myApartment.apartmentNumber} · {myApartment.bedrooms} Bed / {myApartment.bathrooms} Bath
                </h3>
                <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <div className="text-slate-500">Monthly Rent</div>
                    <div className="font-mono tabular-nums font-semibold text-[#0B1F3A] mt-0.5">
                      {formatRwf(myTenant.monthlyRentRwf)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Lease Period</div>
                    <div className="font-mono tabular-nums text-[#0B1F3A] mt-0.5">
                      {formatDate(myTenant.leaseStart)} – {formatDate(myTenant.leaseEnd)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Parking Slot</div>
                    <div className="font-mono text-[#0B1F3A] mt-0.5">{myApartment.parkingSlot}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Electricity Meter</div>
                    <div className="font-mono text-[#0B1F3A] mt-0.5">{myApartment.electricityMeter || '—'}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Water Meter</div>
                    <div className="font-mono text-[#0B1F3A] mt-0.5">{myApartment.waterMeter || '—'}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Security Deposit Held</div>
                    <div className="font-mono tabular-nums text-[#0B1F3A] mt-0.5">
                      {formatRwf(myTenant.depositRwf)}
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onNavigate('payments')}
                  className="px-4 py-2 bg-[#0B1F3A] hover:bg-[#132D52] text-white text-xs font-medium rounded-md transition-colors"
                >
                  Manage Rent Payments
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('maintenance')}
                  className="px-4 py-2 border border-slate-300 text-[#0B1F3A] hover:bg-slate-50 text-xs font-medium rounded-md transition-colors"
                >
                  Submit Maintenance Request
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h3 className="text-base font-semibold text-[#0B1F3A] mb-4">Recent Invoices &amp; Receipts</h3>
            {invoices.length === 0 ? (
              <p className="text-xs text-slate-500">No invoices issued yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {invoices.slice(0, 4).map((inv) => (
                  <div key={inv.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                    <div>
                      <div className="font-mono text-xs font-medium text-[#0B1F3A]">{inv.invoiceNumber}</div>
                      <div className="text-xs text-slate-500">
                        {inv.billingMonth} · {INVOICE_STATUS_LABELS[inv.status]}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono tabular-nums font-semibold text-[#0B1F3A]">
                        {formatRwf(inv.amountDueRwf)}
                      </span>
                      {inv.verified && (
                        <button
                          type="button"
                          onClick={() => onOpenReceipt(inv)}
                          className="text-xs font-medium text-[#9A6F08] hover:underline whitespace-nowrap"
                        >
                          Receipt
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h3 className="text-base font-semibold text-[#0B1F3A] mb-4">Estate Announcements &amp; Repair Updates</h3>
            <div className="space-y-4">
              {openTickets
                .filter((t) => t.status === 'work_completed')
                .map((t) => (
                  <div key={t.id} className="p-3 bg-[#FBF6E8] border border-[#E8D59B] rounded-md flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-[#0B1F3A]">
                        Repair Completed: {t.title}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">{t.repairNotes ?? 'Ready for your confirmation.'}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onQuickMaintenanceStatus(t.id, 'tenant_confirmed')}
                      className="px-3 py-1.5 bg-[#0B1F3A] text-white text-xs font-medium rounded-md whitespace-nowrap shrink-0"
                    >
                      Confirm Fixed
                    </button>
                  </div>
                ))}

              {announcements.slice(0, 3).map((ann) => (
                <div key={ann.id} className="pb-3 border-b border-slate-100 last:border-b-0 last:pb-0">
                  <div className="text-xs text-[#9A6F08] font-medium">
                    {ann.category} · {formatDate(ann.createdAt)}
                  </div>
                  <div className="text-sm font-semibold text-[#0B1F3A] mt-0.5">{ann.title}</div>
                  <p className="text-xs text-slate-600 mt-1">{ann.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Maintenance Staff overview
  if (role === 'maintenance_staff') {
    const activeTasks = maintenance.filter((m) => m.status !== 'tenant_confirmed' && m.status !== 'work_completed');
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-xs text-slate-500">Assigned / Active Tickets</div>
            <div className="font-mono tabular-nums text-2xl font-bold text-[#0B1F3A] mt-1">{activeTasks.length}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-xs text-slate-500">In Progress Today</div>
            <div className="font-mono tabular-nums text-2xl font-bold text-[#0B1F3A] mt-1">
              {maintenance.filter((m) => m.status === 'in_progress').length}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-xs text-slate-500">Completed Repairs</div>
            <div className="font-mono tabular-nums text-2xl font-bold text-[#15803D] mt-1">
              {maintenance.filter((m) => m.status === 'work_completed' || m.status === 'tenant_confirmed').length}
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-[#0B1F3A]">Technician Work Queue</h3>
            <button
              type="button"
              onClick={() => onNavigate('maintenance')}
              className="text-xs font-medium text-[#9A6F08] hover:underline"
            >
              Open Full Maintenance Board
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {maintenance.slice(0, 6).map((ticket) => {
              const apt = apartments.find((a) => a.id === ticket.apartmentId);
              const prop = properties.find((p) => p.id === ticket.propertyId);
              return (
                <div key={ticket.id} className="py-3.5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-xs text-slate-500">
                      <span className="font-mono">{ticket.ticketNumber}</span> · {ticket.category} ·{' '}
                      <span className="capitalize font-medium text-[#0B1F3A]">{ticket.priority}</span>
                    </div>
                    <div className="text-sm font-semibold text-[#0B1F3A] mt-0.5">{ticket.title}</div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      {prop?.name ?? 'Estate'} · Unit {apt?.apartmentNumber ?? '—'} ·{' '}
                      {MAINTENANCE_STATUS_LABELS[ticket.status]}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {(ticket.status === 'submitted' ||
                      ticket.status === 'manager_review' ||
                      ticket.status === 'technician_assigned') && (
                      <button
                        type="button"
                        onClick={() => onQuickMaintenanceStatus(ticket.id, 'in_progress')}
                        className="px-3 py-1.5 bg-[#0B1F3A] text-white text-xs font-medium rounded-md whitespace-nowrap"
                      >
                        Start Repair
                      </button>
                    )}
                    {ticket.status === 'in_progress' && (
                      <button
                        type="button"
                        onClick={() => onQuickMaintenanceStatus(ticket.id, 'work_completed')}
                        className="px-3 py-1.5 bg-[#15803D] text-white text-xs font-medium rounded-md whitespace-nowrap"
                      >
                        Mark Completed
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Security & Reception overview
  if (role === 'security_staff') {
    const onPremises = visitors.filter((v) => !v.departureTime);
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-xs text-slate-500">Active Visitors / Vehicles On-Site</div>
            <div className="font-mono tabular-nums text-2xl font-bold text-[#0B1F3A] mt-1">{onPremises.length}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-xs text-slate-500">Total Gate Entries Logged</div>
            <div className="font-mono tabular-nums text-2xl font-bold text-[#0B1F3A] mt-1">{visitors.length}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="text-xs text-slate-500">Estate Properties Monitored</div>
            <div className="font-mono tabular-nums text-2xl font-bold text-[#0B1F3A] mt-1">{properties.length}</div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-[#0B1F3A]">Gatehouse Access Log</h3>
            <button
              type="button"
              onClick={() => onNavigate('visitors')}
              className="px-3.5 py-2 bg-[#0B1F3A] text-white text-xs font-medium rounded-md"
            >
              Register Visitor / Delivery
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {visitors.map((v) => (
              <div key={v.id} className="py-3 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-[#0B1F3A]">{v.visitorName}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Visiting {v.personVisited} · Apt {v.apartmentNumber} · Plate{' '}
                    <span className="font-mono text-[#0B1F3A]">{v.vehiclePlate}</span> · Arrived{' '}
                    {formatDateTime(v.arrivalTime)}
                  </div>
                </div>
                {!v.departureTime ? (
                  <button
                    type="button"
                    onClick={() => onQuickCheckoutVisitor(v.id)}
                    className="px-3 py-1.5 border border-slate-300 hover:bg-slate-50 text-xs font-medium text-[#0B1F3A] rounded-md"
                  >
                    Record Departure
                  </button>
                ) : (
                  <span className="text-xs text-slate-500 font-mono">Out {formatDateTime(v.departureTime)}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Executive Portfolio Overview (Property Owner, Estate Manager, Landlord, Super Admin)
  const totalCollectedRwf = invoices.reduce((s, i) => s + i.amountPaidRwf, 0);
  const totalOutstandingRwf = invoices.reduce((s, i) => s + Math.max(0, i.amountDueRwf - i.amountPaidRwf), 0);
  const maintenanceSpendRwf = maintenance.reduce((s, m) => s + m.repairCostRwf, 0);
  const utilitySpendRwf = utilities.reduce((s, u) => s + u.amountRwf, 0);
  const openMaintenance = maintenance.filter((m) => m.status !== 'tenant_confirmed');
  const occupiedUnits = apartments.filter((a) => a.status === 'occupied').length;
  const availableUnits = apartments.filter((a) => a.status === 'available').length;

  return (
    <div className="space-y-6">
      {/* Primary Portfolio KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('properties')}
          className="text-left bg-white border border-slate-200 hover:border-[#0B1F3A] rounded-lg p-5 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Properties</span>
            <Building2 className="w-4 h-4 text-[#0B1F3A]" />
          </div>
          <div className="font-mono tabular-nums text-3xl font-bold text-[#0B1F3A] mt-2">{properties.length}</div>
          <div className="text-xs text-slate-500 mt-1">
            {properties.reduce((s, p) => s + p.buildingsCount, 0)} buildings registered
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('apartments')}
          className="text-left bg-white border border-slate-200 hover:border-[#0B1F3A] rounded-lg p-5 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Apartments (Tracked / Capacity)</span>
            <Home className="w-4 h-4 text-[#0B1F3A]" />
          </div>
          <div className="font-mono tabular-nums text-3xl font-bold text-[#0B1F3A] mt-2">
            {apartments.length}
            <span className="text-sm font-normal text-slate-400">
              {' '}
              / {properties.reduce((s, p) => s + p.totalApartments, 0)}
            </span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {occupiedUnits} occupied · {availableUnits} available
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('tenants')}
          className="text-left bg-white border border-slate-200 hover:border-[#0B1F3A] rounded-lg p-5 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Tenants</span>
            <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
          </div>
          <div className="font-mono tabular-nums text-3xl font-bold text-[#0B1F3A] mt-2">{tenants.length}</div>
          <div className="text-xs text-slate-500 mt-1">
            {tenants.filter((t) => t.status === 'expiring_soon').length} lease renewals upcoming
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('maintenance')}
          className="text-left bg-white border border-slate-200 hover:border-[#0B1F3A] rounded-lg p-5 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Maintenance Requests</span>
            <Wrench className="w-4 h-4 text-[#9A6F08]" />
          </div>
          <div className="font-mono tabular-nums text-3xl font-bold text-[#0B1F3A] mt-2">
            {openMaintenance.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {maintenance.filter((m) => m.priority === 'urgent' || m.priority === 'high').length} high or urgent priority
          </div>
        </button>
      </div>

      {/* Financial Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs text-slate-500">Verified Rental Revenue</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-[#15803D] mt-1">
            {formatRwf(totalCollectedRwf)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {invoices.filter((i) => i.verified).length} verified payments recorded
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs text-slate-500">Outstanding Rent Balance</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-[#B91C1C] mt-1">
            {formatRwf(totalOutstandingRwf)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {invoices.filter((i) => i.status === 'overdue' || i.status === 'pending' || i.status === 'partial').length}{' '}
            open invoices
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs text-slate-500">Net Operating Income (Period)</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-[#0B1F3A] mt-1">
            {formatRwf(totalCollectedRwf - maintenanceSpendRwf)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            After {formatRwf(maintenanceSpendRwf)} repair expenditure
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">
          <RevenueExpenseChart
            currentRevenue={totalCollectedRwf}
            currentExpenses={maintenanceSpendRwf + utilitySpendRwf}
          />
        </div>
        <div className="lg:col-span-4">
          <OccupancyBreakdownCard apartments={apartments} />
        </div>
      </div>

      {/* Activity Tables Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-[#0B1F3A]">Recent Rent Invoices</h3>
            <button
              type="button"
              onClick={() => onNavigate('payments')}
              className="text-xs font-medium text-[#9A6F08] hover:underline"
            >
              View All Payments
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {invoices.slice(0, 5).map((inv) => {
              const t = tenants.find((item) => item.id === inv.tenantId);
              const apt = apartments.find((a) => a.id === inv.apartmentId);
              return (
                <div key={inv.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-[#0B1F3A]">
                      {t?.fullName ?? 'Tenant'} · Unit {apt?.apartmentNumber ?? '—'}
                    </div>
                    <div className="text-xs text-slate-500">
                      <span className="font-mono">{inv.invoiceNumber}</span> · {INVOICE_STATUS_LABELS[inv.status]}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono tabular-nums text-sm font-semibold text-[#0B1F3A]">
                      {formatRwf(inv.amountDueRwf)}
                    </span>
                    {inv.verified && (
                      <button
                        type="button"
                        onClick={() => onOpenReceipt(inv)}
                        className="text-xs text-[#9A6F08] font-medium hover:underline"
                      >
                        Receipt
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-[#0B1F3A]">Active Maintenance Queue</h3>
            <button
              type="button"
              onClick={() => onNavigate('maintenance')}
              className="text-xs font-medium text-[#9A6F08] hover:underline"
            >
              Manage Maintenance
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {maintenance.slice(0, 5).map((m) => {
              const apt = apartments.find((a) => a.id === m.apartmentId);
              return (
                <div key={m.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#0B1F3A] truncate">{m.title}</div>
                    <div className="text-xs text-slate-500">
                      {m.category} · Unit {apt?.apartmentNumber ?? '—'} · {MAINTENANCE_STATUS_LABELS[m.status]}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-medium capitalize shrink-0 ${
                      m.priority === 'urgent' || m.priority === 'high' ? 'text-[#B91C1C]' : 'text-slate-600'
                    }`}
                  >
                    {m.priority}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Role Context Note */}
      <div className="bg-white border border-slate-200 rounded-lg px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          {role === 'super_admin' ? (
            <ShieldAlert className="w-4 h-4 text-[#0B1F3A]" />
          ) : (
            <FileText className="w-4 h-4 text-[#0B1F3A]" />
          )}
          <span>
            Signed in as <strong className="text-[#0B1F3A]">{user.name}</strong> ({ROLE_LABELS[role]}) ·{' '}
            {workspace.company.name}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('reports')}
          className="font-medium text-[#0B1F3A] hover:underline"
        >
          Generate Monthly Financial Statement →
        </button>
      </div>
    </div>
  );
}
