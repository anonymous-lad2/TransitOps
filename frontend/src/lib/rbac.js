/**
 * TransitOps RBAC — page access by organization role.
 * Org creators get `admin` (full access). Invitees get a limited role.
 */

export const ROLES = {
  admin: {
    id: 'admin',
    label: 'Admin',
    description: 'Full platform access for this organization',
  },
  fleet_manager: {
    id: 'fleet_manager',
    label: 'Fleet Manager',
    description: 'Fleet registry and maintenance',
  },
  dispatcher: {
    id: 'dispatcher',
    label: 'Dispatcher',
    description: 'Dashboard and trip dispatch',
  },
  safety_officer: {
    id: 'safety_officer',
    label: 'Safety Officer',
    description: 'Drivers and compliance',
  },
  financial_analyst: {
    id: 'financial_analyst',
    label: 'Financial Analyst',
    description: 'Fuel, expenses, and analytics',
  },
};

/** Paths each role may open (sidebar + route guard). */
export const ROLE_PAGES = {
  admin: ['/', '/fleet', '/drivers', '/trips', '/maintenance', '/fuel', '/analytics', '/users', '/settings'],
  fleet_manager: ['/', '/fleet', '/maintenance'],
  dispatcher: ['/', '/trips'],
  safety_officer: ['/', '/drivers'],
  financial_analyst: ['/', '/fuel', '/analytics'],
};

/** Matrix shown on Settings (checkmark / view / none). */
export const RBAC_MATRIX = [
  {
    role: 'fleet_manager',
    fleet: 'full',
    drivers: 'none',
    trips: 'none',
    fuel: 'none',
    analytics: 'none',
    maintenance: 'full',
    users: 'none',
  },
  {
    role: 'dispatcher',
    fleet: 'view',
    drivers: 'none',
    trips: 'full',
    fuel: 'none',
    analytics: 'none',
    maintenance: 'none',
    users: 'none',
  },
  {
    role: 'safety_officer',
    fleet: 'none',
    drivers: 'full',
    trips: 'view',
    fuel: 'none',
    analytics: 'none',
    maintenance: 'none',
    users: 'none',
  },
  {
    role: 'financial_analyst',
    fleet: 'view',
    drivers: 'none',
    trips: 'none',
    fuel: 'full',
    analytics: 'full',
    maintenance: 'none',
    users: 'none',
  },
  {
    role: 'admin',
    fleet: 'full',
    drivers: 'full',
    trips: 'full',
    fuel: 'full',
    analytics: 'full',
    maintenance: 'full',
    users: 'full',
  },
];

export function normalizeRole(role) {
  if (!role) return 'dispatcher';
  const key = String(role).toLowerCase().replace(/\s+/g, '_');
  if (key === 'viewer') return 'dispatcher';
  if (ROLES[key]) return key;
  // Legacy backend levels
  if (key === 'editor') return 'fleet_manager';
  return 'dispatcher';
}

export function roleLabel(role) {
  const id = normalizeRole(role);
  return ROLES[id]?.label || id;
}

export function canAccessPath(role, path) {
  const id = normalizeRole(role);
  const pages = ROLE_PAGES[id] || ROLE_PAGES.dispatcher;
  if (pages.includes(path)) return true;
  // Exact match only for `/`; other paths already listed fully
  return false;
}

export function defaultPathForRole(role) {
  const id = normalizeRole(role);
  const pages = ROLE_PAGES[id] || ROLE_PAGES.dispatcher;
  return pages[0] || '/';
}

export const ASSIGNABLE_ROLES = Object.values(ROLES).filter((r) => r.id !== 'admin');
