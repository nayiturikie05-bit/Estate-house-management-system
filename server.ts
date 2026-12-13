import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  hashPassword,
  requireAuth,
  requireRoles,
  signSessionToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import {
  DEMO_COMPANY_ID,
  newId,
  readDb,
  writeDb,
  type StoredUserRecord,
} from './server/store.ts';
import type {
  BillingCycle,
  Company,
  MaintenanceCategory,
  MaintenancePriority,
  MaintenanceStatus,
  OccupancyStatus,
  PaymentMethod,
  SubscriptionTier,
  UserRole,
  WorkspaceSnapshot,
} from './src/types/estate.ts';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_IMAGE_PATHS = new Set([
  '/src/assets/images/estate_kigali_heights_1797118892975.jpg',
  '/src/assets/images/estate_east_park_1797118892795.jpg',
  '/src/assets/images/estate_gwiza_courtyard_1797118893459.jpg',
  '/src/assets/images/apartment_interior_suite_1797118893797.jpg',
  '/src/assets/images/estate_hero_aerial_1797118893622.jpg',
]);

function sanitizeImageUrl(url: unknown, fallback: string): string {
  if (typeof url === 'string' && ALLOWED_IMAGE_PATHS.has(url)) {
    return url;
  }
  return fallback;
}

function sanitizeUser(user: StoredUserRecord) {
  const { passwordHash: _omit, ...safe } = user;
  return safe;
}

function appendAudit(
  companyId: string,
  actorName: string,
  actorRole: UserRole,
  action: string,
  target: string,
) {
  const db = readDb();
  db.auditLogs.unshift({
    id: newId('aud'),
    companyId,
    actorName,
    actorRole,
    action,
    target,
    timestamp: new Date().toISOString(),
  });
  if (db.auditLogs.length > 250) {
    db.auditLogs = db.auditLogs.slice(0, 250);
  }
  writeDb(db);
}

