import { useState } from 'react';
import { Check } from 'lucide-react';
import { api } from '../lib/api';
import { formatDateTime, formatRwf, ROLE_LABELS, SUBSCRIPTION_PLANS } from '../lib/format';
import type { BillingCycle, SubscriptionTier, WorkspaceSnapshot } from '../types/estate';

interface AdminSubscriptionsSectionProps {
  mode: 'subscriptions' | 'admin';
  workspace: WorkspaceSnapshot;
  onWorkspaceUpdate: (ws: WorkspaceSnapshot) => void;
}

export function AdminSubscriptionsSection({
  mode,
  workspace,
  onWorkspaceUpdate,
}: AdminSubscriptionsSectionProps) {
  const [cycle, setCycle] = useState<BillingCycle>(workspace.company.billingCycle);
  const [saving, setSaving] = useState(false);

  if (mode === 'subscriptions') {
    const canEditPlan = ['super_admin', 'property_owner'].includes(workspace.user.role);

    async function handleSwitchPlan(plan: SubscriptionTier) {
      setSaving(true);
      try {
        const res = await api.updateSubscription(plan, cycle);
        onWorkspaceUpdate(res.workspace);
      } finally {
        setSaving(false);
      }
    }

    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500">Current Organization Subscription</div>
            <div className="text-lg font-bold text-[#0B1F3A] mt-0.5">
              {workspace.company.name} — {SUBSCRIPTION_PLANS[workspace.company.plan].name} Plan (
              {workspace.company.billingCycle})
            </div>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-[#F4F6F9] border border-slate-200 rounded-md">
            <button
              type="button"
              onClick={() => setCycle('monthly')}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm ${
                cycle === 'monthly' ? 'bg-[#0B1F3A] text-white' : 'text-slate-600'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setCycle('annual')}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm ${
                cycle === 'annual' ? 'bg-[#0B1F3A] text-white' : 'text-slate-600'
              }`}
            >
              Annual
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {(['starter', 'professional', 'enterprise'] as SubscriptionTier[]).map((tierKey) => {
            const plan = SUBSCRIPTION_PLANS[tierKey];
            const isCurrent = workspace.company.plan === tierKey && workspace.company.billingCycle === cycle;
            const price = cycle === 'monthly' ? plan.monthlyRwf : plan.annualRwf;
            return (
              <div
                key={tierKey}
                className={`bg-white border rounded-lg p-6 flex flex-col justify-between ${
                  isCurrent ? 'border-[#0B1F3A]' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-lg font-bold text-[#0B1F3A]">{plan.name}</h3>
                    <span className="text-xs font-medium text-[#9A6F08]">{plan.propertyLimit}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{plan.audience}</p>
                  <div className="mt-4 pb-4 border-b border-slate-100">
                    <span className="font-mono tabular-nums text-2xl font-bold text-[#0B1F3A]">
                      {formatRwf(price)}
                    </span>
                    <span className="text-xs text-slate-500"> / {cycle === 'monthly' ? 'mo' : 'yr'}</span>
                    <div className="text-xs text-slate-600 mt-1">{plan.apartmentLimit}</div>
                  </div>
                  <ul className="mt-4 space-y-2">
                    {plan.highlights.map((h) => (
                      <li key={h} className="flex items-center gap-2 text-xs text-slate-700">
                        <Check className="w-3.5 h-3.5 text-[#15803D]" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {canEditPlan && (
                  <button
                    type="button"
                    disabled={saving || isCurrent}
                    onClick={() => handleSwitchPlan(tierKey)}
                    className={`mt-6 w-full py-2 px-4 text-xs font-medium rounded-md transition-colors ${
                      isCurrent
                        ? 'bg-slate-100 text-slate-500 cursor-default'
                        : 'bg-[#0B1F3A] hover:bg-[#132D52] text-white'
                    }`}
                  >
                    {isCurrent ? 'Active Plan' : `Switch to ${plan.name}`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Super Admin Platform Console
  const companies = workspace.companies ?? [];
  const supportRequests = workspace.supportRequests ?? [];
  const auditLogs = workspace.auditLogs ?? [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs text-slate-500">Registered Property Companies</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-[#0B1F3A] mt-1">{companies.length}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs text-slate-500">Active Subscriptions</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-[#15803D] mt-1">
            {companies.filter((c) => c.status === 'active').length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs text-slate-500">Open Support Requests</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-[#9A6F08] mt-1">
            {supportRequests.filter((s) => s.status === 'open').length}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-[#0B1F3A]">Registered Companies &amp; Account Governance</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F4F6F9] text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Company</th>
                <th className="py-3 px-4">Owner</th>
                <th className="py-3 px-4">Subscription</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Governance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {companies.map((c) => (
                <tr key={c.id}>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#0B1F3A]">{c.name}</div>
                    <div className="text-xs text-slate-500">
                      <span className="font-mono">{c.registrationCode}</span> · {c.city}, {c.country}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <div className="font-medium text-[#0B1F3A]">{c.ownerName}</div>
                    <div className="text-slate-500">{c.ownerEmail}</div>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <select
                      aria-label={`Plan for ${c.name}`}
                      value={c.plan}
                      onChange={async (e) => {
                        const res = await api.adminUpdateCompany(c.id, { plan: e.target.value as SubscriptionTier });
                        onWorkspaceUpdate(res.workspace);
                      }}
                      className="px-2 py-1 border border-slate-200 rounded-md bg-white font-medium text-[#0B1F3A]"
                    >
                      <option value="starter">Starter</option>
                      <option value="professional">Professional</option>
                      <option value="enterprise">Enterprise</option>
                    </select>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <span className={c.status === 'active' ? 'text-[#15803D] font-medium' : 'text-[#B91C1C] font-medium'}>
                      {c.status === 'active' ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await api.adminUpdateCompany(c.id, {
                          status: c.status === 'active' ? 'suspended' : 'active',
                        });
                        onWorkspaceUpdate(res.workspace);
                      }}
                      className="px-3 py-1.5 border border-slate-300 hover:bg-slate-50 text-xs font-medium text-[#0B1F3A] rounded-md"
                    >
                      {c.status === 'active' ? 'Suspend' : 'Reactivate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h3 className="text-base font-semibold text-[#0B1F3A] mb-3">Support Requests</h3>
          <div className="divide-y divide-slate-100">
            {supportRequests.map((s) => (
              <div key={s.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-[#0B1F3A]">{s.subject}</div>
                  <div className="text-xs text-slate-500">
                    {s.companyName} · {s.submittedBy}
                  </div>
                </div>
                {s.status === 'open' ? (
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await api.adminResolveSupport(s.id);
                      onWorkspaceUpdate(res.workspace);
                    }}
                    className="px-3 py-1.5 bg-[#0B1F3A] text-white text-xs font-medium rounded-md shrink-0"
                  >
                    Resolve
                  </button>
                ) : (
                  <span className="text-xs text-[#15803D] font-medium">Resolved</span>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h3 className="text-base font-semibold text-[#0B1F3A] mb-3">Security &amp; Operations Audit Trail</h3>
          <div className="divide-y divide-slate-100">
            {auditLogs.slice(0, 8).map((log) => (
              <div key={log.id} className="py-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#0B1F3A]">{log.action}</span>
                  <span className="font-mono text-slate-400">{formatDateTime(log.timestamp)}</span>
                </div>
                <div className="text-slate-500 mt-0.5">
                  {log.actorName} ({ROLE_LABELS[log.actorRole]}) · {log.target}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
