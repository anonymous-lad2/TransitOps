#!/usr/bin/env node
/**
 * TransitOps demo seed — creates 2 organizations with users + related fleet data.
 *
 * Prerequisites:
 *   - Backend running at API_BASE (default http://localhost:8089)
 *   - MySQL transitops DB available
 *
 * Usage:
 *   node scripts/seed.mjs
 *   API_BASE=http://localhost:8089 node scripts/seed.mjs
 *
 * Login after seed (password for all users: Password@123)
 *   Org 1 "Gandhinagar Depot": admin.depot@transitops.in
 *   Org 2 "Ahmedabad Hub":     admin.hub@transitops.in
 */

const API_BASE = (process.env.API_BASE || 'http://localhost:8089').replace(/\/$/, '');
const PASSWORD = 'Password@123';

async function req(method, path, { body, token, orgId, userId } = {}) {
  const url = new URL(`${API_BASE}${path}`);
  if (orgId) {
    url.searchParams.set('organizationId', orgId);
    url.searchParams.set('org_id', orgId);
  }
  if (userId) url.searchParams.set('user_id', userId);

  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let payload = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (!res.ok) {
    const msg = payload?.errors?.[0]?.description || payload?.error || `${res.status} ${res.statusText}`;
    const err = new Error(`${method} ${path} → ${msg}`);
    err.status = res.status;
    err.payload = payload;
    throw err;
  }
  return payload;
}

async function registerOrLogin({ firstName, lastName, email }) {
  try {
    const reg = await req('POST', '/api/auth/register', {
      body: { firstName, lastName, email, password: PASSWORD },
    });
    return reg.data;
  } catch (e) {
    if (e.status !== 409 && e.status !== 400) throw e;
    const login = await req('POST', '/api/auth/login', {
      body: { email, password: PASSWORD },
    });
    return login.data;
  }
}

async function login(email) {
  const res = await req('POST', '/api/auth/login', {
    body: { email, password: PASSWORD },
  });
  return res.data;
}

async function ensureOrg(token, userId, name) {
  const list = await req('GET', '/api/organizations', { token, userId });
  const found = (list.data || []).find((o) => o.name === name);
  if (found) return found;
  const created = await req('POST', '/api/organizations', {
    token,
    userId,
    body: { name, enabled: true, country: 'IN', timezone: 'Asia/Kolkata', currency: 'INR', distanceUnit: 'km' },
  });
  return created.data;
}

async function createUserWithRole(adminToken, adminUserId, orgId, user, role) {
  let created;
  try {
    created = await req('POST', '/api/users', {
      token: adminToken,
      userId: adminUserId,
      body: {
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        password: PASSWORD,
      },
    });
  } catch (e) {
    // already exists — fetch via login
    const auth = await login(user.email);
    created = { data: auth.user };
  }
  const userId = created.data.id;
  await req('POST', `/api/users/${userId}/organizations`, {
    token: adminToken,
    userId: adminUserId,
    body: { organizationId: orgId, role },
  });
  return created.data;
}

function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

function daysAgo(n) {
  return daysFromNow(-n);
}

/** ISO timestamp for a day within a month N months ago (0 = current month). */
function completedAtMonthsAgo(monthsAgo, day = 15) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(1);
  d.setMonth(d.getMonth() - monthsAgo);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  return d.toISOString();
}

