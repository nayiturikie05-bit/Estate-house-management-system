import type {
  InvoiceStatus,
  MaintenanceStatus,
  OccupancyStatus,
  PaymentMethod,
  SubscriptionTier,
  UserRole,
} from '../types/estate';

export function formatRwf(amount: number): string {
  return `${Math.round(amount).toLocaleString('en-US')} RWF`;
}

export function formatDate(isoOrDate: string): string {
  if (!isoOrDate) return '—';
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return isoOrDate;
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Administrator',
  property_owner: 'Property Owner',
  estate_manager: 'Estate Manager',
  landlord: 'Landlord',
  tenant: 'Tenant',
  maintenance_staff: 'Maintenance Staff',
  security_staff: 'Security & Reception',
};

export const OCCUPANCY_LABELS: Record<OccupancyStatus, string> = {
  occupied: 'Occupied',
  available: 'Available',
  reserved: 'Reserved',
  under_maintenance: 'Under Maintenance',
};

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  paid: 'Paid & Verified',
  pending: 'Pending',
  partial: 'Partial',
  overdue: 'Overdue',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  mtn_momo: 'MTN Mobile Money',
  airtel_money: 'Airtel Money',
  bank_transfer: 'Bank Transfer',
  cash_staff: 'Cash (Staff Recorded)',
};

export const MAINTENANCE_STATUS_LABELS: Record<MaintenanceStatus, string> = {
  submitted: 'Submitted',
  manager_review: 'Manager Review',
  technician_assigned: 'Technician Assigned',
  in_progress: 'Repair In Progress',
  work_completed: 'Work Completed',
  tenant_confirmed: 'Tenant Confirmed',
};

export const SUBSCRIPTION_PLANS: Record<
  SubscriptionTier,
  {
    name: string;
    audience: string;
    monthlyRwf: number;
    annualRwf: number;
    propertyLimit: string;
    apartmentLimit: string;
    highlights: string[];
  }
> = {
  starter: {
    name: 'Starter',
    audience: 'For individual landlords with a small portfolio',
    monthlyRwf: 10000,
    annualRwf: 100000,
    propertyLimit: 'Up to 2 Properties',
    apartmentLimit: 'Up to 20 Apartments',
    highlights: ['Tenant & Lease Registry', 'Rent Invoicing & Receipts', 'Maintenance Ticketing'],
  },
  professional: {
    name: 'Professional',
    audience: 'For estate managers and growing residential blocks',
    monthlyRwf: 30000,
    annualRwf: 300000,
    propertyLimit: 'Up to 10 Properties',
    apartmentLimit: 'Up to 150 Apartments',
    highlights: [
      'MTN MoMo & Airtel Verification',
      'Utilities & Visitor Gate Log',
      'Financial & NOI Statements',
    ],
  },
  enterprise: {
    name: 'Enterprise',
    audience: 'For property companies managing multi-estate portfolios',
    monthlyRwf: 75000,
    annualRwf: 750000,
    propertyLimit: 'Unlimited Properties',
    apartmentLimit: 'Unlimited Apartments',
    highlights: [
      '7-Role Granular Access Control',
      'Multi-Building Audit Trails',
      'Custom Exports & Priority Support',
    ],
  },
};

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
