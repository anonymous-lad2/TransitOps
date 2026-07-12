import React, { useState, useEffect, useRef } from 'react';
import { Routes, Route, NavLink, useNavigate, Navigate } from 'react-router-dom';
import {
  LayoutDashboard, Truck, Users, MapPin, Wrench, Fuel, BarChart3, Settings,
  Search, LogOut, Sun, Moon, ChevronRight, CircleDot,
  CheckCircle2, Clock, Activity, Gauge, UserCog
} from 'lucide-react';
import LoginPage from './components/LoginPage';
import SignUpPage from './components/SignUpPage';
import VehiclesPage from './components/VehiclesPage';
import DriversPage from './components/DriversPage';
import MaintenancePage from './components/MaintenancePage';
import TripsPage from './components/TripsPage';
import FuelExpensesPage from './components/FuelExpensesPage';
import AnalyticsPage from './components/AnalyticsPage';
import UsersPage from './components/UsersPage';
import SettingsPage from './components/SettingsPage';
import { Button } from './components/ui/button';
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem
} from './components/ui/select';
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell
} from './components/ui/table';
import { useAppContext } from './context/AppContext';
import { userService } from './services/userService';
import { authService } from './services/authService';
import { vehicleService } from './services/vehicleService';
import { driverService } from './services/driverService';
import { tripService } from './services/tripService';
import { canAccessPath, defaultPathForRole, roleLabel } from './lib/rbac';

const sidebarItems = [
  { name: 'Dashboard',       path: '/',            icon: LayoutDashboard },
  { name: 'Fleet',           path: '/fleet',       icon: Truck           },
  { name: 'Drivers',         path: '/drivers',     icon: Users           },
  { name: 'Trips',           path: '/trips',       icon: MapPin          },
  { name: 'Maintenance',     path: '/maintenance', icon: Wrench          },
  { name: 'Fuel & Expenses', path: '/fuel',        icon: Fuel            },
  { name: 'Analytics',       path: '/analytics',   icon: BarChart3       },
  { name: 'Users',           path: '/users',       icon: UserCog         },
  { name: 'Settings',        path: '/settings',    icon: Settings        },
];

function RoleGate({ path, children }) {
  const { currentRole } = useAppContext();
  if (!canAccessPath(currentRole, path)) {
    return <Navigate to={defaultPathForRole(currentRole)} replace />;
  }
  return children;
}

const statusStyles = {
  ON_TRIP:    { bg: 'bg-sky-500/10',     text: 'text-sky-600 dark:text-sky-400', label: 'On Trip' },
  COMPLETED:  { bg: 'bg-emerald-500/10', text: 'text-emerald-600 dark:text-emerald-400', label: 'Completed' },
  DISPATCHED: { bg: 'bg-primary/10',     text: 'text-primary', label: 'Dispatched' },
  DRAFT:      { bg: 'bg-muted',          text: 'text-muted-foreground', label: 'Draft' },
  CANCELLED:  { bg: 'bg-destructive/10', text: 'text-destructive', label: 'Cancelled' },
};

