import React, { useState } from 'react';
import {
  Plus, Search, Pencil, Trash2, X,
  CheckCircle2, Clock, Ban, AlertCircle,
  ChevronUp, ChevronDown, Phone, Mail, Car
} from 'lucide-react';
import { Button } from './ui/button';
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem
} from './ui/select';
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell
} from './ui/table';

// ─── Data ─────────────────────────────────────────────────────────────────────

const INITIAL_DRIVERS = [
  { id: 'DRV-001', name: 'Alex Raven',    phone: '+91 98001 11001', email: 'alex.r@transitops.in',  licenseNo: 'DL-2021-MH01-001', licenseExpiry: '2027-03-15', status: 'On Duty',   assignedVehicle: 'VAN-01', tripsCompleted: 142, region: 'North', joinDate: '2021-04-10' },
  { id: 'DRV-002', name: 'John Mathews',  phone: '+91 98001 11002', email: 'john.m@transitops.in',  licenseNo: 'DL-2019-MH02-002', licenseExpiry: '2025-11-30', status: 'On Duty',   assignedVehicle: 'TRK-02', tripsCompleted: 310, region: 'South', joinDate: '2019-08-22' },
  { id: 'DRV-003', name: 'Priya Sharma',  phone: '+91 98001 11003', email: 'priya.s@transitops.in', licenseNo: 'DL-2022-MH03-003', licenseExpiry: '2028-06-20', status: 'Available', assignedVehicle: 'MIN-03', tripsCompleted: 88,  region: 'East',  joinDate: '2022-01-15' },
  { id: 'DRV-004', name: 'Sam Kumar',     phone: '+91 98001 11004', email: 'sam.k@transitops.in',   licenseNo: 'DL-2020-MH04-004', licenseExpiry: '2026-09-10', status: 'Off Duty',  assignedVehicle: '—',      tripsCompleted: 205, region: 'West',  joinDate: '2020-03-01' },
  { id: 'DRV-005', name: 'Riya Nair',     phone: '+91 98001 11005', email: 'riya.n@transitops.in',  licenseNo: 'DL-2023-MH05-005', licenseExpiry: '2029-02-28', status: 'Available', assignedVehicle: 'VAN-09', tripsCompleted: 45,  region: 'North', joinDate: '2023-06-01' },
  { id: 'DRV-006', name: 'Arjun Mehta',   phone: '+91 98001 11006', email: 'arjun.m@transitops.in', licenseNo: 'DL-2018-MH06-006', licenseExpiry: '2024-12-31', status: 'Suspended', assignedVehicle: '—',      tripsCompleted: 498, region: 'South', joinDate: '2018-11-20' },
  { id: 'DRV-007', name: 'Neha Patel',    phone: '+91 98001 11007', email: 'neha.p@transitops.in',  licenseNo: 'DL-2021-MH07-007', licenseExpiry: '2027-08-14', status: 'On Duty',   assignedVehicle: 'MIN-06', tripsCompleted: 167, region: 'East',  joinDate: '2021-09-05' },
  { id: 'DRV-008', name: 'Vikram Singh',  phone: '+91 98001 11008', email: 'vikram.s@transitops.in',licenseNo: 'DL-2017-MH08-008', licenseExpiry: '2025-04-22', status: 'Off Duty',  assignedVehicle: '—',      tripsCompleted: 621, region: 'West',  joinDate: '2017-06-30' },
  { id: 'DRV-009', name: 'Anita George',  phone: '+91 98001 11009', email: 'anita.g@transitops.in', licenseNo: 'DL-2022-MH09-009', licenseExpiry: '2028-11-05', status: 'Available', assignedVehicle: '—',      tripsCompleted: 73,  region: 'North', joinDate: '2022-07-18' },
  { id: 'DRV-010', name: 'Rahul Das',     phone: '+91 98001 11010', email: 'rahul.d@transitops.in', licenseNo: 'DL-2020-MH10-010', licenseExpiry: '2026-03-30', status: 'On Duty',   assignedVehicle: 'TRK-05', tripsCompleted: 289, region: 'South', joinDate: '2020-10-12' },
  { id: 'DRV-011', name: 'Fatima Khan',   phone: '+91 98001 11011', email: 'fatima.k@transitops.in',licenseNo: 'DL-2023-MH11-011', licenseExpiry: '2029-07-19', status: 'Available', assignedVehicle: 'MIN-10', tripsCompleted: 29,  region: 'East',  joinDate: '2023-03-22' },
  { id: 'DRV-012', name: 'Suresh Iyer',   phone: '+91 98001 11012', email: 'suresh.i@transitops.in',licenseNo: 'DL-2016-MH12-012', licenseExpiry: '2025-08-08', status: 'Suspended', assignedVehicle: '—',      tripsCompleted: 812, region: 'West',  joinDate: '2016-02-14' },
];

