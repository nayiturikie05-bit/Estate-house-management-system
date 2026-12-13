import { useState } from 'react';
import { Download, Plus, Receipt, Search, Users, X } from 'lucide-react';
import { api } from '../lib/api';
import {
  downloadCsv,
  formatDate,
  formatRwf,
  INVOICE_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from '../lib/format';
import type { PaymentMethod, RentInvoice, WorkspaceSnapshot } from '../types/estate';

interface TenantsFinanceSectionProps {
  mode: 'tenants' | 'payments' | 'reports';
  workspace: WorkspaceSnapshot;
  onWorkspaceUpdate: (ws: WorkspaceSnapshot) => void;
  onOpenReceipt: (invoice: RentInvoice) => void;
}

export function TenantsFinanceSection({
  mode,
  workspace,
  onWorkspaceUpdate,
  onOpenReceipt,
}: TenantsFinanceSectionProps) {
  const canManage = ['super_admin', 'property_owner', 'estate_manager', 'landlord'].includes(workspace.user.role);
  const isTenant = workspace.user.role === 'tenant';

  const [search, setSearch] = useState('');
  const [invoiceFilter, setInvoiceFilter] = useState<string>('all');
  const [reportPeriod, setReportPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'annual'>('monthly');

  const [showAddTenant, setShowAddTenant] = useState(false);
  const [showAddInvoice, setShowAddInvoice] = useState(false);
  const [payingInvoice, setPayingInvoice] = useState<RentInvoice | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Tenant form
  const availableUnits = workspace.apartments.filter((a) => a.status === 'available' || a.status === 'reserved');
  const [tenName, setTenName] = useState('');
  const [tenPhone, setTenPhone] = useState('+250 788 ');
  const [tenEmail, setTenEmail] = useState('');
  const [tenNid, setTenNid] = useState('');
  const [tenEmergency, setTenEmergency] = useState('');
  const [tenAptId, setTenAptId] = useState(availableUnits[0]?.id ?? workspace.apartments[0]?.id ?? '');
  const [tenStart, setTenStart] = useState('2026-12-01');
  const [tenEnd, setTenEnd] = useState('2027-11-30');
  const [tenRent, setTenRent] = useState(520000);
  const [tenDeposit, setTenDeposit] = useState(520000);

  // Invoice form
  const [invTenantId, setInvTenantId] = useState(workspace.tenants[0]?.id ?? '');
  const [invMonth, setInvMonth] = useState('2026-12');
  const [invAmount, setInvAmount] = useState(550000);
  const [invDueDate, setInvDueDate] = useState('2026-12-15');

  // Payment form
  const [payMethod, setPayMethod] = useState<PaymentMethod>('mtn_momo');
  const [payAmount, setPayAmount] = useState(0);
  const [payReference, setPayReference] = useState('');

  async function handleCreateTenant(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.createTenant({
        fullName: tenName,
        phone: tenPhone,
        email: tenEmail,
        nationalId: tenNid,
        emergencyContact: tenEmergency,
        apartmentId: tenAptId,
        leaseStart: tenStart,
        leaseEnd: tenEnd,
        monthlyRentRwf: tenRent,
        depositRwf: tenDeposit,
      });
      onWorkspaceUpdate(res.workspace);
      setShowAddTenant(false);
      setTenName('');
      setTenEmail('');
      setTenNid('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register tenant');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreateInvoice(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.createInvoice({
        tenantId: invTenantId || workspace.tenants[0]?.id,
        billingMonth: invMonth,
        amountDueRwf: invAmount,
        dueDate: invDueDate,
      });
      onWorkspaceUpdate(res.workspace);
      setShowAddInvoice(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to issue invoice');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payingInvoice) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.recordPayment({
        invoiceId: payingInvoice.id,
        amountRwf: payAmount,
        paymentMethod: payMethod,
        providerReference: payReference,
      });
      onWorkspaceUpdate(res.workspace);
      setPayingInvoice(null);
      setPayReference('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment verification failed');
    } finally {
      setSubmitting(false);
    }
  }

  // TENANTS DIRECTORY VIEW
  if (mode === 'tenants') {
    const filteredTenants = workspace.tenants.filter((t) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        t.fullName.toLowerCase().includes(q) ||
        t.phone.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q)
      );
    });

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tenant name, phone or email..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-md"
            />
          </div>
          {canManage && workspace.apartments.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const defaultUnit = availableUnits[0] ?? workspace.apartments[0];
                setTenAptId(defaultUnit?.id ?? '');
                setTenRent(defaultUnit?.monthlyRentRwf ?? 500000);
                setTenDeposit(defaultUnit?.monthlyRentRwf ?? 500000);
                setShowAddTenant(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F3A] hover:bg-[#132D52] text-white text-xs font-medium rounded-md whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Register Tenant
            </button>
          )}
        </div>

        {error && <div className="px-4 py-2.5 bg-red-50 border border-red-200 text-red-800 text-xs rounded-md">{error}</div>}

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F4F6F9] text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Tenant</th>
                  <th className="py-3 px-4">Apartment</th>
                  <th className="py-3 px-4">Lease Term</th>
                  <th className="py-3 px-4 text-right">Monthly Rent</th>
                  <th className="py-3 px-4 text-right">Deposit Held</th>
                  <th className="py-3 px-4">Lease Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredTenants.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-xs text-slate-500">
                      <Users className="w-6 h-6 text-slate-300 mx-auto mb-2" />
                      No tenant records found.
                    </td>
                  </tr>
                ) : (
                  filteredTenants.map((t) => {
                    const apt = workspace.apartments.find((a) => a.id === t.apartmentId);
                    const prop = workspace.properties.find((p) => p.id === t.propertyId);
                    return (
                      <tr key={t.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#0B1F3A]">{t.fullName}</div>
                          <div className="text-xs text-slate-500">
                            {t.phone} · {t.email || 'No email'}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#0B1F3A]">Unit {apt?.apartmentNumber ?? '—'}</div>
                          <div className="text-xs text-slate-500">{prop?.name ?? ''}</div>
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600">
                          {formatDate(t.leaseStart)} → {formatDate(t.leaseEnd)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0B1F3A]">
                          {formatRwf(t.monthlyRentRwf)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600">
                          {formatRwf(t.depositRwf)}
                        </td>
                        <td className="py-3 px-4 text-xs">
                          {t.status === 'expiring_soon' ? (
                            <span className="font-medium text-[#9A6F08]">Renewal Due Soon</span>
                          ) : (
                            <span className="font-medium text-[#15803D]">Active Lease</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add Tenant Modal */}
        {showAddTenant && (
          <div className="fixed inset-0 z-50 bg-[#0B1F3A]/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <div className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-[#0B1F3A]">Register &amp; Onboard Tenant</h3>
                <button type="button" onClick={() => setShowAddTenant(false)} className="p-1 text-slate-500">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleCreateTenant} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      required
                      value={tenName}
                      onChange={(e) => setTenName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
                    <input
                      type="text"
                      required
                      value={tenPhone}
                      onChange={(e) => setTenPhone(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
                    <input
                      type="email"
                      value={tenEmail}
                      onChange={(e) => setTenEmail(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">National ID / Passport</label>
                    <input
                      type="text"
                      value={tenNid}
                      onChange={(e) => setTenNid(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Assign Apartment</label>
                  <select
                    value={tenAptId}
                    onChange={(e) => {
                      setTenAptId(e.target.value);
                      const found = workspace.apartments.find((a) => a.id === e.target.value);
                      if (found) {
                        setTenRent(found.monthlyRentRwf);
                        setTenDeposit(found.monthlyRentRwf);
                      }
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    {workspace.apartments.map((a) => {
                      const prop = workspace.properties.find((p) => p.id === a.propertyId);
                      return (
                        <option key={a.id} value={a.id}>
                          Unit {a.apartmentNumber} — {prop?.name ?? ''} ({a.status}) · {formatRwf(a.monthlyRentRwf)}
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Lease Start</label>
                    <input
                      type="date"
                      value={tenStart}
                      onChange={(e) => setTenStart(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Lease End</label>
                    <input
                      type="date"
                      value={tenEnd}
                      onChange={(e) => setTenEnd(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Monthly Rent (RWF)</label>
                    <input
                      type="number"
                      min={10000}
                      value={tenRent}
                      onChange={(e) => setTenRent(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Deposit Amount (RWF)</label>
                    <input
                      type="number"
                      min={0}
                      value={tenDeposit}
                      onChange={(e) => setTenDeposit(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Emergency Contact</label>
                  <input
                    type="text"
                    value={tenEmergency}
                    onChange={(e) => setTenEmergency(e.target.value)}
                    placeholder="Name (+250 788 ...)"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div className="pt-3 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddTenant(false)}
                    className="px-4 py-2 border border-slate-300 text-xs font-medium text-slate-700 rounded-md"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-[#0B1F3A] text-white text-xs font-medium rounded-md"
                  >
                    {submitting ? 'Onboarding...' : 'Confirm & Issue First Invoice'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // RENT & PAYMENTS VIEW
  if (mode === 'payments') {
    const filteredInvoices = workspace.invoices.filter((inv) => {
      if (invoiceFilter !== 'all' && inv.status !== invoiceFilter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      const tenant = workspace.tenants.find((t) => t.id === inv.tenantId);
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        (tenant?.fullName.toLowerCase().includes(q) ?? false) ||
        (inv.providerReference?.toLowerCase().includes(q) ?? false)
      );
    });

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative min-w-[220px] flex-1 max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search invoice, tenant, MoMo ref..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-md"
              />
            </div>
            <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-md">
              {(['all', 'paid', 'pending', 'partial', 'overdue'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setInvoiceFilter(st)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                    invoiceFilter === st ? 'bg-[#0B1F3A] text-white' : 'text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  {st === 'all' ? 'All' : st.charAt(0).toUpperCase() + st.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {canManage && workspace.tenants.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const t = workspace.tenants[0];
                setInvTenantId(t?.id ?? '');
                setInvAmount(t?.monthlyRentRwf ?? 500000);
                setShowAddInvoice(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F3A] hover:bg-[#132D52] text-white text-xs font-medium rounded-md whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Issue Rent Invoice
            </button>
          )}
        </div>

        <p className="text-xs text-slate-600 bg-white border border-slate-200 rounded-md px-4 py-2.5">
          Payment Verification Policy: Mobile Money (MTN / Airtel) and Bank Transfers require a verified provider
          transaction reference. Manual screenshots or unverified claims are never marked Paid.
        </p>

        {error && <div className="px-4 py-2.5 bg-red-50 border border-red-200 text-red-800 text-xs rounded-md">{error}</div>}

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F4F6F9] text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Invoice</th>
                  <th className="py-3 px-4">Tenant &amp; Unit</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-right">Amount Due</th>
                  <th className="py-3 px-4 text-right">Paid</th>
                  <th className="py-3 px-4">Verification</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredInvoices.map((inv) => {
                  const t = workspace.tenants.find((x) => x.id === inv.tenantId);
                  const apt = workspace.apartments.find((a) => a.id === inv.apartmentId);
                  const remaining = Math.max(0, inv.amountDueRwf - inv.amountPaidRwf);
                  const statusColor =
                    inv.status === 'paid'
                      ? 'text-[#15803D]'
                      : inv.status === 'overdue'
                        ? 'text-[#B91C1C]'
                        : 'text-[#9A6F08]';
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-mono text-xs font-semibold text-[#0B1F3A]">{inv.invoiceNumber}</div>
                        <div className="text-xs text-slate-500">{inv.billingMonth}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#0B1F3A]">{t?.fullName ?? 'Resident'}</div>
                        <div className="text-xs text-slate-500">Unit {apt?.apartmentNumber ?? '—'}</div>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600">
                        {formatDate(inv.dueDate)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-[#0B1F3A]">
                        {formatRwf(inv.amountDueRwf)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#15803D]">
                        {formatRwf(inv.amountPaidRwf)}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        <div className={`font-medium ${statusColor}`}>{INVOICE_STATUS_LABELS[inv.status]}</div>
                        {inv.providerReference && (
                          <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                            {inv.paymentMethod ? PAYMENT_METHOD_LABELS[inv.paymentMethod] : ''} · {inv.providerReference}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          {remaining > 0 && (canManage || isTenant) && (
                            <button
                              type="button"
                              onClick={() => {
                                setPayingInvoice(inv);
                                setPayAmount(remaining);
                                setPayMethod('mtn_momo');
                                setPayReference('');
                                setError(null);
                              }}
                              className="px-3 py-1.5 bg-[#0B1F3A] hover:bg-[#132D52] text-white text-xs font-medium rounded-md whitespace-nowrap"
                            >
                              {isTenant ? 'Pay Rent' : 'Record Payment'}
                            </button>
                          )}
                          {inv.verified && (
                            <button
                              type="button"
                              onClick={() => onOpenReceipt(inv)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-300 hover:bg-slate-50 text-xs font-medium text-[#0B1F3A] rounded-md whitespace-nowrap"
                            >
                              <Receipt className="w-3.5 h-3.5" />
                              Receipt
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Record / Pay Modal */}
        {payingInvoice && (
          <div className="fixed inset-0 z-50 bg-[#0B1F3A]/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-[#0B1F3A]">Verify &amp; Settle Payment</h3>
                <button type="button" onClick={() => setPayingInvoice(null)} className="p-1 text-slate-500">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleRecordPayment} className="space-y-3.5">
                <div className="p-3 bg-[#F4F6F9] rounded-md text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Invoice</span>
                    <span className="font-mono font-semibold text-[#0B1F3A]">{payingInvoice.invoiceNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Outstanding Balance</span>
                    <span className="font-mono font-semibold text-[#B91C1C]">
                      {formatRwf(payingInvoice.amountDueRwf - payingInvoice.amountPaidRwf)}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Payment Channel</label>
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    <option value="mtn_momo">MTN Mobile Money (Verified Gateway)</option>
                    <option value="airtel_money">Airtel Money (Verified Gateway)</option>
                    <option value="bank_transfer">Bank Transfer (RTGS / EFT)</option>
                    {!isTenant && <option value="cash_staff">Cash Recorded by Authorized Staff</option>}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Amount (RWF)</label>
                  <input
                    type="number"
                    required
                    min={1000}
                    max={payingInvoice.amountDueRwf - payingInvoice.amountPaidRwf}
                    value={payAmount}
                    onChange={(e) => setPayAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
                  />
                </div>

                {payMethod !== 'cash_staff' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Official Transaction Reference
                    </label>
                    <input
                      type="text"
                      required
                      minLength={6}
                      value={payReference}
                      onChange={(e) => setPayReference(e.target.value)}
                      placeholder="e.g. MOMO-RW-9938421 or BK-TXN-8821"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
                    />
                  </div>
                )}

                {error && <div className="text-xs text-red-700">{error}</div>}

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPayingInvoice(null)}
                    className="px-4 py-2 border border-slate-300 text-xs font-medium text-slate-700 rounded-md"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-[#0B1F3A] text-white text-xs font-medium rounded-md"
                  >
                    {submitting ? 'Verifying...' : 'Confirm Verified Payment'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Issue Invoice Modal */}
        {showAddInvoice && (
          <div className="fixed inset-0 z-50 bg-[#0B1F3A]/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-[#0B1F3A]">Issue Monthly Rent Invoice</h3>
                <button type="button" onClick={() => setShowAddInvoice(false)} className="p-1 text-slate-500">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleCreateInvoice} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tenant</label>
                  <select
                    value={invTenantId}
                    onChange={(e) => {
                      setInvTenantId(e.target.value);
                      const found = workspace.tenants.find((t) => t.id === e.target.value);
                      if (found) setInvAmount(found.monthlyRentRwf);
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    {workspace.tenants.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.fullName} ({formatRwf(t.monthlyRentRwf)})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Billing Month</label>
                    <input
                      type="month"
                      value={invMonth}
                      onChange={(e) => setInvMonth(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
                    <input
                      type="date"
                      value={invDueDate}
                      onChange={(e) => setInvDueDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Amount Due (RWF)</label>
                  <input
                    type="number"
                    min={1000}
                    value={invAmount}
                    onChange={(e) => setInvAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
                  />
                </div>
                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddInvoice(false)}
                    className="px-4 py-2 border border-slate-300 text-xs font-medium rounded-md"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className="px-4 py-2 bg-[#0B1F3A] text-white text-xs font-medium rounded-md">
                    {submitting ? 'Issuing...' : 'Issue Invoice'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // FINANCIAL REPORTS & STATEMENTS VIEW
  const rentalCollected = workspace.invoices.reduce((s, i) => s + i.amountPaidRwf, 0);
  const outstandingRent = workspace.invoices.reduce((s, i) => s + Math.max(0, i.amountDueRwf - i.amountPaidRwf), 0);
  const maintenanceCosts = workspace.maintenance.reduce((s, m) => s + m.repairCostRwf, 0);
  const utilityBills = workspace.utilities.reduce((s, u) => s + u.amountRwf, 0);
  const operatingOverhead = Math.round(rentalCollected * 0.08);
  const depositsHeld = workspace.tenants.reduce((s, t) => s + t.depositRwf, 0);
  const netOperatingIncome = rentalCollected - maintenanceCosts - operatingOverhead;

  function handleExportStatement() {
    const rows = workspace.properties.map((p) => {
      const propIncome = workspace.invoices
        .filter((i) => i.propertyId === p.id)
        .reduce((s, i) => s + i.amountPaidRwf, 0);
      const propOutstanding = workspace.invoices
        .filter((i) => i.propertyId === p.id)
        .reduce((s, i) => s + Math.max(0, i.amountDueRwf - i.amountPaidRwf), 0);
      const propMaint = workspace.maintenance
        .filter((m) => m.propertyId === p.id)
        .reduce((s, m) => s + m.repairCostRwf, 0);
      return [p.code, p.name, p.district, propIncome, propOutstanding, propMaint, propIncome - propMaint];
    });
    downloadCsv(
      `estate_financial_statement_${reportPeriod}.csv`,
      ['Property Code', 'Property Name', 'District', 'Collected (RWF)', 'Outstanding (RWF)', 'Maintenance (RWF)', 'Net Operating Income (RWF)'],
      rows,
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-md">
          {(['daily', 'weekly', 'monthly', 'annual'] as const).map((period) => (
            <button
              key={period}
              type="button"
              onClick={() => setReportPeriod(period)}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm capitalize transition-colors ${
                reportPeriod === period ? 'bg-[#0B1F3A] text-white' : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              {period} Report
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleExportStatement}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F3A] hover:bg-[#132D52] text-white text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          Export Statement CSV
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs text-slate-500">Total Rental Income</div>
          <div className="font-mono tabular-nums text-xl font-bold text-[#15803D] mt-1">{formatRwf(rentalCollected)}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs text-slate-500">Outstanding Rent</div>
          <div className="font-mono tabular-nums text-xl font-bold text-[#B91C1C] mt-1">{formatRwf(outstandingRent)}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs text-slate-500">Maintenance &amp; Operating</div>
          <div className="font-mono tabular-nums text-xl font-bold text-[#0B1F3A] mt-1">
            {formatRwf(maintenanceCosts + operatingOverhead)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs text-slate-500">Net Operating Income (NOI)</div>
          <div className="font-mono tabular-nums text-xl font-bold text-[#0B1F3A] mt-1">{formatRwf(netOperatingIncome)}</div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#0B1F3A]">Property-by-Property Financial Statement</h3>
            <p className="text-xs text-slate-500">
              Escrow Deposits Held: <span className="font-mono tabular-nums font-medium text-[#0B1F3A]">{formatRwf(depositsHeld)}</span> · Billed Utilities:{' '}
              <span className="font-mono tabular-nums font-medium text-[#0B1F3A]">{formatRwf(utilityBills)}</span>
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F4F6F9] text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Estate</th>
                <th className="py-3 px-4 text-right">Collected</th>
                <th className="py-3 px-4 text-right">Outstanding</th>
                <th className="py-3 px-4 text-right">Maintenance</th>
                <th className="py-3 px-4 text-right">Net Position</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {workspace.properties.map((p) => {
                const inc = workspace.invoices.filter((i) => i.propertyId === p.id).reduce((s, i) => s + i.amountPaidRwf, 0);
                const out = workspace.invoices
                  .filter((i) => i.propertyId === p.id)
                  .reduce((s, i) => s + Math.max(0, i.amountDueRwf - i.amountPaidRwf), 0);
                const mnt = workspace.maintenance
                  .filter((m) => m.propertyId === p.id)
                  .reduce((s, m) => s + m.repairCostRwf, 0);
                return (
                  <tr key={p.id}>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#0B1F3A]">{p.name}</div>
                      <div className="text-xs text-slate-500 font-mono">{p.code}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#15803D]">{formatRwf(inc)}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#B91C1C]">{formatRwf(out)}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">{formatRwf(mnt)}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0B1F3A]">
                      {formatRwf(inc - mnt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
