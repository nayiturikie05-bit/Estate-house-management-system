import type {
  BillingCycle,
  MaintenanceCategory,
  MaintenancePriority,
  MaintenanceStatus,
  OccupancyStatus,
  PaymentMethod,
  SubscriptionTier,
  UserRole,
  WorkspaceSnapshot,
} from '../types/estate';

// Token kept strictly in JS runtime memory (never localStorage or sessionStorage)
let memoryAuthToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return memoryAuthToken;
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (memoryAuthToken) {
    headers.set('Authorization', `Bearer ${memoryAuthToken}`);
  }
  if (typeof options.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export interface AuthResponse {
  token: string;
  workspace: WorkspaceSnapshot;
}

export const api = {
  authStatus: () =>
    apiRequest<{ superAdminClaimed: boolean; envPasscodeConfigured: boolean }>('/api/auth/status'),

  register: (payload: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    companyName: string;
    city: string;
    country: string;
    role: UserRole;
    plan: SubscriptionTier;
  }) =>
    apiRequest<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (email: string, password: string) =>
    apiRequest<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  claimAdmin: (fullName: string, email: string, password: string) =>
    apiRequest<AuthResponse>('/api/auth/claim-admin', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, password }),
    }),

  launchDemo: (role: UserRole = 'property_owner') =>
    apiRequest<AuthResponse>('/api/auth/demo', {
      method: 'POST',
      body: JSON.stringify({ role }),
    }),

  switchDemoRole: (role: UserRole) =>
    apiRequest<AuthResponse>('/api/auth/demo-role', {
      method: 'POST',
      body: JSON.stringify({ role }),
    }),

  getWorkspace: () => apiRequest<{ workspace: WorkspaceSnapshot }>('/api/workspace'),

  createProperty: (payload: {
    name: string;
    code: string;
    location: string;
    district: string;
    sector: string;
    buildingsCount: number;
    totalFloors: number;
    totalApartments: number;
    ownerName: string;
    managerName: string;
    imageUrl: string;
  }) =>
    apiRequest<{ workspace: WorkspaceSnapshot }>('/api/properties', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createApartment: (payload: {
    propertyId: string;
    buildingName: string;
    apartmentNumber: string;
    floorNumber: number;
    bedrooms: number;
    bathrooms: number;
    sizeSqm: number;
    monthlyRentRwf: number;
    status: OccupancyStatus;
    electricityMeter: string;
    waterMeter: string;
    parkingSlot: string;
  }) =>
    apiRequest<{ workspace: WorkspaceSnapshot }>('/api/apartments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateApartmentStatus: (id: string, status: OccupancyStatus) =>
    apiRequest<{ workspace: WorkspaceSnapshot }>(`/api/apartments/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  createTenant: (payload: {
    fullName: string;
    phone: string;
    email: string;
    nationalId: string;
    emergencyContact: string;
    apartmentId: string;
    leaseStart: string;
    leaseEnd: string;
    monthlyRentRwf: number;
    depositRwf: number;
  }) =>
    apiRequest<{ workspace: WorkspaceSnapshot }>('/api/tenants', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createInvoice: (payload: {
    tenantId: string;
    billingMonth: string;
    amountDueRwf: number;
    dueDate: string;
  }) =>
    apiRequest<{ workspace: WorkspaceSnapshot }>('/api/invoices', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  recordPayment: (payload: {
    invoiceId: string;
    amountRwf: number;
    paymentMethod: PaymentMethod;
    providerReference: string;
  }) =>
    apiRequest<{ workspace: WorkspaceSnapshot }>('/api/payments/record', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createMaintenance: (payload: {
    apartmentId: string;
    category: MaintenanceCategory;
    title: string;
    description: string;
    priority: MaintenancePriority;
    photoLabel?: string;
  }) =>
    apiRequest<{ workspace: WorkspaceSnapshot }>('/api/maintenance', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateMaintenance: (
    id: string,
    payload: {
      status?: MaintenanceStatus;
      assignedTechnician?: string;
      repairCostRwf?: number;
      repairNotes?: string;
      photoLabel?: string;
    },
  ) =>
    apiRequest<{ workspace: WorkspaceSnapshot }>(`/api/maintenance/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  createUtilityReading: (payload: {
    apartmentId: string;
    meterType: 'electricity' | 'water';
    billingMonth: string;
    previousReading: number;
    currentReading: number;
    tariffRwf: number;
  }) =>
    apiRequest<{ workspace: WorkspaceSnapshot }>('/api/utilities', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  markUtilityPaid: (id: string) =>
    apiRequest<{ workspace: WorkspaceSnapshot }>(`/api/utilities/${encodeURIComponent(id)}/pay`, {
      method: 'PATCH',
    }),

  createVisitor: (payload: {
    propertyId: string;
    visitorName: string;
    personVisited: string;
    apartmentNumber: string;
    vehiclePlate: string;
    purpose: string;
    recordType: 'visitor' | 'delivery' | 'incident';
    notes?: string;
  }) =>
    apiRequest<{ workspace: WorkspaceSnapshot }>('/api/visitors', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  checkoutVisitor: (id: string) =>
    apiRequest<{ workspace: WorkspaceSnapshot }>(`/api/visitors/${encodeURIComponent(id)}/checkout`, {
      method: 'PATCH',
    }),

  createAnnouncement: (payload: {
    propertyId?: string;
    title: string;
    message: string;
    category: 'General' | 'Rent Reminder' | 'Maintenance' | 'Emergency' | 'Lease Expiry';
  }) =>
    apiRequest<{ workspace: WorkspaceSnapshot }>('/api/announcements', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createDocument: (payload: {
    title: string;
    docType:
      | 'Rental Agreement'
      | 'Property Ownership'
      | 'Tenant ID'
      | 'Payment Receipt'
      | 'Maintenance Invoice'
      | 'Inspection Report';
    fileName: string;
    fileFormat: 'PDF' | 'IMAGE';
    fileSizeKb: number;
    propertyId?: string;
    tenantId?: string;
  }) =>
    apiRequest<{ workspace: WorkspaceSnapshot }>('/api/documents', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateSubscription: (plan: SubscriptionTier, billingCycle: BillingCycle) =>
    apiRequest<{ workspace: WorkspaceSnapshot }>('/api/company/subscription', {
      method: 'PATCH',
      body: JSON.stringify({ plan, billingCycle }),
    }),

  adminUpdateCompany: (id: string, payload: { status?: 'active' | 'suspended'; plan?: SubscriptionTier }) =>
    apiRequest<{ workspace: WorkspaceSnapshot }>(`/api/admin/companies/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  adminResolveSupport: (id: string) =>
    apiRequest<{ workspace: WorkspaceSnapshot }>(`/api/admin/support/${encodeURIComponent(id)}/resolve`, {
      method: 'PATCH',
    }),
};