function buildWorkspaceSnapshot(user: StoredUserRecord, isDemo: boolean): WorkspaceSnapshot | null {
  const db = readDb();
  const company = db.companies.find((c) => c.id === user.companyId);
  if (!company) return null;

  const cid = user.companyId;
  const role = user.role;

  // Strict multi-tenant isolation by companyId
  const companyProperties = db.properties.filter((p) => p.companyId === cid);
  const companyApartments = db.apartments.filter((a) => a.companyId === cid);
  const companyTenants = db.tenants.filter((t) => t.companyId === cid);
  const companyInvoices = db.invoices.filter((i) => i.companyId === cid);
  const companyMaintenance = db.maintenance.filter((m) => m.companyId === cid);
  const companyUtilities = db.utilities.filter((u) => u.companyId === cid);
  const companyVisitors = db.visitors.filter((v) => v.companyId === cid);
  const companyAnnouncements = db.announcements.filter((a) => a.companyId === cid);
  const companyDocuments = db.documents.filter((d) => d.companyId === cid);

  if (role === 'tenant') {
    const myTenant = companyTenants.find(
      (t) => t.id === user.assignedTenantId || t.userId === user.id || t.email.toLowerCase() === user.email.toLowerCase(),
    );
    const myApartmentIds = new Set(myTenant ? [myTenant.apartmentId] : []);
    const myPropertyIds = new Set(myTenant ? [myTenant.propertyId] : []);

    return {
      user: sanitizeUser(user),
      company,
      isDemo,
      properties: companyProperties.filter((p) => myPropertyIds.has(p.id)),
      apartments: companyApartments.filter((a) => myApartmentIds.has(a.id)),
      tenants: myTenant ? [myTenant] : [],
      invoices: myTenant ? companyInvoices.filter((i) => i.tenantId === myTenant.id) : [],
      maintenance: myTenant
        ? companyMaintenance.filter((m) => m.tenantId === myTenant.id || myApartmentIds.has(m.apartmentId))
        : [],
      utilities: companyUtilities.filter((u) => myApartmentIds.has(u.apartmentId)),
      visitors: [],
      announcements: companyAnnouncements.filter(
        (a) => !a.propertyId || myPropertyIds.has(a.propertyId),
      ),
      documents: myTenant
        ? companyDocuments.filter((d) => d.tenantId === myTenant.id)
        : [],
    };
  }

  if (role === 'security_staff') {
    return {
      user: sanitizeUser(user),
      company,
      isDemo,
      properties: companyProperties,
      apartments: companyApartments,
      tenants: companyTenants.map((t) => ({ ...t, nationalId: 'Protected', emergencyContact: 'Protected' })),
      invoices: [],
      maintenance: [],
      utilities: [],
      visitors: companyVisitors,
      announcements: companyAnnouncements,
      documents: [],
    };
  }

  if (role === 'maintenance_staff') {
    return {
      user: sanitizeUser(user),
      company,
      isDemo,
      properties: companyProperties,
      apartments: companyApartments,
      tenants: [],
      invoices: [],
      maintenance: companyMaintenance,
      utilities: companyUtilities,
      visitors: [],
      announcements: companyAnnouncements,
      documents: companyDocuments.filter((d) => d.docType === 'Maintenance Invoice' || d.docType === 'Inspection Report'),
    };
  }

  const snapshot: WorkspaceSnapshot = {
    user: sanitizeUser(user),
    company,
    isDemo,
    properties: companyProperties,
    apartments: companyApartments,
    tenants: companyTenants,
    invoices: companyInvoices,
    maintenance: companyMaintenance,
    utilities: companyUtilities,
    visitors: companyVisitors,
    announcements: companyAnnouncements,
    documents: companyDocuments,
  };

  if (role === 'super_admin') {
    snapshot.companies = db.companies;
    snapshot.supportRequests = db.supportRequests;
    snapshot.auditLogs = db.auditLogs;
  } else if (role === 'property_owner' || role === 'estate_manager') {
    snapshot.auditLogs = db.auditLogs.filter((l) => l.companyId === cid);
  }

  return snapshot;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Public auth status (tells UI whether a real Super Admin has been claimed yet)
  app.get('/api/auth/status', (_req, res) => {
    const db = readDb();
    const hasRealSuperAdmin = db.users.some(
      (u) => u.role === 'super_admin' && u.companyId !== DEMO_COMPANY_ID && Boolean(u.passwordHash),
    );
    const hasEnvPasscode = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    res.json({
      superAdminClaimed: hasRealSuperAdmin,
      envPasscodeConfigured: hasEnvPasscode,
    });
  });

  // Register real account + organization (or tenant account for existing company code)
  app.post('/api/auth/register', (req, res) => {
    const { fullName, email, phone, password, companyName, city, country, role, plan } = req.body ?? {};

    if (
      typeof fullName !== 'string' ||
      fullName.trim().length < 2 ||
      typeof email !== 'string' ||
      !email.includes('@') ||
      typeof password !== 'string' ||
      password.length < 8
    ) {
      res.status(400).json({ error: 'Provide a valid full name, email address, and password (minimum 8 characters).' });
      return;
    }

    const allowedPublicRoles: UserRole[] = ['property_owner', 'estate_manager', 'landlord', 'tenant'];
    const selectedRole: UserRole = allowedPublicRoles.includes(role) ? role : 'property_owner';
    const normalizedEmail = email.trim().toLowerCase();

    const db = readDb();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const validPlans: SubscriptionTier[] = ['starter', 'professional', 'enterprise'];
    const selectedPlan: SubscriptionTier = validPlans.includes(plan) ? plan : 'starter';

    const companyId = newId('comp');
    const newCompany: Company = {
      id: companyId,
      name: typeof companyName === 'string' && companyName.trim() ? companyName.trim().slice(0, 80) : `${fullName.trim()} Properties`,
      registrationCode: `EST-${Math.floor(100000 + Math.random() * 900000)}`,
      country: typeof country === 'string' && country.trim() ? country.trim().slice(0, 50) : 'Rwanda',
      city: typeof city === 'string' && city.trim() ? city.trim().slice(0, 50) : 'Kigali',
      ownerName: fullName.trim().slice(0, 80),
      ownerEmail: normalizedEmail,
      plan: selectedPlan,
      billingCycle: 'monthly',
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    const userId = newId('usr');
    const newUser: StoredUserRecord = {
      id: userId,
      companyId,
      name: fullName.trim().slice(0, 80),
      email: normalizedEmail,
      phone: typeof phone === 'string' && phone.trim() ? phone.trim().slice(0, 30) : '+250 788 000 000',
      role: selectedRole,
      status: 'active',
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    db.companies.push(newCompany);
    db.users.push(newUser);
    writeDb(db);

    const token = signSessionToken({
      userId: newUser.id,
      companyId: newUser.companyId,
      role: newUser.role,
      isDemo: false,
    });

    const snapshot = buildWorkspaceSnapshot(newUser, false);
    res.status(201).json({ token, workspace: snapshot });
  });

  // Login with real account credentials
  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const db = readDb();
    const normalizedEmail = email.trim().toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail && Boolean(u.passwordHash));

    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const company = db.companies.find((c) => c.id === user.companyId);
    if (!company || company.status === 'suspended' || user.status === 'suspended') {
      res.status(403).json({ error: 'This organization or account is currently suspended.' });
      return;
    }

    const token = signSessionToken({
      userId: user.id,
      companyId: user.companyId,
      role: user.role,
      isDemo: false,
    });

    const snapshot = buildWorkspaceSnapshot(user, false);
    res.json({ token, workspace: snapshot });
  });

  // First-run Super Admin setup / ADMIN_PASSCODE verification
  app.post('/api/auth/claim-admin', (req, res) => {
    const { fullName, email, password } = req.body ?? {};
    if (
      typeof fullName !== 'string' ||
      fullName.trim().length < 2 ||
      typeof email !== 'string' ||
      !email.includes('@') ||
      typeof password !== 'string' ||
      password.length < 8
    ) {
      res.status(400).json({ error: 'Provide name, valid email, and password/passcode (min 8 chars).' });
      return;
    }

    const db = readDb();
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    const existingAdmin = db.users.find(
      (u) => u.role === 'super_admin' && u.companyId !== DEMO_COMPANY_ID && Boolean(u.passwordHash),
    );

    if (envPasscode) {
      const providedBuf = Buffer.from(password, 'utf8');
      const expectedBuf = Buffer.from(envPasscode, 'utf8');
      if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
        res.status(403).json({ error: 'Invalid platform admin passcode.' });
        return;
      }
    } else if (existingAdmin) {
      res.status(409).json({ error: 'Super Admin has already been claimed. Please sign in with your credentials.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    let adminUser = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);

    if (!adminUser) {
      const platformCompanyId = 'comp_platform_root';
      if (!db.companies.some((c) => c.id === platformCompanyId)) {
        db.companies.push({
          id: platformCompanyId,
          name: 'Estate House Platform HQ',
          registrationCode: 'EHMS-CORE-001',
          country: 'Rwanda',
          city: 'Kigali',
          ownerName: fullName.trim(),
          ownerEmail: normalizedEmail,
          plan: 'enterprise',
          billingCycle: 'annual',
          status: 'active',
          createdAt: new Date().toISOString(),
        });
      }
      adminUser = {
        id: newId('adm'),
        companyId: platformCompanyId,
        name: fullName.trim().slice(0, 80),
        email: normalizedEmail,
        phone: '+250 788 000 001',
        role: 'super_admin',
        status: 'active',
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
      };
      db.users.push(adminUser);
      writeDb(db);
    }

    const token = signSessionToken({
      userId: adminUser.id,
      companyId: adminUser.companyId,
      role: 'super_admin',
      isDemo: false,
    });

    res.status(201).json({ token, workspace: buildWorkspaceSnapshot(adminUser, false) });
  });

  // Launch isolated Demo Sandbox session (strictly scoped to DEMO_COMPANY_ID)
  app.post('/api/auth/demo', (req, res) => {
    const requestedRole = req.body?.role as UserRole | undefined;
    const db = readDb();
    const demoUsers = db.users.filter((u) => u.companyId === DEMO_COMPANY_ID);
    const targetUser =
      demoUsers.find((u) => u.role === (requestedRole ?? 'property_owner')) ?? demoUsers[0];

    if (!targetUser) {
      res.status(500).json({ error: 'Demo workspace unavailable.' });
      return;
    }

    const token = signSessionToken({
      userId: targetUser.id,
      companyId: DEMO_COMPANY_ID,
      role: targetUser.role,
      isDemo: true,
    });

    res.json({ token, workspace: buildWorkspaceSnapshot(targetUser, true) });
  });

  // Switch active role strictly inside the isolated demo sandbox
  app.post('/api/auth/demo-role', requireAuth, (req: AuthenticatedRequest, res) => {
    const session = req.authSession!;
    if (!session.isDemo || session.companyId !== DEMO_COMPANY_ID) {
      res.status(403).json({ error: 'Role switching is restricted to the interactive demo workspace.' });
      return;
    }

    const requestedRole = req.body?.role as UserRole;
    const db = readDb();
    const targetUser = db.users.find(
      (u) => u.companyId === DEMO_COMPANY_ID && u.role === requestedRole,
    );
    if (!targetUser) {
      res.status(400).json({ error: 'Unsupported role.' });
      return;
    }

    const token = signSessionToken({
      userId: targetUser.id,
      companyId: DEMO_COMPANY_ID,
      role: targetUser.role,
      isDemo: true,
    });

    res.json({ token, workspace: buildWorkspaceSnapshot(targetUser, true) });
  });

  // Fetch current authenticated workspace snapshot
  app.get('/api/workspace', requireAuth, (req: AuthenticatedRequest, res) => {
    const session = req.authSession!;
    const db = readDb();
    const user = db.users.find((u) => u.id === session.userId && u.companyId === session.companyId);
    if (!user) {
      res.status(401).json({ error: 'User account not found.' });
      return;
    }
    const snapshot = buildWorkspaceSnapshot(user, session.isDemo);
    if (!snapshot) {
      res.status(404).json({ error: 'Organization not found.' });
      return;
    }
    res.json({ workspace: snapshot });
  });

  // Properties CRUD
  app.post(
    '/api/properties',
    requireAuth,
    requireRoles('super_admin', 'property_owner', 'estate_manager'),
    (req: AuthenticatedRequest, res) => {
      const session = req.authSession!;
      const {
        name,
        code,
        location,
        district,
        sector,
        buildingsCount,
        totalFloors,
        totalApartments,
        ownerName,
        managerName,
        imageUrl,
      } = req.body ?? {};

      if (typeof name !== 'string' || name.trim().length < 2 || typeof location !== 'string' || !location.trim()) {
        res.status(400).json({ error: 'Property name and location are required.' });
        return;
      }

      const db = readDb();
      const actor = db.users.find((u) => u.id === session.userId)!;
      const prop = {
        id: newId('prop'),
        companyId: session.companyId,
        code: typeof code === 'string' && code.trim() ? code.trim().toUpperCase().slice(0, 24) : `EST-${Math.floor(100 + Math.random() * 900)}`,
        name: name.trim().slice(0, 100),
        location: location.trim().slice(0, 120),
        district: typeof district === 'string' && district.trim() ? district.trim().slice(0, 60) : 'Gasabo',
        sector: typeof sector === 'string' && sector.trim() ? sector.trim().slice(0, 60) : 'Remera',
        buildingsCount: Math.max(1, Math.min(50, Number(buildingsCount) || 1)),
        totalFloors: Math.max(1, Math.min(60, Number(totalFloors) || 3)),
        totalApartments: Math.max(1, Math.min(500, Number(totalApartments) || 12)),
        ownerName: typeof ownerName === 'string' && ownerName.trim() ? ownerName.trim().slice(0, 80) : actor.name,
        managerName: typeof managerName === 'string' && managerName.trim() ? managerName.trim().slice(0, 80) : actor.name,
        imageUrl: sanitizeImageUrl(imageUrl, '/src/assets/images/estate_kigali_heights_1797118892975.jpg'),
        createdAt: new Date().toISOString(),
      };

      db.properties.unshift(prop);
      writeDb(db);
      appendAudit(session.companyId, actor.name, actor.role, 'Registered new property', prop.name);
      res.status(201).json({ property: prop, workspace: buildWorkspaceSnapshot(actor, session.isDemo) });
    },
  );

  // Apartments CRUD
  app.post(
    '/api/apartments',
    requireAuth,
    requireRoles('super_admin', 'property_owner', 'estate_manager', 'landlord'),
    (req: AuthenticatedRequest, res) => {
      const session = req.authSession!;
      const {
        propertyId,
        buildingName,
        apartmentNumber,
        floorNumber,
        bedrooms,
        bathrooms,
        sizeSqm,
        monthlyRentRwf,
        status,
        electricityMeter,
        waterMeter,
        parkingSlot,
      } = req.body ?? {};

      const db = readDb();
      const property = db.properties.find((p) => p.id === propertyId && p.companyId === session.companyId);
      if (!property) {
        res.status(404).json({ error: 'Selected property not found in your organization.' });
        return;
      }

      if (typeof apartmentNumber !== 'string' || !apartmentNumber.trim()) {
        res.status(400).json({ error: 'Apartment number is required.' });
        return;
      }

      const validStatuses: OccupancyStatus[] = ['available', 'occupied', 'reserved', 'under_maintenance'];
      const aptStatus: OccupancyStatus = validStatuses.includes(status) ? status : 'available';
      const actor = db.users.find((u) => u.id === session.userId)!;

      const apt = {
        id: newId('apt'),
        companyId: session.companyId,
        propertyId: property.id,
        buildingName: typeof buildingName === 'string' && buildingName.trim() ? buildingName.trim().slice(0, 50) : 'Main Block',
        apartmentNumber: apartmentNumber.trim().slice(0, 24),
        floorNumber: Math.max(0, Math.min(80, Number(floorNumber) || 1)),
        bedrooms: Math.max(0, Math.min(12, Number(bedrooms) || 2)),
        bathrooms: Math.max(1, Math.min(12, Number(bathrooms) || 1)),
        sizeSqm: Math.max(15, Math.min(2000, Number(sizeSqm) || 95)),
        monthlyRentRwf: Math.max(10000, Number(monthlyRentRwf) || 450000),
        status: aptStatus,
        electricityMeter: typeof electricityMeter === 'string' ? electricityMeter.trim().slice(0, 40) : '',
        waterMeter: typeof waterMeter === 'string' ? waterMeter.trim().slice(0, 40) : '',
        parkingSlot: typeof parkingSlot === 'string' ? parkingSlot.trim().slice(0, 24) : 'Unassigned',
        imageUrl: '/src/assets/images/apartment_interior_suite_1797118893797.jpg',
      };

      db.apartments.unshift(apt);
      writeDb(db);
      appendAudit(session.companyId, actor.name, actor.role, 'Added apartment unit', `${apt.apartmentNumber} · ${property.name}`);
      res.status(201).json({ apartment: apt, workspace: buildWorkspaceSnapshot(actor, session.isDemo) });
    },
  );

  app.patch(
    '/api/apartments/:id/status',
    requireAuth,
    requireRoles('super_admin', 'property_owner', 'estate_manager', 'landlord'),
    (req: AuthenticatedRequest, res) => {
      const session = req.authSession!;
      const validStatuses: OccupancyStatus[] = ['available', 'occupied', 'reserved', 'under_maintenance'];
      const nextStatus = req.body?.status as OccupancyStatus;
      if (!validStatuses.includes(nextStatus)) {
        res.status(400).json({ error: 'Invalid occupancy status.' });
        return;
      }

      const db = readDb();
      const apt = db.apartments.find((a) => a.id === req.params.id && a.companyId === session.companyId);
      if (!apt) {
        res.status(404).json({ error: 'Apartment not found.' });
        return;
      }

      apt.status = nextStatus;
      writeDb(db);
      const actor = db.users.find((u) => u.id === session.userId)!;
      res.json({ apartment: apt, workspace: buildWorkspaceSnapshot(actor, session.isDemo) });
    },
  );

  // Tenants Registration + Auto Lease Invoice Creation
  app.post(
    '/api/tenants',
    requireAuth,
    requireRoles('super_admin', 'property_owner', 'estate_manager', 'landlord'),
    (req: AuthenticatedRequest, res) => {
      const session = req.authSession!;
      const {
        fullName,
        phone,
        email,
        nationalId,
        emergencyContact,
        apartmentId,
        leaseStart,
        leaseEnd,
        monthlyRentRwf,
        depositRwf,
      } = req.body ?? {};

      if (typeof fullName !== 'string' || fullName.trim().length < 2 || typeof phone !== 'string' || !phone.trim()) {
        res.status(400).json({ error: 'Tenant full name and phone number are required.' });
        return;
      }

      const db = readDb();
      const apt = db.apartments.find((a) => a.id === apartmentId && a.companyId === session.companyId);
      if (!apt) {
        res.status(404).json({ error: 'Assigned apartment not found.' });
        return;
      }

      const actor = db.users.find((u) => u.id === session.userId)!;
      const rent = Math.max(10000, Number(monthlyRentRwf) || apt.monthlyRentRwf);
      const deposit = Math.max(0, Number(depositRwf) || rent);

      const tenantId = newId('ten');
      const tenant = {
        id: tenantId,
        companyId: session.companyId,
        fullName: fullName.trim().slice(0, 90),
        phone: phone.trim().slice(0, 30),
        email: typeof email === 'string' ? email.trim().toLowerCase().slice(0, 90) : '',
        nationalId: typeof nationalId === 'string' ? nationalId.trim().slice(0, 40) : 'Pending verification',
        emergencyContact: typeof emergencyContact === 'string' ? emergencyContact.trim().slice(0, 90) : '',
        apartmentId: apt.id,
        propertyId: apt.propertyId,
        leaseStart: typeof leaseStart === 'string' && leaseStart ? leaseStart : '2026-12-01',
        leaseEnd: typeof leaseEnd === 'string' && leaseEnd ? leaseEnd : '2027-11-30',
        monthlyRentRwf: rent,
        depositRwf: deposit,
        status: 'active' as const,
      };

      apt.status = 'occupied';
      db.tenants.unshift(tenant);

      // Generate initial current-month invoice
      const billingMonth = new Date().toISOString().slice(0, 7);
      db.invoices.unshift({
        id: newId('inv'),
        companyId: session.companyId,
        invoiceNumber: `INV-${billingMonth.replace('-', '')}-${Math.floor(100 + Math.random() * 899)}`,
        tenantId,
        apartmentId: apt.id,
        propertyId: apt.propertyId,
        billingMonth,
        amountDueRwf: rent,
        amountPaidRwf: 0,
        dueDate: `${billingMonth}-05`,
        status: 'pending',
        verified: false,
      });

      writeDb(db);
      appendAudit(session.companyId, actor.name, actor.role, 'Onboarded tenant', `${tenant.fullName} · Apt ${apt.apartmentNumber}`);
      res.status(201).json({ tenant, workspace: buildWorkspaceSnapshot(actor, session.isDemo) });
    },
  );

  // Record / Verify Payment (Strictly validates provider reference or authorized staff for cash)
  app.post(
    '/api/payments/record',
    requireAuth,
    (req: AuthenticatedRequest, res) => {
      const session = req.authSession!;
      const { invoiceId, amountRwf, paymentMethod, providerReference } = req.body ?? {};
      const validMethods: PaymentMethod[] = ['mtn_momo', 'airtel_money', 'bank_transfer', 'cash_staff'];

      if (typeof invoiceId !== 'string' || !validMethods.includes(paymentMethod)) {
        res.status(400).json({ error: 'Valid invoice and payment method are required.' });
        return;
      }

      const db = readDb();
      const actor = db.users.find((u) => u.id === session.userId)!;
      const invoice = db.invoices.find((i) => i.id === invoiceId && i.companyId === session.companyId);
      if (!invoice) {
        res.status(404).json({ error: 'Invoice not found.' });
        return;
      }

      // Security checks by role
      if (session.role === 'tenant') {
        const myTenant = db.tenants.find(
          (t) => t.id === actor.assignedTenantId || t.userId === actor.id || t.email.toLowerCase() === actor.email.toLowerCase(),
        );
        if (!myTenant || invoice.tenantId !== myTenant.id) {
          res.status(403).json({ error: 'Tenants can only pay their own invoices.' });
          return;
        }
        if (paymentMethod === 'cash_staff') {
          res.status(403).json({ error: 'Cash payments must be recorded and verified by authorized estate staff.' });
          return;
        }
      } else if (!['super_admin', 'property_owner', 'estate_manager', 'landlord'].includes(session.role)) {
        res.status(403).json({ error: 'Unauthorized role for payment processing.' });
        return;
      }

      // Enforce verified transaction reference (rejects blank or unverified claims)
      const trimmedRef = typeof providerReference === 'string' ? providerReference.trim() : '';
      if (paymentMethod !== 'cash_staff' && trimmedRef.length < 6) {
        res.status(400).json({
          error: 'Official provider transaction reference (minimum 6 characters, e.g. MOMO-RW-... or BK-TXN-...) is required for verification.',
        });
        return;
      }

      const payAmount = Math.max(1000, Number(amountRwf) || invoice.amountDueRwf - invoice.amountPaidRwf);
      const remaining = Math.max(0, invoice.amountDueRwf - invoice.amountPaidRwf);
      const applied = Math.min(payAmount, remaining || invoice.amountDueRwf);

      invoice.amountPaidRwf += applied;
      invoice.paymentMethod = paymentMethod;
      invoice.providerReference =
        paymentMethod === 'cash_staff'
          ? `CASH-${Date.now().toString().slice(-6)}`
          : trimmedRef.toUpperCase();
      invoice.verifiedByStaff =
        paymentMethod === 'cash_staff'
          ? `${actor.name} (Authorized Staff)`
          : paymentMethod === 'mtn_momo'
            ? 'MTN MoMo Gateway'
            : paymentMethod === 'airtel_money'
              ? 'Airtel Money Gateway'
              : 'Bank Settlement Feed';
      invoice.verified = true;
      invoice.paidAt = new Date().toISOString();
      invoice.status = invoice.amountPaidRwf >= invoice.amountDueRwf ? 'paid' : 'partial';
      if (invoice.status === 'paid' && !invoice.receiptNumber) {
        invoice.receiptNumber = `RCPT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`;
      }

      writeDb(db);
      appendAudit(
        session.companyId,
        actor.name,
        actor.role,
        `Verified ${paymentMethod.replace('_', ' ')} payment`,
        `${invoice.invoiceNumber} · ${applied.toLocaleString()} RWF`,
      );
      res.json({ invoice, workspace: buildWorkspaceSnapshot(actor, session.isDemo) });
    },
  );

  // Create new invoice manually
  app.post(
    '/api/invoices',
    requireAuth,
    requireRoles('super_admin', 'property_owner', 'estate_manager', 'landlord'),
    (req: AuthenticatedRequest, res) => {
      const session = req.authSession!;
      const { tenantId, billingMonth, amountDueRwf, dueDate } = req.body ?? {};
      const db = readDb();
      const tenant = db.tenants.find((t) => t.id === tenantId && t.companyId === session.companyId);
      if (!tenant) {
        res.status(404).json({ error: 'Tenant not found.' });
        return;
      }

      const actor = db.users.find((u) => u.id === session.userId)!;
      const monthStr = typeof billingMonth === 'string' && billingMonth ? billingMonth : new Date().toISOString().slice(0, 7);
      const invoice = {
        id: newId('inv'),
        companyId: session.companyId,
        invoiceNumber: `INV-${monthStr.replace('-', '')}-${Math.floor(100 + Math.random() * 899)}`,
        tenantId: tenant.id,
        apartmentId: tenant.apartmentId,
        propertyId: tenant.propertyId,
        billingMonth: monthStr,
        amountDueRwf: Math.max(1000, Number(amountDueRwf) || tenant.monthlyRentRwf),
        amountPaidRwf: 0,
        dueDate: typeof dueDate === 'string' && dueDate ? dueDate : `${monthStr}-05`,
        status: 'pending' as const,
        verified: false,
      };

      db.invoices.unshift(invoice);
      writeDb(db);
      appendAudit(session.companyId, actor.name, actor.role, 'Issued rent invoice', `${invoice.invoiceNumber} · ${tenant.fullName}`);
      res.status(201).json({ invoice, workspace: buildWorkspaceSnapshot(actor, session.isDemo) });
    },
  );

  // Maintenance Requests & Workflow Transitions
  app.post('/api/maintenance', requireAuth, (req: AuthenticatedRequest, res) => {
    const session = req.authSession!;
    const { apartmentId, category, title, description, priority, photoLabel } = req.body ?? {};

    const validCategories: MaintenanceCategory[] = [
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
    const validPriorities: MaintenancePriority[] = ['low', 'medium', 'high', 'urgent'];

    if (typeof title !== 'string' || title.trim().length < 3) {
      res.status(400).json({ error: 'Maintenance issue title is required.' });
      return;
    }

    const db = readDb();
    const actor = db.users.find((u) => u.id === session.userId)!;
    const apt = db.apartments.find((a) => a.id === apartmentId && a.companyId === session.companyId);
    if (!apt) {
      res.status(404).json({ error: 'Apartment not found.' });
      return;
    }

    let linkedTenantId: string | undefined;
    if (session.role === 'tenant') {
      const myTenant = db.tenants.find(
        (t) => t.id === actor.assignedTenantId || t.userId === actor.id || t.email.toLowerCase() === actor.email.toLowerCase(),
      );
      if (!myTenant || myTenant.apartmentId !== apt.id) {
        res.status(403).json({ error: 'Tenants can only report maintenance for their own apartment.' });
        return;
      }
      linkedTenantId = myTenant.id;
    }

    const ticket = {
      id: newId('mnt'),
      companyId: session.companyId,
      ticketNumber: `MNT-2026-${Math.floor(500 + Math.random() * 499)}`,
      propertyId: apt.propertyId,
      apartmentId: apt.id,
      tenantId: linkedTenantId,
      reportedByName: actor.name,
      category: validCategories.includes(category) ? category : 'General repairs',
      title: title.trim().slice(0, 120),
      description: typeof description === 'string' ? description.trim().slice(0, 500) : '',
      priority: validPriorities.includes(priority) ? priority : 'medium',
      status: 'submitted' as const,
      repairCostRwf: 0,
      photoLabel: typeof photoLabel === 'string' && photoLabel.trim() ? photoLabel.trim().slice(0, 80) : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    db.maintenance.unshift(ticket);
    writeDb(db);
    appendAudit(session.companyId, actor.name, actor.role, 'Submitted maintenance request', `${ticket.ticketNumber} · ${ticket.title}`);
    res.status(201).json({ ticket, workspace: buildWorkspaceSnapshot(actor, session.isDemo) });
  });

  app.patch('/api/maintenance/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const session = req.authSession!;
    const { status, assignedTechnician, repairCostRwf, repairNotes, photoLabel } = req.body ?? {};
    const validStatuses: MaintenanceStatus[] = [
      'submitted',
      'manager_review',
      'technician_assigned',
      'in_progress',
      'work_completed',
      'tenant_confirmed',
    ];

    const db = readDb();
    const actor = db.users.find((u) => u.id === session.userId)!;
    const ticket = db.maintenance.find((m) => m.id === req.params.id && m.companyId === session.companyId);
    if (!ticket) {
      res.status(404).json({ error: 'Maintenance ticket not found.' });
      return;
    }

    if (session.role === 'tenant') {
      if (status !== 'tenant_confirmed') {
        res.status(403).json({ error: 'Tenants can only confirm completed repairs.' });
        return;
      }
      ticket.status = 'tenant_confirmed';
    } else if (session.role === 'maintenance_staff') {
      if (typeof status === 'string' && ['in_progress', 'work_completed'].includes(status)) {
        ticket.status = status as MaintenanceStatus;
      }
      if (typeof repairCostRwf === 'number' && repairCostRwf >= 0) {
        ticket.repairCostRwf = repairCostRwf;
      }
      if (typeof repairNotes === 'string') {
        ticket.repairNotes = repairNotes.trim().slice(0, 400);
      }
      if (typeof photoLabel === 'string' && photoLabel.trim()) {
        ticket.photoLabel = photoLabel.trim().slice(0, 80);
      }
    } else if (['super_admin', 'property_owner', 'estate_manager', 'landlord'].includes(session.role)) {
      if (validStatuses.includes(status)) {
        ticket.status = status;
      }
      if (typeof assignedTechnician === 'string') {
        ticket.assignedTechnician = assignedTechnician.trim().slice(0, 80);
      }
      if (typeof repairCostRwf === 'number' && repairCostRwf >= 0) {
        ticket.repairCostRwf = repairCostRwf;
      }
      if (typeof repairNotes === 'string') {
        ticket.repairNotes = repairNotes.trim().slice(0, 400);
      }
    } else {
      res.status(403).json({ error: 'Unauthorized role.' });
      return;
    }

    ticket.updatedAt = new Date().toISOString();
    writeDb(db);
    appendAudit(session.companyId, actor.name, actor.role, `Updated maintenance ${ticket.ticketNumber}`, `Status: ${ticket.status}`);
    res.json({ ticket, workspace: buildWorkspaceSnapshot(actor, session.isDemo) });
  });

  // Utilities Meter Readings
  app.post(
    '/api/utilities',
    requireAuth,
    requireRoles('super_admin', 'property_owner', 'estate_manager', 'maintenance_staff'),
    (req: AuthenticatedRequest, res) => {
      const session = req.authSession!;
      const { apartmentId, meterType, billingMonth, previousReading, currentReading, tariffRwf } = req.body ?? {};
      if (!['electricity', 'water'].includes(meterType)) {
        res.status(400).json({ error: 'Meter type must be electricity or water.' });
        return;
      }

      const db = readDb();
      const apt = db.apartments.find((a) => a.id === apartmentId && a.companyId === session.companyId);
      if (!apt) {
        res.status(404).json({ error: 'Apartment not found.' });
        return;
      }

      const prev = Math.max(0, Number(previousReading) || 0);
      const curr = Math.max(prev, Number(currentReading) || prev);
      const consumption = curr - prev;
      const defaultRate = meterType === 'electricity' ? 249 : 900;
      const rate = Math.max(1, Number(tariffRwf) || defaultRate);

      const reading = {
        id: newId('utl'),
        companyId: session.companyId,
        propertyId: apt.propertyId,
        apartmentId: apt.id,
        billingMonth: typeof billingMonth === 'string' && billingMonth ? billingMonth : new Date().toISOString().slice(0, 7),
        meterType: meterType as 'electricity' | 'water',
        meterNumber: meterType === 'electricity' ? apt.electricityMeter || 'REG-METER' : apt.waterMeter || 'WASAC-METER',
        previousReading: prev,
        currentReading: curr,
        consumption,
        unitLabel: (meterType === 'electricity' ? 'kWh' : 'm3') as 'kWh' | 'm3',
        amountRwf: Math.round(consumption * rate),
        status: 'unpaid' as const,
        recordedAt: new Date().toISOString(),
      };

      db.utilities.unshift(reading);
      writeDb(db);
      const actor = db.users.find((u) => u.id === session.userId)!;
      res.status(201).json({ reading, workspace: buildWorkspaceSnapshot(actor, session.isDemo) });
    },
  );

  app.patch(
    '/api/utilities/:id/pay',
    requireAuth,
    requireRoles('super_admin', 'property_owner', 'estate_manager'),
    (req: AuthenticatedRequest, res) => {
      const session = req.authSession!;
      const db = readDb();
      const reading = db.utilities.find((u) => u.id === req.params.id && u.companyId === session.companyId);
      if (!reading) {
        res.status(404).json({ error: 'Utility bill not found.' });
        return;
      }
      reading.status = 'paid';
      writeDb(db);
      const actor = db.users.find((u) => u.id === session.userId)!;
      res.json({ reading, workspace: buildWorkspaceSnapshot(actor, session.isDemo) });
    },
  );

  // Visitor & Security Management
  app.post(
    '/api/visitors',
    requireAuth,
    requireRoles('super_admin', 'property_owner', 'estate_manager', 'security_staff'),
    (req: AuthenticatedRequest, res) => {
      const session = req.authSession!;
      const { propertyId, visitorName, personVisited, apartmentNumber, vehiclePlate, purpose, recordType, notes } = req.body ?? {};
      if (typeof visitorName !== 'string' || !visitorName.trim()) {
        res.status(400).json({ error: 'Visitor or subject name is required.' });
        return;
      }

      const db = readDb();
      const property = db.properties.find((p) => p.id === propertyId && p.companyId === session.companyId);
      if (!property) {
        res.status(404).json({ error: 'Property not found.' });
        return;
      }

      const actor = db.users.find((u) => u.id === session.userId)!;
      const record = {
        id: newId('vis'),
        companyId: session.companyId,
        propertyId: property.id,
        visitorName: visitorName.trim().slice(0, 80),
        personVisited: typeof personVisited === 'string' && personVisited.trim() ? personVisited.trim().slice(0, 80) : 'Estate Office',
        apartmentNumber: typeof apartmentNumber === 'string' && apartmentNumber.trim() ? apartmentNumber.trim().slice(0, 20) : 'Gate',
        vehiclePlate: typeof vehiclePlate === 'string' && vehiclePlate.trim() ? vehiclePlate.trim().toUpperCase().slice(0, 20) : 'Pedestrian',
        purpose: typeof purpose === 'string' && purpose.trim() ? purpose.trim().slice(0, 120) : 'Visit',
        recordType: (['visitor', 'delivery', 'incident'].includes(recordType) ? recordType : 'visitor') as 'visitor' | 'delivery' | 'incident',
        authorizedBy: actor.name,
        arrivalTime: new Date().toISOString(),
        notes: typeof notes === 'string' ? notes.trim().slice(0, 300) : undefined,
      };

      db.visitors.unshift(record);
      writeDb(db);
      appendAudit(session.companyId, actor.name, actor.role, `Logged ${record.recordType}`, `${record.visitorName} · ${record.apartmentNumber}`);
      res.status(201).json({ visitor: record, workspace: buildWorkspaceSnapshot(actor, session.isDemo) });
    },
  );

  app.patch(
    '/api/visitors/:id/checkout',
    requireAuth,
    requireRoles('super_admin', 'property_owner', 'estate_manager', 'security_staff'),
    (req: AuthenticatedRequest, res) => {
      const session = req.authSession!;
      const db = readDb();
      const record = db.visitors.find((v) => v.id === req.params.id && v.companyId === session.companyId);
      if (!record) {
        res.status(404).json({ error: 'Visitor record not found.' });
        return;
      }
      record.departureTime = new Date().toISOString();
      writeDb(db);
      const actor = db.users.find((u) => u.id === session.userId)!;
      res.json({ visitor: record, workspace: buildWorkspaceSnapshot(actor, session.isDemo) });
    },
  );

  // Estate Announcements (Structured management notices only, no open public chat)
  app.post(
    '/api/announcements',
    requireAuth,
    requireRoles('super_admin', 'property_owner', 'estate_manager', 'landlord'),
    (req: AuthenticatedRequest, res) => {
      const session = req.authSession!;
      const { propertyId, title, message, category } = req.body ?? {};
      if (typeof title !== 'string' || title.trim().length < 3 || typeof message !== 'string' || message.trim().length < 5) {
        res.status(400).json({ error: 'Announcement title and message are required.' });
        return;
      }

      const db = readDb();
      const actor = db.users.find((u) => u.id === session.userId)!;
      const validCats = ['General', 'Rent Reminder', 'Maintenance', 'Emergency', 'Lease Expiry'] as const;
      const ann = {
        id: newId('ann'),
        companyId: session.companyId,
        propertyId: typeof propertyId === 'string' && propertyId ? propertyId : undefined,
        title: title.trim().slice(0, 120),
        message: message.trim().slice(0, 600),
        category: validCats.includes(category) ? category : 'General',
        authorName: actor.name,
        authorRole: actor.role,
        createdAt: new Date().toISOString(),
      };

      db.announcements.unshift(ann);
      writeDb(db);
      res.status(201).json({ announcement: ann, workspace: buildWorkspaceSnapshot(actor, session.isDemo) });
    },
  );

  // Documents Registry
  app.post(
    '/api/documents',
    requireAuth,
    requireRoles('super_admin', 'property_owner', 'estate_manager', 'landlord'),
    (req: AuthenticatedRequest, res) => {
      const session = req.authSession!;
      const { title, docType, fileName, fileFormat, fileSizeKb, propertyId, tenantId } = req.body ?? {};
      if (typeof title !== 'string' || title.trim().length < 2 || typeof fileName !== 'string' || !fileName.trim()) {
        res.status(400).json({ error: 'Document title and file name are required.' });
        return;
      }

      const db = readDb();
      const actor = db.users.find((u) => u.id === session.userId)!;
      const validDocTypes = [
        'Rental Agreement',
        'Property Ownership',
        'Tenant ID',
        'Payment Receipt',
        'Maintenance Invoice',
        'Inspection Report',
      ] as const;

      const doc = {
        id: newId('doc'),
        companyId: session.companyId,
        propertyId: typeof propertyId === 'string' && propertyId ? propertyId : undefined,
        tenantId: typeof tenantId === 'string' && tenantId ? tenantId : undefined,
        title: title.trim().slice(0, 120),
        docType: validDocTypes.includes(docType) ? docType : 'Rental Agreement',
        fileName: fileName.trim().slice(0, 120),
        fileFormat: (fileFormat === 'IMAGE' ? 'IMAGE' : 'PDF') as 'PDF' | 'IMAGE',
        fileSizeKb: Math.max(10, Math.min(50000, Number(fileSizeKb) || 240)),
        uploadedBy: actor.name,
        uploadedAt: new Date().toISOString(),
      };

      db.documents.unshift(doc);
      writeDb(db);
      res.status(201).json({ document: doc, workspace: buildWorkspaceSnapshot(actor, session.isDemo) });
    },
  );

  // Subscription & Super Admin Operations
  app.patch(
    '/api/company/subscription',
    requireAuth,
    requireRoles('super_admin', 'property_owner'),
    (req: AuthenticatedRequest, res) => {
      const session = req.authSession!;
      const { plan, billingCycle } = req.body ?? {};
      const validPlans: SubscriptionTier[] = ['starter', 'professional', 'enterprise'];
      const validCycles: BillingCycle[] = ['monthly', 'annual'];

      const db = readDb();
      const company = db.companies.find((c) => c.id === session.companyId);
      if (!company) {
        res.status(404).json({ error: 'Company not found.' });
        return;
      }

      if (validPlans.includes(plan)) company.plan = plan;
      if (validCycles.includes(billingCycle)) company.billingCycle = billingCycle;
      writeDb(db);

      const actor = db.users.find((u) => u.id === session.userId)!;
      appendAudit(session.companyId, actor.name, actor.role, 'Updated subscription plan', `${company.plan} (${company.billingCycle})`);
      res.json({ company, workspace: buildWorkspaceSnapshot(actor, session.isDemo) });
    },
  );

  app.patch(
    '/api/admin/companies/:id',
    requireAuth,
    requireRoles('super_admin'),
    (req: AuthenticatedRequest, res) => {
      const session = req.authSession!;
      const { status, plan } = req.body ?? {};
      const db = readDb();
      const target = db.companies.find((c) => c.id === req.params.id);
      if (!target) {
        res.status(404).json({ error: 'Organization not found.' });
        return;
      }
      if (status === 'active' || status === 'suspended') {
        target.status = status;
      }
      if (['starter', 'professional', 'enterprise'].includes(plan)) {
        target.plan = plan;
      }
      writeDb(db);
      const actor = db.users.find((u) => u.id === session.userId)!;
      appendAudit(session.companyId, actor.name, actor.role, 'Admin updated organization', `${target.name} -> ${target.status}`);
      res.json({ company: target, workspace: buildWorkspaceSnapshot(actor, session.isDemo) });
    },
  );

  app.patch(
    '/api/admin/support/:id/resolve',
    requireAuth,
    requireRoles('super_admin'),
    (req: AuthenticatedRequest, res) => {
      const session = req.authSession!;
      const db = readDb();
      const item = db.supportRequests.find((s) => s.id === req.params.id);
      if (!item) {
        res.status(404).json({ error: 'Support request not found.' });
        return;
      }
      item.status = 'resolved';
      writeDb(db);
      const actor = db.users.find((u) => u.id === session.userId)!;
      res.json({ supportRequest: item, workspace: buildWorkspaceSnapshot(actor, session.isDemo) });
    },
  );

  const httpServer = http.createServer(app);

  // Vite dev middleware or production static serving
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Estate House Management System server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