const STATUS_META = {
  'On Duty':   { bg: 'bg-emerald-500/10', text: 'text-emerald-600 dark:text-emerald-400', icon: CheckCircle2 },
  'Available': { bg: 'bg-sky-500/10',     text: 'text-sky-600 dark:text-sky-400',         icon: Clock        },
  'Off Duty':  { bg: 'bg-muted',          text: 'text-muted-foreground',                  icon: Clock        },
  'Suspended': { bg: 'bg-rose-500/10',    text: 'text-rose-600 dark:text-rose-400',       icon: Ban          },
};

const COLS = [
  { key: 'id',               label: 'Driver ID'        },
  { key: 'name',             label: 'Name'             },
  { key: 'status',           label: 'Status'           },
  { key: 'phone',            label: 'Phone'            },
  { key: 'licenseNo',        label: 'License No.'      },
  { key: 'licenseExpiry',    label: 'License Expiry'   },
  { key: 'assignedVehicle',  label: 'Assigned Vehicle' },
  { key: 'tripsCompleted',   label: 'Trips Done'       },
  { key: 'region',           label: 'Region'           },
  { key: 'joinDate',         label: 'Join Date'        },
];

const EMPTY_FORM = {
  id: '', name: '', phone: '', email: '', licenseNo: '', licenseExpiry: '',
  status: 'Available', assignedVehicle: '', tripsCompleted: 0, region: 'North', joinDate: ''
};

const inputCls  = 'w-full rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all';
const selectCls = `${inputCls} appearance-none cursor-pointer`;

// ─── Field helper ─────────────────────────────────────────────────────────────

function Field({ label, children }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block">{label}</label>
      {children}
    </div>
  );
}

// ─── Modal ────────────────────────────────────────────────────────────────────

