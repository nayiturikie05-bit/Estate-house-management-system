export type UserRole =
  | 'super_admin'
  | 'property_owner'
  | 'estate_manager'
  | 'landlord'
  | 'tenant'
  | 'maintenance_staff'
  | 'security_staff';

export type SubscriptionTier = 'starter' | 'professional' | 'enterprise';
export type BillingCycle = 'monthly' | 'annual';

export type OccupancyStatus = 'available' | 'occupied' | 'reserved' | 'under_maintenance';

export type PaymentMethod = 'mtn_momo' | 'airtel_money' | 'bank_transfer' | 'cash_staff';
export type InvoiceStatus = 'paid' | 'pending' | 'overdue' | 'partial';

export type MaintenanceCategory =
  | 'Electricity'
  | 'Plumbing'
  | 'Water supply'
  | 'Roofing'
  | 'Doors and windows'
  | 'Painting'
  | 'Internet'
  | 'Cleaning'
  | 'General repairs';

export type MaintenanceStatus =
  | 'submitted'
  | 'manager_review'
  | 'technician_assigned'
  | 'in_progress'
  | 'work_completed'
  | 'tenant_confirmed';

export type MaintenancePriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Company {
  id: string;
  name: string;
  registrationCode: string;
  country: string;
  city: string;
  ownerName: string;
  ownerEmail: string;
  plan: SubscriptionTier;
  billingCycle: BillingCycle;
  status: 'active' | 'suspended';
  isDemo?: boolean;
  createdAt: string;
}

export interface UserAccount {
  id: string;
  companyId: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  assignedTenantId?: string;
  status: 'active' | 'suspended';
  createdAt: string;
}

export interface Property {
  id: string;
  companyId: string;
  code: string;
  name: string;
  location: string;
  district: string;
  sector: string;
  buildingsCount: number;
  totalFloors: number;
  totalApartments: number;
  ownerName: string;
  managerName: string;
  imageUrl: string;
  createdAt: string;
}

export interface Apartment {
  id: string;
  companyId: string;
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
  imageUrl: string;
}

export interface Tenant {
  id: string;
  companyId: string;
  userId?: string;
  fullName: string;
  phone: string;
  email: string;
  nationalId: string;
  emergencyContact: string;
  apartmentId: string;
  propertyId: string;
  leaseStart: string;
  leaseEnd: string;
  monthlyRentRwf: number;
  depositRwf: number;
  status: 'active' | 'expiring_soon' | 'notice_given' | 'ended';
}

export interface RentInvoice {
  id: string;
  companyId: string;
  invoiceNumber: string;
  receiptNumber?: string;
  tenantId: string;
  apartmentId: string;
  propertyId: string;
  billingMonth: string; // e.g., "2026-12"
  amountDueRwf: number;
  amountPaidRwf: number;
  dueDate: string;
  paidAt?: string;
  status: InvoiceStatus;
  paymentMethod?: PaymentMethod;
  providerReference?: string;
  verifiedByStaff?: string;
  verified: boolean;
}

export interface MaintenanceTicket {
  id: string;
  companyId: string;
  ticketNumber: string;
  propertyId: string;
  apartmentId: string;
  tenantId?: string;
  reportedByName: string;
  category: MaintenanceCategory;
  title: string;
  description: string;
  priority: MaintenancePriority;
  status: MaintenanceStatus;
  assignedTechnician?: string;
  repairCostRwf: number;
  repairNotes?: string;
  photoLabel?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UtilityReading {
  id: string;
  companyId: string;
  propertyId: string;
  apartmentId: string;
  billingMonth: string;
  meterType: 'electricity' | 'water';
  meterNumber: string;
  previousReading: number;
  currentReading: number;
  consumption: number;
  unitLabel: 'kWh' | 'm3';
  amountRwf: number;
  status: 'paid' | 'unpaid';
  recordedAt: string;
}

export interface VisitorRecord {
  id: string;
  companyId: string;
  propertyId: string;
  visitorName: string;
  personVisited: string;
  apartmentNumber: string;
  vehiclePlate: string;
  purpose: string;
  recordType: 'visitor' | 'delivery' | 'incident';
  authorizedBy: string;
  arrivalTime: string;
  departureTime?: string;
  notes?: string;
}

export interface Announcement {
  id: string;
  companyId: string;
  propertyId?: string;
  title: string;
  message: string;
  category: 'General' | 'Rent Reminder' | 'Maintenance' | 'Emergency' | 'Lease Expiry';
  authorName: string;
  authorRole: UserRole;
  createdAt: string;
}

export interface EstateDocument {
  id: string;
  companyId: string;
  propertyId?: string;
  tenantId?: string;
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
  uploadedBy: string;
  uploadedAt: string;
}

export interface SupportRequest {
  id: string;
  companyId: string;
  companyName: string;
  submittedBy: string;
  subject: string;
  status: 'open' | 'resolved';
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  companyId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  target: string;
  timestamp: string;
}

export interface WorkspaceSnapshot {
  user: UserAccount;
  company: Company;
  isDemo: boolean;
  properties: Property[];
  apartments: Apartment[];
  tenants: Tenant[];
  invoices: RentInvoice[];
  maintenance: MaintenanceTicket[];
  utilities: UtilityReading[];
  visitors: VisitorRecord[];
  announcements: Announcement[];
  documents: EstateDocument[];
  companies?: Company[];
  supportRequests?: SupportRequest[];
  auditLogs?: AuditLogEntry[];
}
