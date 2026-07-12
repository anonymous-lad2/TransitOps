import React, { useState, useEffect } from 'react';
import { Routes, Route, NavLink, useNavigate, Navigate } from 'react-router-dom';
import {
  LayoutDashboard, Truck, Users, MapPin, Wrench, Fuel, BarChart3, Settings,
  Search, LogOut, Sun, Moon, Bell, ChevronRight, CircleDot,
  CheckCircle2, Clock, Activity, Gauge
} from 'lucide-react';
import LoginPage from './components/LoginPage';
import SignUpPage from './components/SignUpPage';
import VehiclesPage from './components/VehiclesPage';
import DriversPage from './components/DriversPage';
import MaintenancePage from './components/MaintenancePage';
import TripsPage from './components/TripsPage';
import FuelExpensesPage from './components/FuelExpensesPage';
import AnalyticsPage from './components/AnalyticsPage';
import { Button } from './components/ui/button';
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem
} from './components/ui/select';
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell
} from './components/ui/table';
import { useAppContext } from './context/AppContext';
import { userService } from './services/userService';
import { vehicleService } from './services/vehicleService';

// ─── Static Data ──────────────────────────────────────────────────────────────

const sidebarItems = [
  { name: 'Dashboard',       path: '/',            icon: LayoutDashboard },
  { name: 'Fleet',           path: '/fleet',       icon: Truck           },
  { name: 'Drivers',         path: '/drivers',     icon: Users           },
  { name: 'Trips',           path: '/trips',       icon: MapPin          },
  { name: 'Maintenance',     path: '/maintenance', icon: Wrench          },
  { name: 'Fuel & Expenses', path: '/fuel',        icon: Fuel            },
  { name: 'Analytics',       path: '/analytics',   icon: BarChart3       },
  { name: 'Settings',        path: '/settings',    icon: Settings        },
];

const statusStyles = {
  'On Trip':    { bg: 'bg-sky-500/10',     text: 'text-sky-600 dark:text-sky-400'         },
  'Completed':  { bg: 'bg-emerald-500/10', text: 'text-emerald-600 dark:text-emerald-400' },
  'Dispatched': { bg: 'bg-primary/10',     text: 'text-primary'                            },
  'Draft':      { bg: 'bg-muted',          text: 'text-muted-foreground'                   },
  'Cancelled':  { bg: 'bg-destructive/10', text: 'text-destructive'                        },
};

// ─── Dashboard page ───────────────────────────────────────────────────────────