function Dashboard() {
  const { currentOrg } = useAppContext();
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterType, setFilterType] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterRegion, setFilterRegion] = useState('All');

  useEffect(() => {
    const load = async () => {
      if (!currentOrg) return;
      try {
        setLoading(true);
        const [vRes, dRes, tRes] = await Promise.all([
          vehicleService.list(currentOrg.id, { size: 100 }),
          driverService.list(currentOrg.id, { size: 100 }),
          tripService.list(currentOrg.id, { size: 100 }),
        ]);
        setVehicles(vRes.data || []);
        setDrivers(dRes.data || []);
        setTrips(tRes.data || []);
      } catch (err) {
        console.error('Dashboard load failed:', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [currentOrg]);

  const regions = [...new Set(vehicles.map((v) => v.region).filter(Boolean))].sort();
  const types = [...new Set(vehicles.map((v) => v.type).filter(Boolean))].sort();

  const filteredVehicles = vehicles.filter((v) =>
    (filterType === 'All' || v.type === filterType) &&
    (filterStatus === 'All' || v.status === filterStatus) &&
    (filterRegion === 'All' || v.region === filterRegion)
  );
  const filteredVehicleIds = new Set(filteredVehicles.map((v) => v.id));
  const filteredTrips = trips.filter((t) => !t.vehicleId || filteredVehicleIds.has(t.vehicleId));

  const available = filteredVehicles.filter((v) => v.status === 'AVAILABLE').length;
  const inShop = filteredVehicles.filter((v) => v.status === 'IN_SHOP').length;
  const onTripVehicles = filteredVehicles.filter((v) => v.status === 'ON_TRIP').length;
  const retired = filteredVehicles.filter((v) => v.status === 'RETIRED').length;
  const activeTrips = filteredTrips.filter((t) => t.status === 'DISPATCHED').length;
  const pendingTrips = filteredTrips.filter((t) => t.status === 'DRAFT').length;
  const driversOnDuty = drivers.filter((d) => d.status === 'ON_TRIP' || d.status === 'AVAILABLE').length;
  const utilization = filteredVehicles.length > 0 ? Math.round((onTripVehicles / filteredVehicles.length) * 100) : 0;

  const kpis = [
    { label: 'Active Vehicles', value: String(filteredVehicles.length), sub: 'in filter scope', icon: Truck, color: 'text-sky-500', bg: 'bg-sky-500/10' },
    { label: 'Available', value: String(available), sub: 'ready to deploy', icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
    { label: 'In Maintenance', value: String(inShop), sub: 'in shop', icon: Wrench, color: 'text-amber-500', bg: 'bg-amber-500/10' },
    { label: 'Active Trips', value: String(activeTrips), sub: 'dispatched', icon: Activity, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'Pending Trips', value: String(pendingTrips), sub: 'draft', icon: Clock, color: 'text-violet-500', bg: 'bg-violet-500/10' },
    { label: 'Drivers on Duty', value: String(driversOnDuty), sub: `of ${drivers.length} staff`, icon: Users, color: 'text-cyan-500', bg: 'bg-cyan-500/10' },
    { label: 'Fleet Utilization', value: `${utilization}%`, sub: 'on trip share', icon: Gauge, color: 'text-rose-500', bg: 'bg-rose-500/10' },
  ];

  const total = filteredVehicles.length || 1;
  const fleetBreakdown = [
    { label: 'Available', count: available, pct: Math.round((available / total) * 100), color: 'bg-emerald-500', light: 'text-emerald-500' },
    { label: 'On Trip', count: onTripVehicles, pct: Math.round((onTripVehicles / total) * 100), color: 'bg-primary', light: 'text-primary' },
    { label: 'In Shop', count: inShop, pct: Math.round((inShop / total) * 100), color: 'bg-amber-500', light: 'text-amber-500' },
    { label: 'Retired', count: retired, pct: Math.round((retired / total) * 100), color: 'bg-rose-500', light: 'text-rose-500' },
  ];

  const recentTrips = filteredTrips.slice(0, 8);

  return (
    <main className="flex-1 overflow-y-auto p-6 space-y-5">
      <div className="flex flex-row items-center gap-2.5 flex-wrap">
        <Select value={filterType} onValueChange={setFilterType} className="shrink-0">
          <SelectTrigger className="w-36"><SelectValue placeholder="Type" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Types</SelectItem>
            {types.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus} className="shrink-0">
          <SelectTrigger className="w-36"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Statuses</SelectItem>
            {['AVAILABLE', 'ON_TRIP', 'IN_SHOP', 'RETIRED'].map((s) => (
              <SelectItem key={s} value={s}>{s.replace('_', ' ')}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterRegion} onValueChange={setFilterRegion} className="shrink-0">
          <SelectTrigger className="w-36"><SelectValue placeholder="Region" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Regions</SelectItem>
            {regions.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
          </SelectContent>
        </Select>
        {(filterType !== 'All' || filterStatus !== 'All' || filterRegion !== 'All') && (
          <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => { setFilterType('All'); setFilterStatus('All'); setFilterRegion('All'); }}>
            Clear filters
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3">
        {kpis.map(({ label, value, sub, icon: Icon, color, bg }) => (
          <div key={label} className="bg-card border border-border rounded-xl p-4 space-y-2.5 hover:shadow-sm hover:border-border/80 transition-all">
            <div className="flex items-center gap-3">
              <div className={`h-8 w-8 rounded-lg ${bg} flex items-center justify-center shrink-0`}>
                <Icon className={`h-4 w-4 ${color}`} />
              </div>
              <p className="text-2xl font-bold tracking-tight text-foreground leading-none">{loading ? '…' : value}</p>
            </div>
            <div>
              <p className="text-[12px] font-medium text-foreground leading-tight">{label}</p>
              <p className="text-[10px] text-muted-foreground/70 mt-0.5">{sub}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-card border border-border rounded-xl px-5 py-4 flex items-center gap-6 flex-wrap">
        <div className="shrink-0">
          <p className="text-xs font-semibold text-foreground">Fleet Breakdown</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">{filteredVehicles.length} vehicles in scope</p>
        </div>
        <div className="flex h-2 flex-1 min-w-[160px] rounded-full overflow-hidden gap-0.5">
          {fleetBreakdown.filter((s) => s.count > 0).map((s) => (
            <div key={s.label} className={`${s.color} first:rounded-l-full last:rounded-r-full`} style={{ width: `${Math.max(s.pct, 4)}%` }} title={`${s.label}: ${s.count}`} />
          ))}
        </div>
        <div className="flex items-center gap-4 flex-wrap shrink-0">
          {fleetBreakdown.map((s) => (
            <div key={s.label} className="flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full shrink-0 ${s.color}`} />
              <span className="text-[11px] text-muted-foreground">{s.label}</span>
              <span className={`text-[11px] font-bold tabular-nums ${s.light}`}>{s.count}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Recent Trips</h2>
            <p className="text-[11px] text-muted-foreground mt-0.5">Latest from API</p>
          </div>
          <NavLink to="/trips">
            <Button variant="ghost" size="sm" className="h-7 text-xs text-primary hover:bg-primary/10">
              View all <ChevronRight className="h-3 w-3 ml-0.5" />
            </Button>
          </NavLink>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/20 hover:bg-muted/20">
              {['Trip ID', 'Route', 'Vehicle', 'Driver', 'Cargo', 'Status'].map((h) => (
                <TableHead key={h} className="whitespace-nowrap">{h}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {recentTrips.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-12 text-center text-sm text-muted-foreground">
                  {loading ? 'Loading...' : currentOrg ? 'No trips yet.' : 'Select an organization.'}
                </TableCell>
              </TableRow>
            ) : (
              recentTrips.map((row) => {
                const s = statusStyles[row.status] || statusStyles.DRAFT;
                return (
                  <TableRow key={row.id}>
                    <TableCell className="font-mono font-semibold text-foreground whitespace-nowrap">{row.id?.slice(0, 8)}</TableCell>
                    <TableCell className="text-muted-foreground whitespace-nowrap">{row.source} → {row.destination}</TableCell>
                    <TableCell className="font-medium text-foreground whitespace-nowrap">{row.vehicleRegistrationNumber || '—'}</TableCell>
                    <TableCell className="text-muted-foreground whitespace-nowrap">{row.driverName || '—'}</TableCell>
                    <TableCell className="font-mono text-muted-foreground whitespace-nowrap">{row.cargoWeight} kg</TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${s.bg} ${s.text}`}>
                        <CircleDot className="h-2.5 w-2.5" />{s.label}
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </main>
  );
}

// ─── Placeholder page ─────────────────────────────────────────────────────────

function ComingSoon({ title }) {
  return (
    <div className="flex-1 flex items-center justify-center p-12">
      <div className="text-center space-y-3">
        <div className="h-14 w-14 rounded-2xl bg-muted flex items-center justify-center mx-auto">
          <BarChart3 className="h-6 w-6 text-muted-foreground" />
        </div>
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="text-[12px] text-muted-foreground">This page is under construction.</p>
      </div>
    </div>
  );
}

// ─── Shell layout (sidebar + header) ─────────────────────────────────────────

function Shell({ darkMode, onToggleTheme, onLogout }) {
  const { currentOrg, organizations, selectOrg, currentUser, currentRole } = useAppContext();
  const visibleNav = sidebarItems.filter((item) => canAccessPath(currentRole, item.path));
  const displayName = currentUser
    ? [currentUser.firstName, currentUser.lastName].filter((p) => p && p !== '-').join(' ') || currentUser.email
    : 'User';
  const initials = displayName
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex h-screen overflow-hidden">

      {/* Sidebar — pinned to viewport; only nav list scrolls if needed */}
      <aside className="w-56 shrink-0 hidden md:flex flex-col h-full bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
        
        {/* Brand with Org Selector */}
        <div className="px-5 py-3 border-b border-sidebar-border shrink-0 space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-lg bg-sidebar-primary text-sidebar-primary-foreground font-extrabold text-sm grid place-items-center">T</div>
            <span className="font-bold text-sm tracking-tight">TransitOps</span>
          </div>
          
          {organizations.length > 0 && currentOrg && (
            <Select value={currentOrg.id} onValueChange={(id) => selectOrg(organizations.find(o => o.id === id))} className="w-full">
              <SelectTrigger className="h-7 text-[11px] bg-muted/40 border-sidebar-border w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {organizations.map(o => (
                  <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto min-h-0">
          {visibleNav.map(({ name, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === '/'}
              className={({ isActive }) =>
                `w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] font-medium transition-colors cursor-pointer text-left ${
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                    : 'text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/40'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {name}
            </NavLink>
          ))}
        </nav>

        <div className="px-3 pb-4 pt-3 border-t border-sidebar-border space-y-3 shrink-0">
          <div className="flex items-center gap-2.5 px-2">
            <div className="h-7 w-7 rounded-full bg-sidebar-primary text-sidebar-primary-foreground text-[10px] font-bold grid place-items-center shrink-0">{initials}</div>
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">{displayName}</p>
              <p className="text-[11px] text-sidebar-foreground/50 truncate">{roleLabel(currentRole)}</p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={onLogout}
            className="w-full h-8 text-xs border-sidebar-border text-sidebar-foreground/70 hover:text-destructive hover:border-destructive/30 hover:bg-destructive/5">
            <LogOut className="h-3.5 w-3.5 mr-1.5" />Sign Out
          </Button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
        <header className="h-14 shrink-0 border-b border-border bg-card/50 backdrop-blur z-20 flex items-center justify-between px-6">
          <div>
            <h1 className="text-sm font-semibold text-foreground leading-none">
              {currentOrg ? currentOrg.name : 'TransitOps'}
            </h1>
            <p className="text-[11px] text-muted-foreground mt-0.5">Fleet Operations · July 2026</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative hidden sm:block">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
              <input placeholder="Search..." className="pl-8 pr-3 py-1.5 w-44 rounded-md border border-border bg-muted/30 text-xs placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all" />
            </div>
            <Button variant="outline" size="icon" className="h-8 w-8 border-border shrink-0" onClick={onToggleTheme} id="theme-toggle-btn">
              {darkMode ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-indigo-400" />}
            </Button>
            <div className="flex items-center gap-2 pl-2.5 border-l border-border">
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/15 text-sky-600 dark:text-sky-400">
                {roleLabel(currentRole)}
              </span>
              <div className="h-7 w-7 rounded-full bg-primary text-primary-foreground text-[10px] font-bold grid place-items-center shrink-0">{initials}</div>
              <div className="hidden sm:block">
                <p className="text-xs font-semibold leading-none">{displayName}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5 truncate max-w-[140px]">{currentUser?.email}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Page content — this region scrolls; sidebar stays fixed */}
        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col">
          <Routes>
            <Route path="/"            element={<RoleGate path="/"><Dashboard /></RoleGate>} />
            <Route path="/fleet"       element={<RoleGate path="/fleet"><VehiclesPage /></RoleGate>} />
            <Route path="/drivers"     element={<RoleGate path="/drivers"><DriversPage /></RoleGate>} />
            <Route path="/trips"       element={<RoleGate path="/trips"><TripsPage /></RoleGate>} />
            <Route path="/maintenance" element={<RoleGate path="/maintenance"><MaintenancePage /></RoleGate>} />
            <Route path="/fuel"        element={<RoleGate path="/fuel"><FuelExpensesPage /></RoleGate>} />
            <Route path="/analytics"   element={<RoleGate path="/analytics"><AnalyticsPage /></RoleGate>} />
            <Route path="/users"       element={<RoleGate path="/users"><UsersPage /></RoleGate>} />
            <Route path="/settings"    element={<RoleGate path="/settings"><SettingsPage /></RoleGate>} />
            <Route path="*"            element={<Navigate to={defaultPathForRole(currentRole)} replace />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}

// ─── Root App ─────────────────────────────────────────────────────────────────

export default function App() {
  const { currentUser, currentOrg, createOrg, login, logout, reload } = useAppContext();
  const [auth, setAuth] = useState('login'); // 'login' | 'signup' | 'dashboard' | 'org-setup'
  const [darkMode, setDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem('transitops_theme');
      if (saved === 'light') return false;
      if (saved === 'dark') return true;
    } catch (_) { /* ignore */ }
    return true;
  });
  const themeAnimTimer = useRef(null);
  const [pendingPassword, setPendingPassword] = useState('');
  const navigate = useNavigate();

  // Onboarding Organization setup form values
  const [newOrgName, setNewOrgName] = useState('');

  // Sync auth view with context session (runs initially or when session changes)
  useEffect(() => {
    if (currentUser) {
      const noMemberships = !currentUser.memberships || currentUser.memberships.length === 0;
      if (noMemberships) {
        setAuth('org-setup');
      } else {
        setAuth('dashboard');
      }
    } else {
      setAuth('login');
    }
  }, [currentUser, currentOrg]);

  const persistTheme = (nextDark) => {
    try {
      localStorage.setItem('transitops_theme', nextDark ? 'dark' : 'light');
    } catch (_) { /* ignore */ }
  };

  const applyDomTheme = (nextDark) => {
    document.documentElement.classList.toggle('dark', nextDark);
    persistTheme(nextDark);
  };

  const toggleTheme = () => {
    const nextDark = !darkMode;
    const root = document.documentElement;

    if (themeAnimTimer.current) {
      window.clearTimeout(themeAnimTimer.current);
      themeAnimTimer.current = null;
    }

    const commit = () => {
      applyDomTheme(nextDark);
      setDarkMode(nextDark);
    };

    // Smooth both directions when supported (avoids one-frame flicker)
    if (typeof document.startViewTransition === 'function') {
      document.startViewTransition(commit);
      return;
    }

    // Fallback: enable transitions, then flip class in the same turn
    root.classList.add('theme-anim');
    commit();
    themeAnimTimer.current = window.setTimeout(() => {
      root.classList.remove('theme-anim');
      themeAnimTimer.current = null;
    }, 360);
  };

  const handleLoginSubmit = async ({ email, password }) => {
    try {
      const res = await authService.login(email, password);
      const { user, token } = res.data || {};
      if (!user || !token) {
        throw new Error('Invalid login response from server.');
      }
      login(user, token);
      await reload();
    } catch (err) {
      console.error('Login error:', err);
      alert(err.message || 'Login failed.');
    }
  };

  const handleSignUpSubmit = async ({ name, email, password }) => {
    try {
      const parts = name.trim().split(/\s+/);
      const firstName = parts[0] || 'User';
      const lastName = parts.slice(1).join(' ') || '-';

      const res = await authService.register({ firstName, lastName, email, password });
      const { user, token } = res.data || {};
      if (!user || !token) {
        throw new Error('Invalid register response from server.');
      }
      setPendingPassword(password);
      login(user, token);
      await reload();
    } catch (err) {
      console.error('Sign up error:', err);
      alert(err.message || 'Sign up failed.');
    }
  };

  const handleCreateOrgSubmit = async (e) => {
    e.preventDefault();
    if (!newOrgName.trim() || !currentUser) return;
    try {
      const org = await createOrg(newOrgName.trim());
      await userService.addToOrganization(currentUser.id, org.id);

      // Refresh JWT so org_permissions include the new membership
      if (pendingPassword) {
        const res = await authService.login(currentUser.email, pendingPassword);
        const { user, token } = res.data || {};
        if (user && token) {
          login(user, token);
        }
        setPendingPassword('');
      }

      await reload();
    } catch (err) {
      console.error('Create organization failed:', err);
      alert(err.message || 'Failed to create organization.');
    }
  };

  if (auth === 'login') {
    return (
      <LoginPage
        onLoginSubmit={handleLoginSubmit}
        onNavigateToSignUp={() => setAuth('signup')}
      />
    );
  }

  if (auth === 'signup') {
    return (
      <SignUpPage
        onSignUpSubmit={handleSignUpSubmit}
        onNavigateToLogin={() => setAuth('login')}
      />
    );
  }

  if (auth === 'org-setup') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-4 py-12 transition-colors duration-300 font-sans">
        <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-lg p-8 sm:p-10 text-center space-y-6">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-primary-foreground font-black text-xl tracking-wider">T</div>
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-foreground">Welcome to TransitOps</h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Create an Organization to begin managing your fleet, drivers, and dispatches.
            </p>
          </div>
          <form onSubmit={handleCreateOrgSubmit} className="space-y-4 text-left">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block">Organization Name</label>
              <input
                type="text"
                value={newOrgName}
                onChange={e => setNewOrgName(e.target.value)}
                placeholder="e.g. Acme Logistics"
                className="w-full rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                required
              />
            </div>
            <Button type="submit" className="w-full h-9 text-xs">Create Organization</Button>
          </form>
          <button onClick={logout} className="text-[11px] text-muted-foreground hover:text-foreground underline cursor-pointer">
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen overflow-hidden bg-background text-foreground">
      <Shell
        darkMode={darkMode}
        onToggleTheme={toggleTheme}
        onLogout={() => { logout(); navigate('/'); }}
      />
    </div>
  );
}