function DriverModal({ driver, onClose, onSave }) {
  const [form, setForm] = useState(driver ?? EMPTY_FORM);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.id.trim() || !form.name.trim()) return;
    onSave(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm">
      <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border sticky top-0 bg-card z-10">
          <div>
            <p className="text-sm font-semibold text-foreground">{driver ? `Edit — ${driver.name}` : 'Add New Driver'}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">{driver ? 'Update driver details' : 'Register a driver to the fleet'}</p>
          </div>
          <button onClick={onClose} className="h-7 w-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Driver ID *">
              <input value={form.id} onChange={e => set('id', e.target.value)} placeholder="e.g. DRV-013" className={`${inputCls} font-mono`} required />
            </Field>
            <Field label="Full Name *">
              <input value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. John Doe" className={inputCls} required />
            </Field>
            <Field label="Phone">
              <input value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+91 98000 00000" className={inputCls} />
            </Field>
            <Field label="Email">
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="driver@company.in" className={inputCls} />
            </Field>
            <Field label="License No.">
              <input value={form.licenseNo} onChange={e => set('licenseNo', e.target.value)} placeholder="DL-YYYY-STXX-NNN" className={`${inputCls} font-mono`} />
            </Field>
            <Field label="License Expiry">
              <input type="date" value={form.licenseExpiry} onChange={e => set('licenseExpiry', e.target.value)} className={inputCls} />
            </Field>
            <Field label="Status">
              <select value={form.status} onChange={e => set('status', e.target.value)} className={selectCls}>
                {['Available','On Duty','Off Duty','Suspended'].map(s => <option key={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Assigned Vehicle">
              <input value={form.assignedVehicle} onChange={e => set('assignedVehicle', e.target.value)} placeholder="e.g. VAN-01 or —" className={`${inputCls} font-mono`} />
            </Field>
            <Field label="Region">
              <select value={form.region} onChange={e => set('region', e.target.value)} className={selectCls}>
                {['North','South','East','West'].map(r => <option key={r}>{r}</option>)}
              </select>
            </Field>
            <Field label="Join Date">
              <input type="date" value={form.joinDate} onChange={e => set('joinDate', e.target.value)} className={inputCls} />
            </Field>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1 border-t border-border">
            <Button type="button" variant="outline" size="sm" className="h-8 text-xs" onClick={onClose}>Cancel</Button>
            <Button type="submit" size="sm" className="h-8 text-xs">{driver ? 'Save Changes' : 'Add Driver'}</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Drivers Page ─────────────────────────────────────────────────────────────

export default function DriversPage() {
  const [drivers, setDrivers]           = useState(INITIAL_DRIVERS);
  const [search, setSearch]             = useState('');
  const [filterStatus, setFilterStatus] = useState('All Statuses');
  const [filterRegion, setFilterRegion] = useState('All Regions');
  const [sortKey, setSortKey]           = useState('id');
  const [sortAsc, setSortAsc]           = useState(true);
  const [modal, setModal]               = useState(null); // null | 'add' | driver obj

  const toggleSort = (key) => {
    if (sortKey === key) setSortAsc(a => !a);
    else { setSortKey(key); setSortAsc(true); }
  };

  const filtered = drivers
    .filter(d =>
      (filterStatus === 'All Statuses' || d.status === filterStatus) &&
      (filterRegion === 'All Regions'  || d.region === filterRegion) &&
      [d.id, d.name, d.licenseNo].some(s => s.toLowerCase().includes(search.toLowerCase()))
    )
    .sort((a, b) => {
      const [va, vb] = [String(a[sortKey] ?? ''), String(b[sortKey] ?? '')];
      return sortAsc ? va.localeCompare(vb, undefined, { numeric: true }) : vb.localeCompare(va, undefined, { numeric: true });
    });

  const handleSave = (form) => {
    setDrivers(ds => modal === 'add' ? [...ds, form] : ds.map(d => d.id === modal.id ? form : d));
    setModal(null);
  };

  const handleDelete = (id) =>
    window.confirm(`Remove driver ${id}?`) && setDrivers(ds => ds.filter(d => d.id !== id));

  const counts = Object.fromEntries(
    ['On Duty','Available','Off Duty','Suspended'].map(s => [s, drivers.filter(d => d.status === s).length])
  );

  // License expiry warning: within 90 days
  const isExpiringSoon = (dateStr) => {
    if (!dateStr) return false;
    const diff = (new Date(dateStr) - new Date()) / (1000 * 60 * 60 * 24);
    return diff >= 0 && diff <= 90;
  };

  return (
    <>
      {modal && (
        <DriverModal
          driver={modal === 'add' ? null : modal}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}

      <div className="flex-1 flex flex-col min-w-0">

        {/* ── Page header ─── */}
        <div className="px-6 py-5 border-b border-border">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h2 className="text-base font-bold text-foreground leading-none">Drivers</h2>
              <p className="text-[11px] text-muted-foreground mt-1">
                {drivers.length} registered · {counts['On Duty']} on duty · {counts['Available']} available
              </p>
            </div>
            <Button size="sm" className="h-8 text-xs gap-1.5" onClick={() => setModal('add')}>
              <Plus className="h-3.5 w-3.5" />
              Add Driver
            </Button>
          </div>

          {/* Clickable status chips */}
          <div className="flex items-center gap-2 mt-4 flex-wrap">
            {Object.entries(counts).map(([status, count]) => {
              const m = STATUS_META[status];
              const Icon = m.icon;
              const active = filterStatus === status;
              return (
                <button
                  key={status}
                  onClick={() => setFilterStatus(active ? 'All Statuses' : status)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-all ${m.bg} ${m.text} ${active ? 'ring-2 ring-current ring-offset-1 ring-offset-background' : 'opacity-70 hover:opacity-100'}`}
                >
                  <Icon className="h-3 w-3" />
                  {status} <span className="font-bold ml-0.5">{count}</span>
                </button>
              );
            })}
            {filterStatus !== 'All Statuses' && (
              <button onClick={() => setFilterStatus('All Statuses')} className="text-[11px] text-muted-foreground hover:text-foreground underline underline-offset-2 cursor-pointer ml-1">
                Clear
              </button>
            )}
          </div>
        </div>

        {/* ── Controls bar ─── */}
        <div className="flex items-center gap-2.5 px-6 py-3 border-b border-border bg-muted/10 flex-wrap">
          <div className="relative shrink-0">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search name, ID or license..."
              className="pl-8 pr-3 py-1.5 w-56 rounded-md border border-border bg-background text-xs placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
            />
          </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            {['All Statuses','On Duty','Available','Off Duty','Suspended'].map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterRegion} onValueChange={setFilterRegion}>
          <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
          <SelectContent>
            {['All Regions','North','South','East','West'].map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
          </SelectContent>
        </Select>
          <span className="text-[11px] text-muted-foreground ml-auto tabular-nums">
            {filtered.length} of {drivers.length}
          </span>
        </div>

        {/* ── Table card ─── */}
        <div className="p-6">
          <div className="bg-card border border-border rounded-xl overflow-hidden">

            {/* Card title */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
              <div>
                <h3 className="text-sm font-semibold text-foreground">Driver Registry</h3>
                <p className="text-[11px] text-muted-foreground mt-0.5">{filtered.length} of {drivers.length} drivers</p>
              </div>
            </div>

            {/* Fixed-height scrollable table — shows 10 rows then scrolls */}
            <div className="overflow-auto" style={{ maxHeight: '520px' }}>
              <Table>
                <TableHeader>
                  {/* Sticky header inside scroll area */}
                  <TableRow className="bg-muted/30 hover:bg-muted/30 sticky top-0 z-10">
                    {COLS.map(({ key, label }) => (
                      <TableHead
                        key={key}
                        className="whitespace-nowrap cursor-pointer select-none hover:text-foreground transition-colors bg-muted/30 backdrop-blur"
                        onClick={() => toggleSort(key)}
                      >
                        <span className="inline-flex items-center gap-1">
                          {label}
                          {sortKey === key
                            ? (sortAsc ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />)
                            : <ChevronDown className="h-3 w-3 opacity-20" />}
                        </span>
                      </TableHead>
                    ))}
                    <TableHead className="text-right bg-muted/30 backdrop-blur">Actions</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={COLS.length + 1} className="py-20 text-center text-sm text-muted-foreground">
                        No drivers match your current filters.
                      </TableCell>
                    </TableRow>
                  ) : filtered.map(d => {
                    const sm = STATUS_META[d.status];
                    const StatusIcon = sm.icon;
                    const expiring = isExpiringSoon(d.licenseExpiry);
                    return (
                      <TableRow key={d.id} className="group">
                        <TableCell className="font-mono font-semibold text-foreground whitespace-nowrap">{d.id}</TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium text-foreground whitespace-nowrap">{d.name}</span>
                            <span className="text-[10px] text-muted-foreground mt-0.5">{d.email}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${sm.bg} ${sm.text}`}>
                            <StatusIcon className="h-3 w-3" />
                            {d.status}
                          </span>
                        </TableCell>
                        <TableCell className="font-mono text-muted-foreground whitespace-nowrap text-xs">{d.phone}</TableCell>
                        <TableCell className="font-mono text-muted-foreground whitespace-nowrap text-xs">{d.licenseNo}</TableCell>
                        <TableCell className="whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span className={`font-mono text-xs ${expiring ? 'text-amber-500 font-semibold' : 'text-muted-foreground'}`}>
                              {d.licenseExpiry}
                            </span>
                            {expiring && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-500 font-semibold">
                                <AlertCircle className="h-3 w-3" /> Expiring
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {d.assignedVehicle !== '—' ? (
                            <span className="inline-flex items-center gap-1 text-xs font-mono bg-primary/10 text-primary px-2 py-0.5 rounded-md">
                              <Car className="h-3 w-3" />
                              {d.assignedVehicle}
                            </span>
                          ) : (
                            <span className="text-muted-foreground text-xs">—</span>
                          )}
                        </TableCell>
                        <TableCell className="font-mono text-muted-foreground text-center tabular-nums">{d.tripsCompleted}</TableCell>
                        <TableCell className="text-muted-foreground text-xs">{d.region}</TableCell>
                        <TableCell className="font-mono text-muted-foreground whitespace-nowrap text-xs">{d.joinDate}</TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground" onClick={() => setModal(d)}>
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(d.id)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Footer count */}
            <div className="px-5 py-2.5 border-t border-border bg-muted/10 flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">
                Showing {filtered.length} driver{filtered.length !== 1 ? 's' : ''}
              </span>
              <span className="text-[11px] text-muted-foreground">
                Scroll to see more ↓
              </span>
            </div>
          </div>
        </div>

      </div>
    </>
  );
}