function Dashboard() {
  const { currentOrg } = useAppContext();
  const [vehicles, setVehicles] = useState([]);
  const [trips, setTrips] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(false);

  const [filterType,   setFilterType  ] = useState('All Types');
  const [filterStatus, setFilterStatus] = useState('All Statuses');
  const [filterRegion, setFilterRegion] = useState('All Regions');

  useEffect(() => {
    const loadDashboardData = async () => {
      if (!currentOrg) return;
      try {
        setLoading(true);
        // Load real vehicles from API
        const vehRes = await vehicleService.list(currentOrg.id);
        setVehicles(vehRes.data || []);

        // Load trips from localStorage
        const savedTrips = localStorage.getItem('transitops_trips');
        if (savedTrips) setTrips(JSON.parse(savedTrips));

        // Load drivers from localStorage
        const savedDrivers = localStorage.getItem('transitops_drivers');
        if (savedDrivers) setDrivers(JSON.parse(savedDrivers));
      } catch (err) {
        console.error('Failed to load dashboard metrics:', err);
      } finally {
        setLoading(false);
      }
    };
    loadDashboardData();
  }, [currentOrg]);

  // Compute dynamic KPI metrics
  const activeVehicles = vehicles.length;
  const availableVehicles = vehicles.filter(v => v.status === 'AVAILABLE').length;
  const inShopVehicles = vehicles.filter(v => v.status === 'IN_SHOP').length;
  const activeTripsCount = trips.filter(t => t.status === 'Dispatched').length;
  const pendingTripsCount = trips.filter(t => t.status === 'Draft').length;
  
  // Drivers on Duty (status: On Duty)
  const driversOnDuty = drivers.filter(d => d.status === 'On Duty').length;
  const totalDrivers = drivers.length;

  // Fleet Utilization (%)
  const utilization = activeVehicles > 0
    ? Math.round((vehicles.filter(v => v.status === 'ON_TRIP').length / activeVehicles) * 100)
    : 0;

  const kpis = [
    { label: 'Active Vehicles',   value: activeVehicles,       sub: `total fleet size`,             icon: Truck,        color: 'text-sky-500',     bg: 'bg-sky-500/10'     },
    { label: 'Available',         value: availableVehicles,    sub: `${availableVehicles} ready to deploy`, icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
    { label: 'In Maintenance',    value: inShopVehicles,       sub: `${inShopVehicles} in workshop`,         icon: Wrench,       color: 'text-amber-500',   bg: 'bg-amber-500/10'   },
    { label: 'Active Trips',      value: activeTripsCount,     sub: `${activeTripsCount} en route`,        icon: Activity,     color: 'text-primary',     bg: 'bg-primary/10'     },
    { label: 'Pending Trips',     value: pendingTripsCount,    sub: `${pendingTripsCount} queued`,          icon: Clock,        color: 'text-violet-500',  bg: 'bg-violet-500/10'  },
    { label: 'Drivers on Duty',   value: driversOnDuty,        sub: `of ${totalDrivers} registered staff`,   icon: Users,        color: 'text-cyan-500',    bg: 'bg-cyan-500/10'    },
    { label: 'Fleet Utilization', value: `${utilization}%`,   sub: `avg load factor`,              icon: Gauge,        color: 'text-rose-500',    bg: 'bg-rose-500/10'    },
  ];

  // Dynamic Fleet breakdown percentages
  const getBreakdownPct = (status) => {
    if (activeVehicles === 0) return 0;
    return (vehicles.filter(v => v.status === status).length / activeVehicles) * 100;
  };

  const breakdown = [
    { label: 'Available', count: availableVehicles, pct: getBreakdownPct('AVAILABLE'), color: 'bg-emerald-500', light: 'text-emerald-500' },
    { label: 'On Trip',   count: vehicles.filter(v => v.status === 'ON_TRIP').length, pct: getBreakdownPct('ON_TRIP'), color: 'bg-primary', light: 'text-primary' },
    { label: 'In Shop',   count: inShopVehicles, pct: getBreakdownPct('IN_SHOP'), color: 'bg-amber-500', light: 'text-amber-500' },
    { label: 'Retired',   count: vehicles.filter(v => v.status === 'RETIRED').length, pct: getBreakdownPct('RETIRED'), color: 'bg-rose-500', light: 'text-rose-500' },
  ];

  // FiltersRecent Trips Table logic
  const filteredRecentTrips = trips.slice(0, 5);

  return (
    <main className="flex-1 overflow-y-auto p-6 space-y-5">

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-[11px] text-muted-foreground font-medium shrink-0">Filters:</span>

        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            {['All Types','Van','Truck','Mini-bus'].map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            {['All Statuses','Available','On Trip','In Shop','Retired'].map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={filterRegion} onValueChange={setFilterRegion}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            {['All Regions','North','South','East','West'].map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
          </SelectContent>
        </Select>

        <Button variant="outline" size="sm" className="h-8 text-xs border-border shrink-0">Apply</Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3">
        {kpis.map(({ label, value, sub, icon: Icon, color, bg }) => (
          <div key={label} className="bg-card border border-border rounded-xl p-4 space-y-2.5 hover:shadow-sm hover:border-border/80 transition-all">
            <div className="flex items-center gap-3">
              <div className={`h-8 w-8 rounded-lg ${bg} flex items-center justify-center shrink-0`}>
                <Icon className={`h-4 w-4 ${color}`} />
              </div>
              <p className="text-2xl font-bold tracking-tight text-foreground leading-none">{value}</p>
            </div>
            <div>
              <p className="text-[12px] font-medium text-foreground leading-tight">{label}</p>
              <p className="text-[10px] text-muted-foreground/70 mt-0.5">{sub}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Fleet Breakdown strip */}
      <div className="bg-card border border-border rounded-xl px-5 py-4 flex items-center gap-6 flex-wrap">
        <div className="shrink-0">
          <p className="text-xs font-semibold text-foreground">Fleet Breakdown</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">{activeVehicles} vehicles total</p>
        </div>
        <div className="flex h-2 flex-1 min-w-[160px] rounded-full overflow-hidden gap-0.5 bg-muted">
          {activeVehicles === 0 ? (
            <div className="w-full bg-muted text-[10px] text-center text-muted-foreground leading-none py-0.5">No breakdown data available</div>
          ) : (
            breakdown.map(s => (
              <div key={s.label} className={`${s.color} first:rounded-l-full last:rounded-r-full`} style={{ width: `${s.pct}%` }} title={`${s.label}: ${s.count}`} />
            ))
          )}
        </div>
        <div className="flex items-center gap-4 flex-wrap shrink-0">
          {breakdown.map(s => (
            <div key={s.label} className="flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full shrink-0 ${s.color}`} />
              <span className="text-[11px] text-muted-foreground">{s.label}</span>
              <span className={`text-[11px] font-bold tabular-nums ${s.light}`}>{s.count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Trips */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Recent Trips</h2>
            <p className="text-[11px] text-muted-foreground mt-0.5">Latest dispatch activity</p>
          </div>
          <Button variant="ghost" size="sm" className="h-7 text-xs text-primary hover:bg-primary/10">
            View all <ChevronRight className="h-3 w-3 ml-0.5" />
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/20 hover:bg-muted/20">
              {['Trip ID','Route','Vehicle','Driver','Cargo','Status','ETA'].map(h => (
                <TableHead key={h} className="whitespace-nowrap">{h}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRecentTrips.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-12 text-center text-sm text-muted-foreground">
                  No data available
                </TableCell>
              </TableRow>
            ) : (
              filteredRecentTrips.map(row => {
                const s = statusStyles[row.status] || { bg: 'bg-muted', text: 'text-muted-foreground' };
                return (
                  <TableRow key={row.id}>
                    <TableCell className="font-mono font-semibold text-foreground whitespace-nowrap">{row.id}</TableCell>
                    <TableCell className="text-muted-foreground whitespace-nowrap">{row.source} → {row.destination}</TableCell>
                    <TableCell className="font-medium text-foreground whitespace-nowrap">{row.vehicle}</TableCell>
                    <TableCell className="text-muted-foreground whitespace-nowrap">{row.driver}</TableCell>
                    <TableCell className="font-mono text-muted-foreground whitespace-nowrap">{row.cargoWeight} kg</TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${s.bg} ${s.text}`}>
                        <CircleMarker className="h-2.5 w-2.5" />{row.status}
                      </span>
                    </TableCell>
                    <TableCell className="font-mono text-muted-foreground whitespace-nowrap">{row.eta}</TableCell>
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

function Shell({ darkMode, setDarkMode, onLogout }) {
  const { currentOrg, organizations, selectOrg } = useAppContext();

  return (
    <div className="flex min-h-screen">

      {/* Sidebar */}
      <aside className="w-56 shrink-0 hidden md:flex flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
        
        {/* Brand with Org Selector */}
        <div className="px-5 py-3 border-b border-sidebar-border shrink-0 space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-lg bg-sidebar-primary text-sidebar-primary-foreground font-extrabold text-sm grid place-items-center">T</div>
            <span className="font-bold text-sm tracking-tight">TransitOps</span>
          </div>
          
          {organizations.length > 0 && currentOrg && (
            <Select value={currentOrg.id} onValueChange={(id) => selectOrg(organizations.find(o => o.id === id))}>
              <SelectTrigger className="h-7 text-[11px] bg-muted/40 border-sidebar-border">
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

        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {sidebarItems.map(({ name, path, icon: Icon }) => (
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
            <div className="h-7 w-7 rounded-full bg-sidebar-primary text-sidebar-primary-foreground text-[10px] font-bold grid place-items-center shrink-0">RK</div>
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">Raven K.</p>
              <p className="text-[11px] text-sidebar-foreground/50 truncate">Dispatcher</p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={onLogout}
            className="w-full h-8 text-xs border-sidebar-border text-sidebar-foreground/70 hover:text-destructive hover:border-destructive/30 hover:bg-destructive/5">
            <LogOut className="h-3.5 w-3.5 mr-1.5" />Sign Out
          </Button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 shrink-0 border-b border-border bg-card/50 backdrop-blur sticky top-0 z-20 flex items-center justify-between px-6">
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
            <Button variant="outline" size="icon" className="h-8 w-8 border-border relative shrink-0">
              <Bell className="h-3.5 w-3.5" />
              <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-destructive" />
            </Button>
            <Button variant="outline" size="icon" className="h-8 w-8 border-border shrink-0" onClick={() => setDarkMode(d => !d)} id="theme-toggle-btn">
              {darkMode ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-indigo-400" />}
            </Button>
            <div className="flex items-center gap-2 pl-2.5 border-l border-border">
              <div className="h-7 w-7 rounded-full bg-primary text-primary-foreground text-[10px] font-bold grid place-items-center shrink-0">RK</div>
              <div className="hidden sm:block">
                <p className="text-xs font-semibold leading-none">Raven K.</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">Dispatcher</p>
              </div>
            </div>
          </div>
        </header>

        {/* Page content rendered here by router */}
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <Routes>
            <Route path="/"            element={<Dashboard />} />
            <Route path="/fleet"       element={<VehiclesPage />} />
            <Route path="/drivers"     element={<DriversPage />} />
            <Route path="/trips"       element={<TripsPage />} />
            <Route path="/maintenance" element={<MaintenancePage />} />
            <Route path="/fuel"        element={<FuelExpensesPage />} />
            <Route path="/analytics"   element={<AnalyticsPage />} />
            <Route path="/settings"    element={<ComingSoon title="Settings" />} />
            <Route path="*"            element={<Navigate to="/" replace />} />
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
  const [darkMode, setDarkMode] = useState(true);
  const navigate = useNavigate();

  // Onboarding Organization setup form values
  const [newOrgName, setNewOrgName] = useState('');

  // Sync auth view with context session (runs initially or when session changes)
  useEffect(() => {
    if (currentUser) {
      if (!currentOrg) {
        setAuth('org-setup');
      } else {
        setAuth('dashboard');
      }
    } else {
      setAuth('login');
    }
  }, [currentUser, currentOrg]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const handleLoginSubmit = async ({ email, password }) => {
    try {
      // API call: Fetch users to find matching email
      const res = await userService.list({ email });
      const foundUser = res.data?.find(u => u.email === email);
      if (foundUser) {
        login(foundUser);
      } else {
        alert('User not found. Please sign up first.');
      }
    } catch (err) {
      console.error('Login error:', err);
      alert(err.message || 'Login failed.');
    }
  };

  const handleSignUpSubmit = async ({ name, email, password }) => {
    try {
      // Split name into firstName & lastName
      const parts = name.trim().split(' ');
      const firstName = parts[0] || 'Dispatcher';
      const lastName = parts.slice(1).join(' ') || '';

      // Check if we need to create a default organization first if none exist
      let orgIdToLink = currentOrg?.id;
      if (!orgIdToLink) {
        const orgRes = await createOrg('Acme Transit');
        orgIdToLink = orgRes.id;
      }

      // Create new user in API
      const res = await userService.create({
        firstName,
        lastName,
        email,
        password,
        enabled: true,
        organizationId: orgIdToLink
      });

      login(res.data);
    } catch (err) {
      console.error('Sign up error:', err);
      alert(err.message || 'Sign up failed.');
    }
  };

  const handleCreateOrgSubmit = async (e) => {
    e.preventDefault();
    if (!newOrgName.trim()) return;
    try {
      const org = await createOrg(newOrgName.trim());
      // Link the current user to the new organization
      if (currentUser) {
        await userService.addToOrganization(currentUser.id, org.id);
        await reload();
      }
    } catch (err) {
      console.error('Create organization failed:', err);
      alert(err.message || 'Failed to create organization.');
    }
  };

  const devSwitcher = (
    <div className="fixed bottom-5 right-5 z-50 flex items-center gap-1 bg-card border border-border shadow-lg rounded-xl p-1.5">
      <span className="text-[9px] font-bold uppercase text-muted-foreground px-2 tracking-widest">View</span>
      {['login', 'signup', 'dashboard'].map(v => (
        <Button key={v} size="sm" variant={auth === v ? 'default' : 'ghost'}
          className="h-7 text-[11px] rounded-md capitalize"
          onClick={() => {
            if (v === 'dashboard') {
              setAuth('dashboard');
            } else {
              setAuth(v);
            }
          }}>
          {v}
        </Button>
      ))}
    </div>
  );

  if (auth === 'login') {
    return (
      <div className="relative min-h-screen">
        <LoginPage
          onLoginSubmit={handleLoginSubmit}
          onNavigateToSignUp={() => setAuth('signup')}
        />
        {devSwitcher}
      </div>
    );
  }

  if (auth === 'signup') {
    return (
      <div className="relative min-h-screen">
        <SignUpPage
          onSignUpSubmit={handleSignUpSubmit}
          onNavigateToLogin={() => setAuth('login')}
        />
        {devSwitcher}
      </div>
    );
  }

  if (auth === 'org-setup') {
    return (
      <div className="relative min-h-screen">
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
        {devSwitcher}
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-background text-foreground transition-colors duration-300">
      <Shell
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        onLogout={() => { logout(); navigate('/'); }}
      />
      {devSwitcher}
    </div>
  );
}

// ─── Helper components ─────────────────────────────────────────────────────────
function CircleMarker({ className }) {
  return (
    <span className={`inline-block h-2 w-2 rounded-full shrink-0 ${className}`} />
  );
}