function parseTripMonthKey(raw) {
  if (raw == null || raw === '') return null;
  if (Array.isArray(raw) && raw.length >= 3) {
    return `${raw[0]}-${raw[1] - 1}`;
  }
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${d.getMonth()}`;
}

function coveredRevenueMonths(trips) {
  const months = new Set();
  for (const t of trips) {
    if (t.status !== 'COMPLETED') continue;
    if (!Number(t.revenue || 0)) continue;
    const key = parseTripMonthKey(t.completedAt) || parseTripMonthKey(t.dateCreated);
    if (key) months.add(key);
  }
  return months;
}

/**
 * Expand trip templates into ~2 completed trips/month across the last 12 months
 * so Analytics "Monthly Revenue" has a full, varied chart.
 */
function expandTripsAcrossMonths(templates, { tripsPerMonth = 2 } = {}) {
  // Seasonality from oldest → newest (index 0 = 11 months ago)
  const season = [0.72, 0.78, 0.85, 0.95, 1.05, 0.88, 0.82, 0.90, 1.10, 1.18, 0.98, 1.00];
  const trips = [];
  for (let monthsAgo = 11; monthsAgo >= 0; monthsAgo--) {
    const seasonIdx = 11 - monthsAgo;
    for (let i = 0; i < tripsPerMonth; i++) {
      const t = templates[(monthsAgo * tripsPerMonth + i) % templates.length];
      const day = i === 0 ? 8 : 22;
      const mult = season[seasonIdx] * (0.92 + ((monthsAgo + i) % 5) * 0.04);
      const distance = Math.max(1, t.endOdometer - t.startOdometer);
      // Keep historical odometers below current vehicle readings
      const base = Math.max(1000, Math.floor(t.startOdometer * 0.35) + monthsAgo * 400 + i * 80);
      trips.push({
        ...t,
        startOdometer: base,
        endOdometer: base + distance,
        revenue: Math.round(t.revenue * mult),
        completedAt: completedAtMonthsAgo(monthsAgo, day),
      });
    }
  }
  return trips;
}

async function seedOrganization(cfg) {
  console.log(`\n=== Seeding organization: ${cfg.orgName} ===`);

  const auth = await registerOrLogin(cfg.admin);
  let { user, token } = auth;
  const org = await ensureOrg(token, user.id, cfg.orgName);

  // Refresh JWT so org_permissions include admin membership
  ({ user, token } = await login(cfg.admin.email));
  console.log(`  Admin: ${cfg.admin.email} · Org: ${org.name} (${org.id})`);

  await req('PUT', `/api/organizations/${org.id}/settings`, {
    token,
    userId: user.id,
    orgId: org.id,
    body: { name: cfg.orgName, currency: 'INR', distanceUnit: 'km' },
  }).catch(() => {});

  // Role users
  for (const ru of cfg.roleUsers) {
    await createUserWithRole(token, user.id, org.id, ru, ru.role);
    console.log(`  + user ${ru.email} → ${ru.role}`);
  }

  // Vehicles (12)
  const existingVehicles = await req('GET', '/api/vehicles', {
    token, userId: user.id, orgId: org.id,
  }).then((r) => r.data || []).catch(() => []);
  const vehicles = [...existingVehicles];
  for (const v of cfg.vehicles) {
    if (vehicles.some((x) => x.registrationNumber === v.registrationNumber)) continue;
    const res = await req('POST', '/api/vehicles', {
      token,
      userId: user.id,
      orgId: org.id,
      body: {
        organizationId: org.id,
        createdByUserId: user.id,
        ...v,
      },
    });
    vehicles.push(res.data);
  }
  console.log(`  + ${vehicles.length} vehicles (org total)`);

  // Drivers (12) — create missing; refresh expiry/status on existing so re-seeds don't fail
  const existingDrivers = await req('GET', '/api/drivers', {
    token, userId: user.id, orgId: org.id,
  }).then((r) => r.data || []).catch(() => []);
  const drivers = [...existingDrivers];
  for (const d of cfg.drivers) {
    const existing = drivers.find((x) => x.licenseNumber === d.licenseNumber);
    if (existing) {
      const res = await req('PUT', `/api/drivers/${existing.id}`, {
        token,
        userId: user.id,
        orgId: org.id,
        body: {
          ...existing,
          organizationId: org.id,
          name: d.name,
          licenseCategory: d.licenseCategory,
          licenseExpiryDate: d.licenseExpiryDate,
          contactNumber: d.contactNumber,
          safetyScore: d.safetyScore,
          status: d.status,
        },
      });
      Object.assign(existing, res.data || { ...existing, ...d });
      continue;
    }
    const res = await req('POST', '/api/drivers', {
      token,
      userId: user.id,
      orgId: org.id,
      body: {
        organizationId: org.id,
        createdByUserId: user.id,
        ...d,
      },
    });
    drivers.push(res.data);
  }
  console.log(`  + ${drivers.length} drivers (org total)`);

  const byReg = Object.fromEntries(vehicles.map((v) => [v.registrationNumber, v]));
  const byName = Object.fromEntries(drivers.map((d) => [d.name, d]));

  async function ensureAvailable(vehicle, driver) {
    if (vehicle && vehicle.status !== 'AVAILABLE' && vehicle.status !== 'RETIRED') {
      const res = await req('PUT', `/api/vehicles/${vehicle.id}`, {
        token, userId: user.id, orgId: org.id,
        body: { ...vehicle, organizationId: org.id, status: 'AVAILABLE' },
      });
      Object.assign(vehicle, res.data || { ...vehicle, status: 'AVAILABLE' });
    }
    if (driver && driver.status !== 'AVAILABLE' && driver.status !== 'SUSPENDED') {
      const res = await req('PUT', `/api/drivers/${driver.id}`, {
        token, userId: user.id, orgId: org.id,
        body: { ...driver, organizationId: org.id, status: 'AVAILABLE' },
      });
      Object.assign(driver, res.data || { ...driver, status: 'AVAILABLE' });
    }
  }

  const existingTrips = await req('GET', '/api/trips', {
    token, userId: user.id, orgId: org.id,
  }).then((r) => r.data || []).catch(() => []);

  // Completed trips across last 12 months → fills Analytics monthly revenue chart
  const coveredMonths = coveredRevenueMonths(existingTrips);
  if (coveredMonths.size >= 10) {
    console.log(`  skip completed trips (already cover ${coveredMonths.size} months)`);
  } else {
    const historical = expandTripsAcrossMonths(cfg.completedTrips, { tripsPerMonth: 2 });
    const toCreate = historical.filter((t) => {
      const key = parseTripMonthKey(t.completedAt);
      return key && !coveredMonths.has(key);
    });
    let completed = 0;
    for (const t of toCreate) {
      const vehicle = byReg[t.vehicleReg];
      const driver = byName[t.driverName];
      if (!vehicle || !driver) continue;
      await ensureAvailable(vehicle, driver);

      const created = await req('POST', '/api/trips', {
        token, userId: user.id, orgId: org.id,
        body: {
          organizationId: org.id,
          createdByUserId: user.id,
          source: t.source,
          destination: t.destination,
          vehicleId: vehicle.id,
          driverId: driver.id,
          cargoWeight: t.cargoWeight,
          plannedDistance: t.plannedDistance,
          startOdometer: t.startOdometer,
          status: 'DISPATCHED',
        },
      });
      vehicle.status = 'ON_TRIP';
      driver.status = 'ON_TRIP';

      await req('PUT', `/api/trips/${created.data.id}`, {
        token, userId: user.id, orgId: org.id,
        body: {
          ...created.data,
          organizationId: org.id,
          status: 'COMPLETED',
          endOdometer: t.endOdometer,
          fuelConsumed: t.fuelConsumed,
          revenue: t.revenue,
          actualDistance: t.endOdometer - t.startOdometer,
          completedAt: t.completedAt,
        },
      });
      vehicle.status = 'AVAILABLE';
      // Keep in-memory odometer at the higher value only
      vehicle.odometer = Math.max(Number(vehicle.odometer || 0), t.endOdometer);
      driver.status = 'AVAILABLE';
      completed += 1;
    }
    console.log(`  + ${completed} completed trips (12-month revenue history)`);
  }

  // Active dispatched trip (1) — for utilization KPIs
  const tripsAfterCompleted = await req('GET', '/api/trips', {
    token, userId: user.id, orgId: org.id,
  }).then((r) => r.data || []).catch(() => existingTrips);
  const hasDispatched = tripsAfterCompleted.some((t) => t.status === 'DISPATCHED');
  if (!hasDispatched && cfg.activeTrip) {
    const vehicle = byReg[cfg.activeTrip.vehicleReg];
    const driver = byName[cfg.activeTrip.driverName];
    if (vehicle && driver) {
      await ensureAvailable(vehicle, driver);
      await req('POST', '/api/trips', {
        token, userId: user.id, orgId: org.id,
        body: {
          organizationId: org.id,
          createdByUserId: user.id,
          ...cfg.activeTrip.fields,
          vehicleId: vehicle.id,
          driverId: driver.id,
          status: 'DISPATCHED',
        },
      });
      vehicle.status = 'ON_TRIP';
      driver.status = 'ON_TRIP';
      console.log('  + 1 active dispatched trip');
    }
  }

  // Draft trips (2)
  const draftCount = tripsAfterCompleted.filter((t) => t.status === 'DRAFT').length;
  if (draftCount >= 2) {
    console.log(`  skip draft trips (already have ${draftCount})`);
  } else {
    let drafts = 0;
    for (const t of cfg.draftTrips || []) {
      const vehicle = byReg[t.vehicleReg];
      const driver = byName[t.driverName];
      if (!vehicle || !driver) continue;
      await ensureAvailable(vehicle, driver);
      await req('POST', '/api/trips', {
        token, userId: user.id, orgId: org.id,
        body: {
          organizationId: org.id,
          createdByUserId: user.id,
          source: t.source,
          destination: t.destination,
          vehicleId: vehicle.id,
          driverId: driver.id,
          cargoWeight: t.cargoWeight,
          plannedDistance: t.plannedDistance,
          status: 'DRAFT',
        },
      });
      drafts += 1;
    }
    console.log(`  + ${drafts} draft trips`);
  }

  // Maintenance — open on one vehicle → In Shop; closed history on others
  const existingMaint = await req('GET', '/api/maintenance-logs', {
    token, userId: user.id, orgId: org.id,
  }).then((r) => r.data || []).catch(() => []);
  if (existingMaint.length >= 3) {
    console.log(`  skip maintenance (already have ${existingMaint.length})`);
  } else {
    for (const m of cfg.maintenance || []) {
      const vehicle = byReg[m.vehicleReg];
      if (!vehicle) continue;
      await req('POST', '/api/maintenance-logs', {
        token, userId: user.id, orgId: org.id,
        body: {
          organizationId: org.id,
          createdByUserId: user.id,
          vehicleId: vehicle.id,
          maintenanceType: m.maintenanceType,
          description: m.description,
          cost: m.cost,
          status: m.status,
          startDate: m.startDate,
          endDate: m.endDate || null,
        },
      });
      if (m.status === 'OPEN') vehicle.status = 'IN_SHOP';
    }
    console.log(`  + ${(cfg.maintenance || []).length} maintenance logs`);
  }

  // Fuel logs
  const existingFuel = await req('GET', '/api/fuel-logs', {
    token, userId: user.id, orgId: org.id,
  }).then((r) => r.data || []).catch(() => []);
  if (existingFuel.length >= 8) {
    console.log(`  skip fuel logs (already have ${existingFuel.length})`);
  } else {
    for (const f of cfg.fuelLogs || []) {
      const vehicle = byReg[f.vehicleReg];
      if (!vehicle) continue;
      await req('POST', '/api/fuel-logs', {
        token, userId: user.id, orgId: org.id,
        body: {
          organizationId: org.id,
          createdByUserId: user.id,
          vehicleId: vehicle.id,
          liters: f.liters,
          costPerLiter: f.costPerLiter,
          totalCost: f.liters * f.costPerLiter,
          odometerReading: f.odometerReading,
          fuelDate: f.fuelDate,
          notes: f.notes || null,
        },
      });
    }
    console.log(`  + ${(cfg.fuelLogs || []).length} fuel logs`);
  }

  // Expenses
  const existingExp = await req('GET', '/api/expenses', {
    token, userId: user.id, orgId: org.id,
  }).then((r) => r.data || []).catch(() => []);
  if (existingExp.length >= 8) {
    console.log(`  skip expenses (already have ${existingExp.length})`);
  } else {
    for (const e of cfg.expenses || []) {
      const vehicle = byReg[e.vehicleReg];
      await req('POST', '/api/expenses', {
        token, userId: user.id, orgId: org.id,
        body: {
          organizationId: org.id,
          createdByUserId: user.id,
          vehicleId: vehicle?.id || null,
          expenseType: e.expenseType,
          amount: e.amount,
          description: e.description,
          expenseDate: e.expenseDate,
        },
      });
    }
    console.log(`  + ${(cfg.expenses || []).length} expenses`);
  }

  return { org, adminEmail: cfg.admin.email };
}

function buildOrg1() {
  return {
    orgName: 'Gandhinagar Depot',
    admin: { firstName: 'Raven', lastName: 'Kapoor', email: 'admin.depot@transitops.in' },
    roleUsers: [
      { firstName: 'Meera', lastName: 'Shah', email: 'fleet.depot@transitops.in', role: 'fleet_manager' },
      { firstName: 'Arjun', lastName: 'Patel', email: 'dispatch.depot@transitops.in', role: 'dispatcher' },
      { firstName: 'Neha', lastName: 'Desai', email: 'safety.depot@transitops.in', role: 'safety_officer' },
      { firstName: 'Karan', lastName: 'Mehta', email: 'finance.depot@transitops.in', role: 'financial_analyst' },
    ],
    vehicles: [
      { registrationNumber: 'GJ01AB4521', name: 'VAN-05', type: 'VAN', maxLoadCapacity: 500, odometer: 74200, acquisitionCost: 620000, status: 'AVAILABLE', region: 'North' },
      { registrationNumber: 'GJ01AB9981', name: 'TRUCK-11', type: 'TRUCK', maxLoadCapacity: 5000, odometer: 182000, acquisitionCost: 2450000, status: 'AVAILABLE', region: 'North' },
      { registrationNumber: 'GJ01AB1120', name: 'MINI-03', type: 'MINIBUS', maxLoadCapacity: 1000, odometer: 66000, acquisitionCost: 410000, status: 'AVAILABLE', region: 'Central' },
      { registrationNumber: 'GJ01AB2201', name: 'VAN-09', type: 'VAN', maxLoadCapacity: 750, odometer: 91000, acquisitionCost: 590000, status: 'AVAILABLE', region: 'South' },
      { registrationNumber: 'GJ01AB3302', name: 'TRUCK-04', type: 'TRUCK', maxLoadCapacity: 8000, odometer: 210000, acquisitionCost: 3100000, status: 'AVAILABLE', region: 'West' },
      { registrationNumber: 'GJ01AB4403', name: 'PICKUP-02', type: 'PICKUP', maxLoadCapacity: 800, odometer: 45000, acquisitionCost: 380000, status: 'AVAILABLE', region: 'East' },
      { registrationNumber: 'GJ01AB5504', name: 'BUS-01', type: 'BUS', maxLoadCapacity: 2000, odometer: 120000, acquisitionCost: 1800000, status: 'AVAILABLE', region: 'Central' },
      { registrationNumber: 'GJ01AB6605', name: 'HEAVY-07', type: 'HEAVY', maxLoadCapacity: 12000, odometer: 95000, acquisitionCost: 4200000, status: 'AVAILABLE', region: 'North' },
      { registrationNumber: 'GJ01AB7706', name: 'VAN-12', type: 'VAN', maxLoadCapacity: 600, odometer: 33000, acquisitionCost: 540000, status: 'AVAILABLE', region: 'South' },
      { registrationNumber: 'GJ01AB8807', name: 'MINI-08', type: 'MINIBUS', maxLoadCapacity: 1200, odometer: 78000, acquisitionCost: 470000, status: 'AVAILABLE', region: 'West' },
      { registrationNumber: 'GJ01AB9908', name: 'TRUCK-19', type: 'TRUCK', maxLoadCapacity: 6000, odometer: 155000, acquisitionCost: 2800000, status: 'AVAILABLE', region: 'East' },
      { registrationNumber: 'GJ01AB0010', name: 'VAN-99', type: 'VAN', maxLoadCapacity: 500, odometer: 241900, acquisitionCost: 390000, status: 'RETIRED', region: 'North' },
    ],
    drivers: [
      { name: 'Alex', licenseNumber: 'DL-88213', licenseCategory: 'LMV', licenseExpiryDate: daysFromNow(400), contactNumber: '9876500001', safetyScore: 96, status: 'AVAILABLE' },
      { name: 'Priya', licenseNumber: 'DL-44120', licenseCategory: 'HMV', licenseExpiryDate: daysFromNow(220), contactNumber: '9876500002', safetyScore: 91, status: 'AVAILABLE' },
      { name: 'Suresh', licenseNumber: 'DL-11990', licenseCategory: 'HMV', licenseExpiryDate: daysFromNow(500), contactNumber: '9876500003', safetyScore: 88, status: 'AVAILABLE' },
      { name: 'John', licenseNumber: 'DL-33011', licenseCategory: 'LMV', licenseExpiryDate: daysFromNow(200), contactNumber: '9876500004', safetyScore: 81, status: 'AVAILABLE' },
      { name: 'Fatima', licenseNumber: 'DL-77221', licenseCategory: 'LMV', licenseExpiryDate: daysFromNow(600), contactNumber: '9876500005', safetyScore: 94, status: 'AVAILABLE' },
      { name: 'Ravi', licenseNumber: 'DL-55440', licenseCategory: 'HMV', licenseExpiryDate: daysFromNow(180), contactNumber: '9876500006', safetyScore: 85, status: 'AVAILABLE' },
      { name: 'Anita', licenseNumber: 'DL-66550', licenseCategory: 'LMV', licenseExpiryDate: daysFromNow(350), contactNumber: '9876500007', safetyScore: 92, status: 'AVAILABLE' },
      { name: 'Imran', licenseNumber: 'DL-22110', licenseCategory: 'HMV', licenseExpiryDate: daysFromNow(90), contactNumber: '9876500008', safetyScore: 87, status: 'AVAILABLE' },
      { name: 'Kavita', licenseNumber: 'DL-99880', licenseCategory: 'LMV', licenseExpiryDate: daysFromNow(700), contactNumber: '9876500009', safetyScore: 97, status: 'OFF_DUTY' },
      { name: 'Deepak', licenseNumber: 'DL-10101', licenseCategory: 'HMV', licenseExpiryDate: daysAgo(20), contactNumber: '9876500010', safetyScore: 70, status: 'SUSPENDED' },
      { name: 'Sunita', licenseNumber: 'DL-20202', licenseCategory: 'LMV', licenseExpiryDate: daysFromNow(250), contactNumber: '9876500011', safetyScore: 89, status: 'AVAILABLE' },
      { name: 'Vikram', licenseNumber: 'DL-30303', licenseCategory: 'HMV', licenseExpiryDate: daysFromNow(410), contactNumber: '9876500012', safetyScore: 90, status: 'AVAILABLE' },
    ],
    completedTrips: [
      { vehicleReg: 'GJ01AB4521', driverName: 'Alex', source: 'Gandhinagar Depot', destination: 'Ahmedabad Hub', cargoWeight: 450, plannedDistance: 38, startOdometer: 74000, endOdometer: 74038, fuelConsumed: 4.5, revenue: 4200 },
      { vehicleReg: 'GJ01AB9981', driverName: 'Priya', source: 'Gandhinagar Depot', destination: 'Vadodara Yard', cargoWeight: 3200, plannedDistance: 120, startOdometer: 181800, endOdometer: 181920, fuelConsumed: 28, revenue: 18500 },
      { vehicleReg: 'GJ01AB1120', driverName: 'Fatima', source: 'Ahmedabad Hub', destination: 'Surat Depot', cargoWeight: 800, plannedDistance: 260, startOdometer: 65700, endOdometer: 65960, fuelConsumed: 32, revenue: 22000 },
      { vehicleReg: 'GJ01AB2201', driverName: 'John', source: 'Gandhinagar Depot', destination: 'Mehsana', cargoWeight: 500, plannedDistance: 70, startOdometer: 90900, endOdometer: 90970, fuelConsumed: 8, revenue: 6500 },
      { vehicleReg: 'GJ01AB3302', driverName: 'Suresh', source: 'Mundra Port', destination: 'Gandhinagar Depot', cargoWeight: 6500, plannedDistance: 340, startOdometer: 209600, endOdometer: 209940, fuelConsumed: 85, revenue: 48000 },
      { vehicleReg: 'GJ01AB4403', driverName: 'Anita', source: 'Gandhinagar Depot', destination: 'Kalol Hub', cargoWeight: 600, plannedDistance: 25, startOdometer: 44950, endOdometer: 44975, fuelConsumed: 3, revenue: 2800 },
      { vehicleReg: 'GJ01AB5504', driverName: 'Ravi', source: 'Gandhinagar Depot', destination: 'Rajkot Hub', cargoWeight: 1500, plannedDistance: 220, startOdometer: 119700, endOdometer: 119920, fuelConsumed: 40, revenue: 26000 },
      { vehicleReg: 'GJ01AB6605', driverName: 'Imran', source: 'Kandla Port', destination: 'Ahmedabad Hub', cargoWeight: 9000, plannedDistance: 300, startOdometer: 94600, endOdometer: 94900, fuelConsumed: 95, revenue: 62000 },
    ],
    activeTrip: {
      vehicleReg: 'GJ01AB7706',
      driverName: 'Sunita',
      fields: {
        source: 'Gandhinagar Depot',
        destination: 'Nadiad',
        cargoWeight: 420,
        plannedDistance: 55,
        startOdometer: 33000,
      },
    },
    draftTrips: [
      { vehicleReg: 'GJ01AB8807', driverName: 'Vikram', source: 'Gandhinagar Depot', destination: 'Anand', cargoWeight: 700, plannedDistance: 80 },
      { vehicleReg: 'GJ01AB9908', driverName: 'Priya', source: 'Ahmedabad Hub', destination: 'Bharuch', cargoWeight: 4000, plannedDistance: 180 },
    ],
    maintenance: [
      { vehicleReg: 'GJ01AB1120', maintenanceType: 'Oil Change', description: 'Scheduled oil & filter', cost: 2500, status: 'OPEN', startDate: daysAgo(1) },
      { vehicleReg: 'GJ01AB9981', maintenanceType: 'Tyre Replace', description: 'Rear axle tyres', cost: 18000, status: 'CLOSED', startDate: daysAgo(40), endDate: daysAgo(38) },
      { vehicleReg: 'GJ01AB3302', maintenanceType: 'Brake Service', description: 'Brake pads replaced', cost: 9200, status: 'CLOSED', startDate: daysAgo(20), endDate: daysAgo(19) },
      { vehicleReg: 'GJ01AB4521', maintenanceType: 'General Inspection', description: 'Quarterly check', cost: 1500, status: 'CLOSED', startDate: daysAgo(60), endDate: daysAgo(60) },
    ],
    fuelLogs: [
      { vehicleReg: 'GJ01AB4521', liters: 40, costPerLiter: 96, odometerReading: 74038, fuelDate: daysAgo(5), notes: 'Post trip fill' },
      { vehicleReg: 'GJ01AB9981', liters: 120, costPerLiter: 96, odometerReading: 181920, fuelDate: daysAgo(4) },
      { vehicleReg: 'GJ01AB1120', liters: 55, costPerLiter: 95, odometerReading: 65960, fuelDate: daysAgo(6) },
      { vehicleReg: 'GJ01AB2201', liters: 35, costPerLiter: 96, odometerReading: 90970, fuelDate: daysAgo(3) },
      { vehicleReg: 'GJ01AB3302', liters: 200, costPerLiter: 97, odometerReading: 209940, fuelDate: daysAgo(7) },
      { vehicleReg: 'GJ01AB4403', liters: 25, costPerLiter: 96, odometerReading: 44975, fuelDate: daysAgo(2) },
      { vehicleReg: 'GJ01AB5504', liters: 90, costPerLiter: 95, odometerReading: 119920, fuelDate: daysAgo(8) },
      { vehicleReg: 'GJ01AB6605', liters: 180, costPerLiter: 97, odometerReading: 94900, fuelDate: daysAgo(9) },
      { vehicleReg: 'GJ01AB7706', liters: 30, costPerLiter: 96, odometerReading: 33000, fuelDate: daysAgo(1) },
      { vehicleReg: 'GJ01AB8807', liters: 42, costPerLiter: 96, odometerReading: 78000, fuelDate: daysAgo(10) },
      { vehicleReg: 'GJ01AB9908', liters: 110, costPerLiter: 96, odometerReading: 155000, fuelDate: daysAgo(11) },
      { vehicleReg: 'GJ01AB4521', liters: 38, costPerLiter: 95, odometerReading: 74200, fuelDate: daysAgo(12) },
    ],
    expenses: [
      { vehicleReg: 'GJ01AB4521', expenseType: 'TOLL', amount: 320, description: 'Expressway toll', expenseDate: daysAgo(5) },
      { vehicleReg: 'GJ01AB9981', expenseType: 'TOLL', amount: 890, description: 'NH tolls', expenseDate: daysAgo(4) },
      { vehicleReg: 'GJ01AB1120', expenseType: 'PARKING', amount: 150, description: 'Hub parking', expenseDate: daysAgo(6) },
      { vehicleReg: 'GJ01AB3302', expenseType: 'FINE', amount: 500, description: 'Overweight warning fee', expenseDate: daysAgo(7) },
      { vehicleReg: 'GJ01AB5504', expenseType: 'INSURANCE', amount: 12000, description: 'Quarterly premium share', expenseDate: daysAgo(15) },
      { vehicleReg: 'GJ01AB6605', expenseType: 'TOLL', amount: 1400, description: 'Port corridor', expenseDate: daysAgo(9) },
      { vehicleReg: 'GJ01AB2201', expenseType: 'OTHER', amount: 200, description: 'Driver meal allowance', expenseDate: daysAgo(3) },
      { vehicleReg: 'GJ01AB4403', expenseType: 'PARKING', amount: 80, description: 'City parking', expenseDate: daysAgo(2) },
      { vehicleReg: 'GJ01AB7706', expenseType: 'TOLL', amount: 110, description: 'Local toll', expenseDate: daysAgo(1) },
      { vehicleReg: 'GJ01AB8807', expenseType: 'REPAIR', amount: 3500, description: 'Minor electrical', expenseDate: daysAgo(18) },
      { vehicleReg: 'GJ01AB9908', expenseType: 'TOLL', amount: 760, description: 'Corridor tolls', expenseDate: daysAgo(11) },
      { vehicleReg: 'GJ01AB9981', expenseType: 'OTHER', amount: 450, description: 'Cleaning & wash', expenseDate: daysAgo(14) },
    ],
  };
}

function buildOrg2() {
  return {
    orgName: 'Ahmedabad Hub',
    admin: { firstName: 'Dev', lastName: 'Trivedi', email: 'admin.hub@transitops.in' },
    roleUsers: [
      { firstName: 'Isha', lastName: 'Joshi', email: 'fleet.hub@transitops.in', role: 'fleet_manager' },
      { firstName: 'Rohan', lastName: 'Nair', email: 'dispatch.hub@transitops.in', role: 'dispatcher' },
      { firstName: 'Pooja', lastName: 'Iyer', email: 'safety.hub@transitops.in', role: 'safety_officer' },
      { firstName: 'Aman', lastName: 'Gupta', email: 'finance.hub@transitops.in', role: 'financial_analyst' },
    ],
    vehicles: [
      { registrationNumber: 'GJ18CD1001', name: 'HUB-VAN-01', type: 'VAN', maxLoadCapacity: 550, odometer: 52000, acquisitionCost: 610000, status: 'AVAILABLE', region: 'Central' },
      { registrationNumber: 'GJ18CD1002', name: 'HUB-TRUCK-02', type: 'TRUCK', maxLoadCapacity: 7000, odometer: 140000, acquisitionCost: 2650000, status: 'AVAILABLE', region: 'Central' },
      { registrationNumber: 'GJ18CD1003', name: 'HUB-MINI-03', type: 'MINIBUS', maxLoadCapacity: 1100, odometer: 88000, acquisitionCost: 430000, status: 'AVAILABLE', region: 'South' },
      { registrationNumber: 'GJ18CD1004', name: 'HUB-PICK-04', type: 'PICKUP', maxLoadCapacity: 900, odometer: 41000, acquisitionCost: 360000, status: 'AVAILABLE', region: 'North' },
      { registrationNumber: 'GJ18CD1005', name: 'HUB-BUS-05', type: 'BUS', maxLoadCapacity: 2200, odometer: 99000, acquisitionCost: 1750000, status: 'AVAILABLE', region: 'West' },
      { registrationNumber: 'GJ18CD1006', name: 'HUB-VAN-06', type: 'VAN', maxLoadCapacity: 650, odometer: 27000, acquisitionCost: 580000, status: 'AVAILABLE', region: 'East' },
      { registrationNumber: 'GJ18CD1007', name: 'HUB-HEAVY-07', type: 'HEAVY', maxLoadCapacity: 15000, odometer: 112000, acquisitionCost: 5100000, status: 'AVAILABLE', region: 'West' },
      { registrationNumber: 'GJ18CD1008', name: 'HUB-TRUCK-08', type: 'TRUCK', maxLoadCapacity: 4500, odometer: 76000, acquisitionCost: 2100000, status: 'AVAILABLE', region: 'North' },
      { registrationNumber: 'GJ18CD1009', name: 'HUB-VAN-09', type: 'VAN', maxLoadCapacity: 500, odometer: 64000, acquisitionCost: 520000, status: 'AVAILABLE', region: 'Central' },
      { registrationNumber: 'GJ18CD1010', name: 'HUB-MINI-10', type: 'MINIBUS', maxLoadCapacity: 1300, odometer: 54000, acquisitionCost: 460000, status: 'AVAILABLE', region: 'South' },
      { registrationNumber: 'GJ18CD1011', name: 'HUB-PICK-11', type: 'PICKUP', maxLoadCapacity: 750, odometer: 19000, acquisitionCost: 340000, status: 'AVAILABLE', region: 'East' },
      { registrationNumber: 'GJ18CD1012', name: 'HUB-OLD-12', type: 'VAN', maxLoadCapacity: 400, odometer: 280000, acquisitionCost: 280000, status: 'RETIRED', region: 'Central' },
    ],
    drivers: [
      { name: 'Hassan', licenseNumber: 'DL-AH-1001', licenseCategory: 'LMV', licenseExpiryDate: daysFromNow(300), contactNumber: '9988700001', safetyScore: 93, status: 'AVAILABLE' },
      { name: 'Leela', licenseNumber: 'DL-AH-1002', licenseCategory: 'HMV', licenseExpiryDate: daysFromNow(260), contactNumber: '9988700002', safetyScore: 90, status: 'AVAILABLE' },
      { name: 'Gopal', licenseNumber: 'DL-AH-1003', licenseCategory: 'HMV', licenseExpiryDate: daysFromNow(480), contactNumber: '9988700003', safetyScore: 86, status: 'AVAILABLE' },
      { name: 'Nina', licenseNumber: 'DL-AH-1004', licenseCategory: 'LMV', licenseExpiryDate: daysFromNow(150), contactNumber: '9988700004', safetyScore: 95, status: 'AVAILABLE' },
      { name: 'Omar', licenseNumber: 'DL-AH-1005', licenseCategory: 'HMV', licenseExpiryDate: daysFromNow(90), contactNumber: '9988700005', safetyScore: 84, status: 'AVAILABLE' },
      { name: 'Tara', licenseNumber: 'DL-AH-1006', licenseCategory: 'LMV', licenseExpiryDate: daysFromNow(520), contactNumber: '9988700006', safetyScore: 92, status: 'AVAILABLE' },
      { name: 'Yash', licenseNumber: 'DL-AH-1007', licenseCategory: 'HMV', licenseExpiryDate: daysFromNow(200), contactNumber: '9988700007', safetyScore: 88, status: 'AVAILABLE' },
      { name: 'Zara', licenseNumber: 'DL-AH-1008', licenseCategory: 'LMV', licenseExpiryDate: daysFromNow(200), contactNumber: '9988700008', safetyScore: 83, status: 'AVAILABLE' },
      { name: 'Bharat', licenseNumber: 'DL-AH-1009', licenseCategory: 'HMV', licenseExpiryDate: daysFromNow(600), contactNumber: '9988700009', safetyScore: 91, status: 'OFF_DUTY' },
      { name: 'Chitra', licenseNumber: 'DL-AH-1010', licenseCategory: 'LMV', licenseExpiryDate: daysAgo(5), contactNumber: '9988700010', safetyScore: 68, status: 'SUSPENDED' },
      { name: 'Dinesh', licenseNumber: 'DL-AH-1011', licenseCategory: 'HMV', licenseExpiryDate: daysFromNow(310), contactNumber: '9988700011', safetyScore: 89, status: 'AVAILABLE' },
      { name: 'Esha', licenseNumber: 'DL-AH-1012', licenseCategory: 'LMV', licenseExpiryDate: daysFromNow(410), contactNumber: '9988700012', safetyScore: 94, status: 'AVAILABLE' },
    ],
    completedTrips: [
      { vehicleReg: 'GJ18CD1001', driverName: 'Hassan', source: 'Ahmedabad Hub', destination: 'Gandhinagar Depot', cargoWeight: 400, plannedDistance: 40, startOdometer: 51950, endOdometer: 51990, fuelConsumed: 5, revenue: 4500 },
      { vehicleReg: 'GJ18CD1002', driverName: 'Leela', source: 'Ahmedabad Hub', destination: 'Mundra Port', cargoWeight: 5000, plannedDistance: 380, startOdometer: 139500, endOdometer: 139880, fuelConsumed: 95, revenue: 55000 },
      { vehicleReg: 'GJ18CD1003', driverName: 'Nina', source: 'Ahmedabad Hub', destination: 'Vadodara Yard', cargoWeight: 900, plannedDistance: 110, startOdometer: 87850, endOdometer: 87960, fuelConsumed: 14, revenue: 9800 },
      { vehicleReg: 'GJ18CD1004', driverName: 'Tara', source: 'Ahmedabad Hub', destination: 'Sanand', cargoWeight: 700, plannedDistance: 35, startOdometer: 40950, endOdometer: 40985, fuelConsumed: 4, revenue: 3200 },
      { vehicleReg: 'GJ18CD1005', driverName: 'Gopal', source: 'Ahmedabad Hub', destination: 'Rajkot Hub', cargoWeight: 1800, plannedDistance: 215, startOdometer: 98700, endOdometer: 98915, fuelConsumed: 38, revenue: 24000 },
      { vehicleReg: 'GJ18CD1006', driverName: 'Zara', source: 'Ahmedabad Hub', destination: 'Nadiad', cargoWeight: 480, plannedDistance: 55, startOdometer: 26940, endOdometer: 26995, fuelConsumed: 6, revenue: 4100 },
      { vehicleReg: 'GJ18CD1007', driverName: 'Omar', source: 'Kandla Port', destination: 'Ahmedabad Hub', cargoWeight: 11000, plannedDistance: 310, startOdometer: 111600, endOdometer: 111910, fuelConsumed: 100, revenue: 70000 },
      { vehicleReg: 'GJ18CD1008', driverName: 'Yash', source: 'Ahmedabad Hub', destination: 'Surat Depot', cargoWeight: 3000, plannedDistance: 265, startOdometer: 75700, endOdometer: 75965, fuelConsumed: 48, revenue: 30000 },
    ],
    activeTrip: {
      vehicleReg: 'GJ18CD1009',
      driverName: 'Esha',
      fields: {
        source: 'Ahmedabad Hub',
        destination: 'Kalol Hub',
        cargoWeight: 350,
        plannedDistance: 45,
        startOdometer: 64000,
      },
    },
    draftTrips: [
      { vehicleReg: 'GJ18CD1010', driverName: 'Dinesh', source: 'Ahmedabad Hub', destination: 'Bharuch', cargoWeight: 900, plannedDistance: 170 },
      { vehicleReg: 'GJ18CD1011', driverName: 'Hassan', source: 'Ahmedabad Hub', destination: 'Mehsana', cargoWeight: 500, plannedDistance: 75 },
    ],
    maintenance: [
      { vehicleReg: 'GJ18CD1003', maintenanceType: 'Engine Repair', description: 'Injector cleaning', cost: 14500, status: 'OPEN', startDate: daysAgo(2) },
      { vehicleReg: 'GJ18CD1002', maintenanceType: 'Oil Change', description: 'Fleet schedule', cost: 3200, status: 'CLOSED', startDate: daysAgo(25), endDate: daysAgo(25) },
      { vehicleReg: 'GJ18CD1007', maintenanceType: 'Tyre Replace', description: 'Steer axle', cost: 22000, status: 'CLOSED', startDate: daysAgo(35), endDate: daysAgo(33) },
      { vehicleReg: 'GJ18CD1001', maintenanceType: 'AC Repair', description: 'Cabin AC gas', cost: 4800, status: 'CLOSED', startDate: daysAgo(12), endDate: daysAgo(12) },
    ],
    fuelLogs: [
      { vehicleReg: 'GJ18CD1001', liters: 35, costPerLiter: 96, odometerReading: 51990, fuelDate: daysAgo(3) },
      { vehicleReg: 'GJ18CD1002', liters: 160, costPerLiter: 97, odometerReading: 139880, fuelDate: daysAgo(4) },
      { vehicleReg: 'GJ18CD1003', liters: 48, costPerLiter: 96, odometerReading: 87960, fuelDate: daysAgo(5) },
      { vehicleReg: 'GJ18CD1004', liters: 28, costPerLiter: 95, odometerReading: 40985, fuelDate: daysAgo(2) },
      { vehicleReg: 'GJ18CD1005', liters: 85, costPerLiter: 96, odometerReading: 98915, fuelDate: daysAgo(6) },
      { vehicleReg: 'GJ18CD1006', liters: 32, costPerLiter: 96, odometerReading: 26995, fuelDate: daysAgo(1) },
      { vehicleReg: 'GJ18CD1007', liters: 190, costPerLiter: 97, odometerReading: 111910, fuelDate: daysAgo(7) },
      { vehicleReg: 'GJ18CD1008', liters: 100, costPerLiter: 96, odometerReading: 75965, fuelDate: daysAgo(8) },
      { vehicleReg: 'GJ18CD1009', liters: 30, costPerLiter: 96, odometerReading: 64000, fuelDate: daysAgo(1) },
      { vehicleReg: 'GJ18CD1010', liters: 40, costPerLiter: 95, odometerReading: 54000, fuelDate: daysAgo(9) },
      { vehicleReg: 'GJ18CD1011', liters: 22, costPerLiter: 96, odometerReading: 19000, fuelDate: daysAgo(10) },
      { vehicleReg: 'GJ18CD1002', liters: 140, costPerLiter: 96, odometerReading: 140000, fuelDate: daysAgo(15) },
    ],
    expenses: [
      { vehicleReg: 'GJ18CD1001', expenseType: 'TOLL', amount: 280, description: 'Ring road toll', expenseDate: daysAgo(3) },
      { vehicleReg: 'GJ18CD1002', expenseType: 'TOLL', amount: 1600, description: 'Port highway', expenseDate: daysAgo(4) },
      { vehicleReg: 'GJ18CD1003', expenseType: 'PARKING', amount: 200, description: 'Yard parking', expenseDate: daysAgo(5) },
      { vehicleReg: 'GJ18CD1005', expenseType: 'INSURANCE', amount: 15000, description: 'Fleet insurance share', expenseDate: daysAgo(20) },
      { vehicleReg: 'GJ18CD1007', expenseType: 'TOLL', amount: 1800, description: 'Long haul tolls', expenseDate: daysAgo(7) },
      { vehicleReg: 'GJ18CD1008', expenseType: 'FINE', amount: 1000, description: 'Late gate entry', expenseDate: daysAgo(8) },
      { vehicleReg: 'GJ18CD1004', expenseType: 'OTHER', amount: 180, description: 'Incidental', expenseDate: daysAgo(2) },
      { vehicleReg: 'GJ18CD1006', expenseType: 'PARKING', amount: 90, description: 'City stand', expenseDate: daysAgo(1) },
      { vehicleReg: 'GJ18CD1009', expenseType: 'TOLL', amount: 120, description: 'Local toll', expenseDate: daysAgo(1) },
      { vehicleReg: 'GJ18CD1010', expenseType: 'REPAIR', amount: 2700, description: 'Mirror replacement', expenseDate: daysAgo(16) },
      { vehicleReg: 'GJ18CD1011', expenseType: 'OTHER', amount: 300, description: 'Wash', expenseDate: daysAgo(11) },
      { vehicleReg: 'GJ18CD1002', expenseType: 'MAINTENANCE', amount: 5000, description: 'Outsourced wash bay', expenseDate: daysAgo(14) },
    ],
  };
}

async function main() {
  console.log(`TransitOps seed → ${API_BASE}`);
  try {
    await req('GET', '/api/health');
  } catch {
    console.error('Backend not reachable. Start it with: cd backend && ./gradlew bootRun');
    process.exit(1);
  }

  const results = [];
  results.push(await seedOrganization(buildOrg1()));
  results.push(await seedOrganization(buildOrg2()));

  console.log('\n=== Seed complete ===');
  console.log(`Password for all users: ${PASSWORD}`);
  for (const r of results) {
    console.log(`  ${r.org.name}: login as ${r.adminEmail}`);
  }
  console.log('\nTip: switch organization from the sidebar dropdown after login.');
}

main().catch((err) => {
  console.error('\nSeed failed:', err.message);
  if (err.payload) console.error(JSON.stringify(err.payload, null, 2));
  process.exit(1);
});
