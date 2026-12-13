import { useState } from 'react';
import { FileText, Plus, ShieldCheck, Wrench, X, Zap } from 'lucide-react';
import { api } from '../lib/api';
import { formatDate, formatDateTime, formatRwf, MAINTENANCE_STATUS_LABELS } from '../lib/format';
import type {
  MaintenanceCategory,
  MaintenancePriority,
  MaintenanceStatus,
  MaintenanceTicket,
  WorkspaceSnapshot,
} from '../types/estate';

interface OperationsSectionProps {
  mode: 'maintenance' | 'utilities' | 'visitors' | 'communications';
  workspace: WorkspaceSnapshot;
  onWorkspaceUpdate: (ws: WorkspaceSnapshot) => void;
}

const CATEGORIES: MaintenanceCategory[] = [
  'Electricity',
  'Plumbing',
  'Water supply',
  'Roofing',
  'Doors and windows',
  'Painting',
  'Internet',
  'Cleaning',
  'General repairs',
];

export function OperationsSection({ mode, workspace, onWorkspaceUpdate }: OperationsSectionProps) {
  const role = workspace.user.role;
  const canManage = ['super_admin', 'property_owner', 'estate_manager', 'landlord'].includes(role);
  const isTech = role === 'maintenance_staff';
  const isTenant = role === 'tenant';

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Maintenance state
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [editingTicket, setEditingTicket] = useState<MaintenanceTicket | null>(null);
  const [tAptId, setTAptId] = useState(workspace.apartments[0]?.id ?? '');
  const [tCategory, setTCategory] = useState<MaintenanceCategory>('Plumbing');
  const [tTitle, setTTitle] = useState('');
  const [tDesc, setTDesc] = useState('');
  const [tPriority, setTPriority] = useState<MaintenancePriority>('medium');
  const [tPhoto, setTPhoto] = useState('');

  const [editStatus, setEditStatus] = useState<MaintenanceStatus>('manager_review');
  const [editTech, setEditTech] = useState('Eric Mugisha');
  const [editCost, setEditCost] = useState(0);
  const [editNotes, setEditNotes] = useState('');

  // Utilities state
  const [showAddUtility, setShowAddUtility] = useState(false);
  const [uAptId, setUAptId] = useState(workspace.apartments[0]?.id ?? '');
  const [uType, setUType] = useState<'electricity' | 'water'>('electricity');
  const [uMonth, setUMonth] = useState('2026-12');
  const [uPrev, setUPrev] = useState(1200);
  const [uCurr, setUCurr] = useState(1340);
  const [uTariff, setUTariff] = useState(249);

  // Visitor state
  const [showAddVisitor, setShowAddVisitor] = useState(false);
  const [vPropId, setVPropId] = useState(workspace.properties[0]?.id ?? '');
  const [vName, setVName] = useState('');
  const [vPerson, setVPerson] = useState('');
  const [vApt, setVApt] = useState('');
  const [vPlate, setVPlate] = useState('');
  const [vPurpose, setVPurpose] = useState('Resident visit');
  const [vType, setVType] = useState<'visitor' | 'delivery' | 'incident'>('visitor');

  // Announcements & Documents state
  const [showAddAnn, setShowAddAnn] = useState(false);
  const [annTitle, setAnnTitle] = useState('');
  const [annMsg, setAnnMsg] = useState('');
  const [annCat, setAnnCat] = useState<'General' | 'Rent Reminder' | 'Maintenance' | 'Emergency' | 'Lease Expiry'>('General');

  const [showAddDoc, setShowAddDoc] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState<
    'Rental Agreement' | 'Property Ownership' | 'Tenant ID' | 'Payment Receipt' | 'Maintenance Invoice' | 'Inspection Report'
  >('Rental Agreement');
  const [docFile, setDocFile] = useState('');
  const [docFormat, setDocFormat] = useState<'PDF' | 'IMAGE'>('PDF');

  async function handleCreateTicket(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.createMaintenance({
        apartmentId: tAptId || workspace.apartments[0]?.id,
        category: tCategory,
        title: tTitle,
        description: tDesc,
        priority: tPriority,
        photoLabel: tPhoto || undefined,
      });
      onWorkspaceUpdate(res.workspace);
      setShowNewTicket(false);
      setTTitle('');
      setTDesc('');
      setTPhoto('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit request');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!editingTicket) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.updateMaintenance(editingTicket.id, {
        status: editStatus,
        assignedTechnician: editTech,
        repairCostRwf: editCost,
        repairNotes: editNotes,
      });
      onWorkspaceUpdate(res.workspace);
      setEditingTicket(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update ticket');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmFixed(ticketId: string) {
    try {
      const res = await api.updateMaintenance(ticketId, { status: 'tenant_confirmed' });
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to confirm repair');
    }
  }

  // MAINTENANCE VIEW
  if (mode === 'maintenance') {
    const filtered = workspace.maintenance.filter((m) =>
      statusFilter === 'all' ? true : m.status === statusFilter,
    );

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-slate-200 rounded-md">
            {(
              [
                ['all', 'All'],
                ['submitted', 'Submitted'],
                ['manager_review', 'Review'],
                ['technician_assigned', 'Assigned'],
                ['in_progress', 'In Progress'],
                ['work_completed', 'Completed'],
                ['tenant_confirmed', 'Confirmed'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`px-2.5 py-1 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === key ? 'bg-[#0B1F3A] text-white' : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {workspace.apartments.length > 0 && (canManage || isTenant) && (
            <button
              type="button"
              onClick={() => {
                setTAptId(workspace.apartments[0]?.id ?? '');
                setShowNewTicket(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F3A] hover:bg-[#132D52] text-white text-xs font-medium rounded-md whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Report Maintenance Issue
            </button>
          )}
        </div>

        {error && <div className="px-4 py-2.5 bg-red-50 border border-red-200 text-red-800 text-xs rounded-md">{error}</div>}

        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
          {filtered.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              <Wrench className="w-6 h-6 text-slate-300 mx-auto mb-2" />
              No maintenance tickets in this stage.
            </div>
          ) : (
            filtered.map((m) => {
              const apt = workspace.apartments.find((a) => a.id === m.apartmentId);
              const prop = workspace.properties.find((p) => p.id === m.propertyId);
              return (
                <div key={m.id} className="p-5 flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1 max-w-2xl">
                    <div className="text-xs text-slate-500">
                      <span className="font-mono text-[#0B1F3A] font-semibold">{m.ticketNumber}</span> · {m.category} ·{' '}
                      <span className={m.priority === 'urgent' || m.priority === 'high' ? 'text-[#B91C1C] font-semibold' : ''}>
                        {m.priority.toUpperCase()} PRIORITY
                      </span>{' '}
                      · {formatDate(m.createdAt)}
                    </div>
                    <h4 className="text-base font-semibold text-[#0B1F3A]">{m.title}</h4>
                    <p className="text-xs text-slate-600">{m.description}</p>
                    <div className="text-xs text-slate-500 pt-1">
                      {prop?.name ?? 'Estate'} · Unit {apt?.apartmentNumber ?? '—'} · Reported by {m.reportedByName}
                      {m.assignedTechnician ? ` · Tech: ${m.assignedTechnician}` : ''}
                      {m.repairCostRwf > 0 ? ` · Cost: ${formatRwf(m.repairCostRwf)}` : ''}
                      {m.photoLabel ? ` · Photo: ${m.photoLabel}` : ''}
                    </div>
                    {m.repairNotes && (
                      <div className="text-xs text-[#0B1F3A] bg-[#F4F6F9] px-3 py-1.5 rounded-md mt-2">
                        Technician Note: {m.repairNotes}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <span className="text-xs font-semibold text-[#0B1F3A]">{MAINTENANCE_STATUS_LABELS[m.status]}</span>
                    <div className="flex items-center gap-2">
                      {(canManage || isTech) && m.status !== 'tenant_confirmed' && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTicket(m);
                            setEditStatus(m.status === 'submitted' ? 'technician_assigned' : m.status);
                            setEditTech(m.assignedTechnician ?? 'Eric Mugisha');
                            setEditCost(m.repairCostRwf);
                            setEditNotes(m.repairNotes ?? '');
                          }}
                          className="px-3 py-1.5 bg-[#0B1F3A] text-white text-xs font-medium rounded-md"
                        >
                          Update Workflow
                        </button>
                      )}
                      {isTenant && m.status === 'work_completed' && (
                        <button
                          type="button"
                          onClick={() => handleConfirmFixed(m.id)}
                          className="px-3 py-1.5 bg-[#15803D] text-white text-xs font-medium rounded-md"
                        >
                          Confirm Completed
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* New Ticket Modal */}
        {showNewTicket && (
          <div className="fixed inset-0 z-50 bg-[#0B1F3A]/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <div className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-[#0B1F3A]">Report Apartment Maintenance Issue</h3>
                <button type="button" onClick={() => setShowNewTicket(false)} className="p-1 text-slate-500">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleCreateTicket} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Apartment</label>
                    <select
                      value={tAptId}
                      onChange={(e) => setTAptId(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                    >
                      {workspace.apartments.map((a) => (
                        <option key={a.id} value={a.id}>
                          Unit {a.apartmentNumber} ({a.buildingName})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                    <select
                      value={tCategory}
                      onChange={(e) => setTCategory(e.target.value as MaintenanceCategory)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Issue Summary</label>
                  <input
                    type="text"
                    required
                    value={tTitle}
                    onChange={(e) => setTTitle(e.target.value)}
                    placeholder="e.g. Bathroom water heater switch fault"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
                  <textarea
                    rows={3}
                    value={tDesc}
                    onChange={(e) => setTDesc(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
                    <select
                      value={tPriority}
                      onChange={(e) => setTPriority(e.target.value as MaintenancePriority)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Photo Attachment Name</label>
                    <input
                      type="text"
                      value={tPhoto}
                      onChange={(e) => setTPhoto(e.target.value)}
                      placeholder="issue_photo.jpg"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNewTicket(false)}
                    className="px-4 py-2 border border-slate-300 text-xs font-medium rounded-md"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className="px-4 py-2 bg-[#0B1F3A] text-white text-xs font-medium rounded-md">
                    {submitting ? 'Submitting...' : 'Submit Ticket'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Update Maintenance Workflow Modal */}
        {editingTicket && (
          <div className="fixed inset-0 z-50 bg-[#0B1F3A]/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-[#0B1F3A]">Update {editingTicket.ticketNumber}</h3>
                <button type="button" onClick={() => setEditingTicket(null)} className="p-1 text-slate-500">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleUpdateTicket} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Workflow Stage</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as MaintenanceStatus)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    {!isTech && <option value="manager_review">Manager Review</option>}
                    {!isTech && <option value="technician_assigned">Technician Assigned</option>}
                    <option value="in_progress">Repair In Progress</option>
                    <option value="work_completed">Work Completed</option>
                  </select>
                </div>
                {!isTech && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Assigned Technician</label>
                    <input
                      type="text"
                      value={editTech}
                      onChange={(e) => setEditTech(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Repair Cost (RWF)</label>
                  <input
                    type="number"
                    min={0}
                    value={editCost}
                    onChange={(e) => setEditCost(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Repair Notes</label>
                  <textarea
                    rows={3}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingTicket(null)}
                    className="px-4 py-2 border border-slate-300 text-xs font-medium rounded-md"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className="px-4 py-2 bg-[#0B1F3A] text-white text-xs font-medium rounded-md">
                    {submitting ? 'Saving...' : 'Save Progress'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // UTILITIES VIEW
  if (mode === 'utilities') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs text-slate-600">
            Track monthly REG electricity (kWh) and WASAC water (m³) meter readings per unit.
          </p>
          {(canManage || isTech) && workspace.apartments.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAddUtility(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F3A] text-white text-xs font-medium rounded-md whitespace-nowrap shrink-0"
            >
              <Zap className="w-4 h-4" />
              Record Meter Reading
            </button>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F4F6F9] text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Apartment &amp; Meter</th>
                  <th className="py-3 px-4">Month</th>
                  <th className="py-3 px-4 text-right">Prev → Curr</th>
                  <th className="py-3 px-4 text-right">Consumption</th>
                  <th className="py-3 px-4 text-right">Bill (RWF)</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {workspace.utilities.map((u) => {
                  const apt = workspace.apartments.find((a) => a.id === u.apartmentId);
                  return (
                    <tr key={u.id}>
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#0B1F3A] capitalize">
                          Unit {apt?.apartmentNumber ?? '—'} · {u.meterType}
                        </div>
                        <div className="font-mono text-xs text-slate-500">{u.meterNumber}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600">{u.billingMonth}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600">
                        {u.previousReading} → {u.currentReading}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-[#0B1F3A]">
                        {u.consumption} {u.unitLabel}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0B1F3A]">
                        {formatRwf(u.amountRwf)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {u.status === 'paid' ? (
                          <span className="text-xs font-medium text-[#15803D]">Paid</span>
                        ) : canManage ? (
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await api.markUtilityPaid(u.id);
                              onWorkspaceUpdate(res.workspace);
                            }}
                            className="px-2.5 py-1 bg-[#0B1F3A] text-white text-xs rounded-md"
                          >
                            Mark Paid
                          </button>
                        ) : (
                          <span className="text-xs font-medium text-[#9A6F08]">Unpaid</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {showAddUtility && (
          <div className="fixed inset-0 z-50 bg-[#0B1F3A]/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-[#0B1F3A]">Record Utility Meter Reading</h3>
                <button type="button" onClick={() => setShowAddUtility(false)} className="p-1 text-slate-500">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSubmitting(true);
                  try {
                    const res = await api.createUtilityReading({
                      apartmentId: uAptId || workspace.apartments[0]?.id,
                      meterType: uType,
                      billingMonth: uMonth,
                      previousReading: uPrev,
                      currentReading: uCurr,
                      tariffRwf: uTariff,
                    });
                    onWorkspaceUpdate(res.workspace);
                    setShowAddUtility(false);
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Unable to save reading');
                  } finally {
                    setSubmitting(false);
                  }
                }}
                className="space-y-3"
              >
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Apartment</label>
                  <select
                    value={uAptId}
                    onChange={(e) => setUAptId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    {workspace.apartments.map((a) => (
                      <option key={a.id} value={a.id}>
                        Unit {a.apartmentNumber} ({a.buildingName})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Utility</label>
                    <select
                      value={uType}
                      onChange={(e) => {
                        const t = e.target.value as 'electricity' | 'water';
                        setUType(t);
                        setUTariff(t === 'electricity' ? 249 : 900);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                    >
                      <option value="electricity">Electricity (kWh)</option>
                      <option value="water">Water (m³)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Billing Month</label>
                    <input
                      type="month"
                      value={uMonth}
                      onChange={(e) => setUMonth(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Previous</label>
                    <input
                      type="number"
                      value={uPrev}
                      onChange={(e) => setUPrev(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Current</label>
                    <input
                      type="number"
                      value={uCurr}
                      onChange={(e) => setUCurr(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Rate (RWF)</label>
                    <input
                      type="number"
                      value={uTariff}
                      onChange={(e) => setUTariff(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
                    />
                  </div>
                </div>
                <div className="pt-2 flex justify-end gap-2">
                  <button type="button" onClick={() => setShowAddUtility(false)} className="px-4 py-2 border border-slate-300 text-xs rounded-md">
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className="px-4 py-2 bg-[#0B1F3A] text-white text-xs font-medium rounded-md">
                    Save Reading
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // VISITORS & SECURITY VIEW
  if (mode === 'visitors') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <ShieldCheck className="w-4 h-4 text-[#0B1F3A]" />
            <span>Authorized Security &amp; Gatehouse Access Registry</span>
          </div>
          {workspace.properties.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAddVisitor(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B1F3A] text-white text-xs font-medium rounded-md whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Log Visitor / Delivery
            </button>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F4F6F9] text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Visitor / Subject</th>
                  <th className="py-3 px-4">Person &amp; Unit</th>
                  <th className="py-3 px-4">Vehicle / Purpose</th>
                  <th className="py-3 px-4">Arrival</th>
                  <th className="py-3 px-4 text-right">Departure</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {workspace.visitors.map((v) => (
                  <tr key={v.id}>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#0B1F3A]">{v.visitorName}</div>
                      <div className="text-xs text-slate-500 capitalize">
                        {v.recordType} · Auth: {v.authorizedBy}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-[#0B1F3A]">{v.personVisited}</div>
                      <div className="text-xs text-slate-500">Unit {v.apartmentNumber}</div>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <div className="font-mono text-[#0B1F3A]">{v.vehiclePlate}</div>
                      <div className="text-slate-500">{v.purpose}</div>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600">
                      {formatDateTime(v.arrivalTime)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {v.departureTime ? (
                        <span className="font-mono tabular-nums text-xs text-slate-500">
                          {formatDateTime(v.departureTime)}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await api.checkoutVisitor(v.id);
                            onWorkspaceUpdate(res.workspace);
                          }}
                          className="px-3 py-1.5 border border-slate-300 hover:bg-slate-50 text-xs font-medium text-[#0B1F3A] rounded-md"
                        >
                          Check Out
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {showAddVisitor && (
          <div className="fixed inset-0 z-50 bg-[#0B1F3A]/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-[#0B1F3A]">Register Gate Entry</h3>
                <button type="button" onClick={() => setShowAddVisitor(false)} className="p-1 text-slate-500">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSubmitting(true);
                  try {
                    const res = await api.createVisitor({
                      propertyId: vPropId || workspace.properties[0]?.id,
                      visitorName: vName,
                      personVisited: vPerson,
                      apartmentNumber: vApt,
                      vehiclePlate: vPlate,
                      purpose: vPurpose,
                      recordType: vType,
                    });
                    onWorkspaceUpdate(res.workspace);
                    setShowAddVisitor(false);
                    setVName('');
                    setVPlate('');
                  } finally {
                    setSubmitting(false);
                  }
                }}
                className="space-y-3"
              >
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Property</label>
                    <select
                      value={vPropId}
                      onChange={(e) => setVPropId(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                    >
                      {workspace.properties.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Entry Type</label>
                    <select
                      value={vType}
                      onChange={(e) => setVType(e.target.value as 'visitor' | 'delivery' | 'incident')}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                    >
                      <option value="visitor">Visitor</option>
                      <option value="delivery">Delivery</option>
                      <option value="incident">Security Incident</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Visitor / Courier Name</label>
                  <input
                    type="text"
                    required
                    value={vName}
                    onChange={(e) => setVName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Resident Visited</label>
                    <input
                      type="text"
                      value={vPerson}
                      onChange={(e) => setVPerson(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Apartment #</label>
                    <input
                      type="text"
                      value={vApt}
                      onChange={(e) => setVApt(e.target.value)}
                      placeholder="A-101"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Vehicle Plate</label>
                    <input
                      type="text"
                      value={vPlate}
                      onChange={(e) => setVPlate(e.target.value)}
                      placeholder="RAF 102 B"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Purpose</label>
                    <input
                      type="text"
                      value={vPurpose}
                      onChange={(e) => setVPurpose(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                    />
                  </div>
                </div>
                <div className="pt-2 flex justify-end gap-2">
                  <button type="button" onClick={() => setShowAddVisitor(false)} className="px-4 py-2 border border-slate-300 text-xs rounded-md">
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className="px-4 py-2 bg-[#0B1F3A] text-white text-xs font-medium rounded-md">
                    Authorize Entry
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // COMMUNICATIONS & DOCUMENTS VIEW
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-[#0B1F3A]">Estate Announcements &amp; Notices</h3>
            <p className="text-xs text-slate-500">Official management broadcasts (no unrestricted public chat)</p>
          </div>
          {canManage && (
            <button
              type="button"
              onClick={() => setShowAddAnn(true)}
              className="px-3 py-1.5 bg-[#0B1F3A] text-white text-xs font-medium rounded-md"
            >
              Publish Notice
            </button>
          )}
        </div>

        <div className="divide-y divide-slate-100">
          {workspace.announcements.map((ann) => (
            <div key={ann.id} className="py-3.5">
              <div className="text-xs text-[#9A6F08] font-medium">
                {ann.category} · {formatDate(ann.createdAt)} · {ann.authorName}
              </div>
              <div className="text-sm font-semibold text-[#0B1F3A] mt-0.5">{ann.title}</div>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{ann.message}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-[#0B1F3A]">Document Vault</h3>
            <p className="text-xs text-slate-500">Leases, property deeds, inspection reports, and receipts</p>
          </div>
          {canManage && (
            <button
              type="button"
              onClick={() => setShowAddDoc(true)}
              className="px-3 py-1.5 bg-[#0B1F3A] text-white text-xs font-medium rounded-md"
            >
              Register Document
            </button>
          )}
        </div>

        <div className="divide-y divide-slate-100">
          {workspace.documents.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No documents shared for your role yet.</p>
          ) : (
            workspace.documents.map((doc) => (
              <div key={doc.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <FileText className="w-4 h-4 text-[#0B1F3A] mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#0B1F3A] truncate">{doc.title}</div>
                    <div className="text-xs text-slate-500">
                      {doc.docType} · <span className="font-mono">{doc.fileName}</span> · {doc.fileSizeKb} KB
                    </div>
                  </div>
                </div>
                <span className="font-mono text-xs text-slate-600 shrink-0">{doc.fileFormat}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {showAddAnn && (
        <div className="fixed inset-0 z-50 bg-[#0B1F3A]/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#0B1F3A]">Publish Estate Announcement</h3>
              <button type="button" onClick={() => setShowAddAnn(false)} className="p-1 text-slate-500">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSubmitting(true);
                try {
                  const res = await api.createAnnouncement({ title: annTitle, message: annMsg, category: annCat });
                  onWorkspaceUpdate(res.workspace);
                  setShowAddAnn(false);
                  setAnnTitle('');
                  setAnnMsg('');
                } finally {
                  setSubmitting(false);
                }
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                <select
                  value={annCat}
                  onChange={(e) => setAnnCat(e.target.value as typeof annCat)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                >
                  <option value="General">General</option>
                  <option value="Rent Reminder">Rent Reminder</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Emergency">Emergency</option>
                  <option value="Lease Expiry">Lease Expiry</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Subject</label>
                <input
                  type="text"
                  required
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Message</label>
                <textarea
                  rows={4}
                  required
                  value={annMsg}
                  onChange={(e) => setAnnMsg(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddAnn(false)} className="px-4 py-2 border border-slate-300 text-xs rounded-md">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="px-4 py-2 bg-[#0B1F3A] text-white text-xs font-medium rounded-md">
                  Publish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddDoc && (
        <div className="fixed inset-0 z-50 bg-[#0B1F3A]/50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#0B1F3A]">Register Property / Lease Document</h3>
              <button type="button" onClick={() => setShowAddDoc(false)} className="p-1 text-slate-500">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSubmitting(true);
                try {
                  const res = await api.createDocument({
                    title: docTitle,
                    docType,
                    fileName: docFile,
                    fileFormat: docFormat,
                    fileSizeKb: 380,
                  });
                  onWorkspaceUpdate(res.workspace);
                  setShowAddDoc(false);
                  setDocTitle('');
                  setDocFile('');
                } finally {
                  setSubmitting(false);
                }
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Document Title</label>
                <input
                  type="text"
                  required
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Document Type</label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value as typeof docType)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    <option value="Rental Agreement">Rental Agreement</option>
                    <option value="Property Ownership">Property Ownership</option>
                    <option value="Tenant ID">Tenant ID</option>
                    <option value="Payment Receipt">Payment Receipt</option>
                    <option value="Maintenance Invoice">Maintenance Invoice</option>
                    <option value="Inspection Report">Inspection Report</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Format</label>
                  <select
                    value={docFormat}
                    onChange={(e) => setDocFormat(e.target.value as 'PDF' | 'IMAGE')}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
                  >
                    <option value="PDF">PDF</option>
                    <option value="IMAGE">Image (JPG/PNG)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">File Name</label>
                <input
                  type="text"
                  required
                  value={docFile}
                  onChange={(e) => setDocFile(e.target.value)}
                  placeholder="lease_unit_b302.pdf"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddDoc(false)} className="px-4 py-2 border border-slate-300 text-xs rounded-md">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="px-4 py-2 bg-[#0B1F3A] text-white text-xs font-medium rounded-md">
                  Save Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
