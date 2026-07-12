import React, { useState } from 'react';
import {
  Plus, Search, Pencil, Trash2, X,
  CheckCircle2, Wrench, Ban, Truck,
  ChevronUp, ChevronDown
} from 'lucide-react';
import { Button } from './ui/button';
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem
} from './ui/select';
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell
} from './ui/table';

// ─── Data ─────────────────────────────────────────────────────────────────────

const INITIAL_VEHICLES = [
  { id: 'VAN-01',  type: 'Van',      make: 'Ford Transit',    year: 2021, capacity: '1,200 kg', seats: 3,  odometer: '48,320 km',   status: 'Available', lastService: '2026-06-10', region: 'North' },
  { id: 'TRK-02',  type: 'Truck',    make: 'Tata 407',        year: 2019, capacity: '4,000 kg', seats: 2,  odometer: '92,150 km',   status: 'On Trip',   lastService: '2026-05-22', region: 'South' },
  { id: 'MIN-03',  type: 'Mini-bus', make: 'Toyota Coaster',  year: 2022, capacity: '800 kg',   seats: 22, odometer: '31,870 km',   status: 'Available', lastService: '2026-06-30', region: 'East'  },
  { id: 'VAN-04',  type: 'Van',      make: 'Mercedes Vito',   year: 2020, capacity: '1,000 kg', seats: 3,  odometer: '61,200 km',   status: 'In Shop',   lastService: '2026-04-18', region: 'West'  },
  { id: 'TRK-05',  type: 'Truck',    make: 'Ashok Leyland',   year: 2018, capacity: '8,000 kg', seats: 2,  odometer: '1,34,500 km', status: 'Available', lastService: '2026-03-05', region: 'North' },
  { id: 'MIN-06',  type: 'Mini-bus', make: 'Isuzu NLR',       year: 2023, capacity: '600 kg',   seats: 16, odometer: '14,300 km',   status: 'On Trip',   lastService: '2026-07-01', region: 'South' },
  { id: 'VAN-07',  type: 'Van',      make: 'Ford Transit',    year: 2020, capacity: '1,200 kg', seats: 3,  odometer: '55,800 km',   status: 'Retired',   lastService: '2025-12-10', region: 'East'  },
  { id: 'TRK-08',  type: 'Truck',    make: 'Tata 1109',       year: 2017, capacity: '6,000 kg', seats: 2,  odometer: '2,10,000 km', status: 'In Shop',   lastService: '2026-05-01', region: 'West'  },
  { id: 'VAN-09',  type: 'Van',      make: 'Renault Master',  year: 2022, capacity: '1,400 kg', seats: 3,  odometer: '22,600 km',   status: 'Available', lastService: '2026-06-15', region: 'North' },
  { id: 'MIN-10',  type: 'Mini-bus', make: 'Toyota HiAce',    year: 2021, capacity: '700 kg',   seats: 14, odometer: '38,900 km',   status: 'Available', lastService: '2026-06-28', region: 'South' },
];

const STATUS_META = {
  'Available': { bg: 'bg-emerald-500/10', text: 'text-emerald-600 dark:text-emerald-400', icon: CheckCircle2 },
  'On Trip':   { bg: 'bg-sky-500/10',    text: 'text-sky-600 dark:text-sky-400',         icon: Truck        },
  'In Shop':   { bg: 'bg-amber-500/10',  text: 'text-amber-600 dark:text-amber-400',     icon: Wrench       },
  'Retired':   { bg: 'bg-rose-500/10',   text: 'text-rose-600 dark:text-rose-400',       icon: Ban          },
};

const COLS = [
  { key: 'id',          label: 'Vehicle No.'  },
  { key: 'status',      label: 'Status'       },
  { key: 'type',        label: 'Type'         },
  { key: 'make',        label: 'Make / Model' },
  { key: 'year',        label: 'Year'         },
  { key: 'capacity',    label: 'Capacity'     },
  { key: 'seats',       label: 'Seats'        },
  { key: 'odometer',    label: 'Odometer'     },
  { key: 'region',      label: 'Region'       },
  { key: 'lastService', label: 'Last Service' },
];

const EMPTY_FORM = { id: '', type: 'Van', make: '', year: '', capacity: '', seats: '', odometer: '', status: 'Available', region: 'North', lastService: '' };
const inputCls  = 'w-full rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all';
const selectCls = `${inputCls} appearance-none cursor-pointer`;

// ─── Modal ────────────────────────────────────────────────────────────────────

function Field({ label, children }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block">{label}</label>
      {children}
    </div>
  );
}

function VehicleModal({ vehicle, onClose, onSave }) {
  const [form, setForm] = useState(vehicle ?? EMPTY_FORM);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.id.trim() || !form.make.trim()) return;
    onSave(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm">
      <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg mx-4">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <p className="text-sm font-semibold text-foreground">{vehicle ? `Edit — ${vehicle.id}` : 'Add New Vehicle'}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">{vehicle ? 'Update vehicle details' : 'Register a vehicle to the fleet'}</p>
          </div>
          <button onClick={onClose} className="h-7 w-7 rounded-md flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Vehicle No. *"><input value={form.id} onChange={e => set('id', e.target.value)} placeholder="e.g. VAN-11" className={`${inputCls} font-mono`} required /></Field>
            <Field label="Type *">
              <select value={form.type} onChange={e => set('type', e.target.value)} className={selectCls}>
                {['Van','Truck','Mini-bus','Pickup','Heavy'].map(t => <option key={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="Make / Model *"><input value={form.make} onChange={e => set('make', e.target.value)} placeholder="e.g. Ford Transit" className={inputCls} required /></Field>
            <Field label="Year"><input type="number" value={form.year} onChange={e => set('year', e.target.value)} placeholder="2022" min="2000" max="2030" className={inputCls} /></Field>
            <Field label="Capacity"><input value={form.capacity} onChange={e => set('capacity', e.target.value)} placeholder="e.g. 1,200 kg" className={inputCls} /></Field>
            <Field label="Seats"><input type="number" value={form.seats} onChange={e => set('seats', e.target.value)} placeholder="3" className={inputCls} /></Field>
            <Field label="Odometer"><input value={form.odometer} onChange={e => set('odometer', e.target.value)} placeholder="e.g. 48,320 km" className={`${inputCls} font-mono`} /></Field>
            <Field label="Status">
              <select value={form.status} onChange={e => set('status', e.target.value)} className={selectCls}>
                {['Available','On Trip','In Shop','Retired'].map(s => <option key={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Region">
              <select value={form.region} onChange={e => set('region', e.target.value)} className={selectCls}>
                {['North','South','East','West'].map(r => <option key={r}>{r}</option>)}
              </select>
            </Field>
            <Field label="Last Service"><input type="date" value={form.lastService} onChange={e => set('lastService', e.target.value)} className={inputCls} /></Field>
          </div>
          <div className="flex items-center justify-end gap-2 pt-1 border-t border-border">
            <Button type="button" variant="outline" size="sm" className="h-8 text-xs" onClick={onClose}>Cancel</Button>
            <Button type="submit" size="sm" className="h-8 text-xs">{vehicle ? 'Save Changes' : 'Add Vehicle'}</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Vehicles Page ────────────────────────────────────────────────────────────

export default function VehiclesPage() {
  const [vehicles, setVehicles]         = useState(INITIAL_VEHICLES);
  const [search, setSearch]             = useState('');
  const [filterType, setFilterType]     = useState('All Types');
  const [filterStatus, setFilterStatus] = useState('All Statuses');
  const [sortKey, setSortKey]           = useState('id');
  const [sortAsc, setSortAsc]           = useState(true);
  const [modal, setModal]               = useState(null);

  const toggleSort = (key) => {
    if (sortKey === key) setSortAsc(a => !a);
    else { setSortKey(key); setSortAsc(true); }
  };

  const filtered = vehicles
    .filter(v =>
      (filterType   === 'All Types'    || v.type   === filterType)   &&
      (filterStatus === 'All Statuses' || v.status === filterStatus) &&
      [v.id, v.make].some(s => s.toLowerCase().includes(search.toLowerCase()))
    )
    .sort((a, b) => {
      const [va, vb] = [String(a[sortKey] ?? ''), String(b[sortKey] ?? '')];
      return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
    });

  const handleSave = (form) => {
    setVehicles(vs => modal === 'add' ? [...vs, form] : vs.map(v => v.id === modal.id ? form : v));
    setModal(null);
  };

  const handleDelete = (id) =>
    window.confirm(`Remove ${id} from fleet?`) && setVehicles(vs => vs.filter(v => v.id !== id));

  const counts = Object.fromEntries(
    ['Available','On Trip','In Shop','Retired'].map(s => [s, vehicles.filter(v => v.status === s).length])
  );

  return (
    <>
      {modal && (
        <VehicleModal
          vehicle={modal === 'add' ? null : modal}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}

      <div className="flex-1 flex flex-col min-w-0">

        {/* ── Page header ─── */}
        <div className="px-6 py-5 border-b border-border">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h2 className="text-base font-bold text-foreground leading-none">Fleet Vehicles</h2>
              <p className="text-[11px] text-muted-foreground mt-1">{vehicles.length} vehicles · {counts['Available']} available</p>
            </div>
            <Button size="sm" className="h-8 text-xs gap-1.5" onClick={() => setModal('add')}>
              <Plus className="h-3.5 w-3.5" />
              Add Vehicle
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
              placeholder="Search ID or model..."
              className="pl-8 pr-3 py-1.5 w-52 rounded-md border border-border bg-background text-xs placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
            />
          </div>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
          <SelectContent>
            {['All Types','Van','Truck','Mini-bus','Pickup','Heavy'].map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            {['All Statuses','Available','On Trip','In Shop','Retired'].map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
          </SelectContent>
        </Select>
          <span className="text-[11px] text-muted-foreground ml-auto tabular-nums">
            {filtered.length} of {vehicles.length}
          </span>
        </div>

        {/* ── Table card ─── */}
        <div className="p-6">
          <div className="bg-card border border-border rounded-xl overflow-hidden">

            {/* Card title bar */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
              <div>
                <h3 className="text-sm font-semibold text-foreground">Vehicle Registry</h3>
                <p className="text-[11px] text-muted-foreground mt-0.5">{filtered.length} of {vehicles.length} vehicles</p>
              </div>
            </div>

            {/* Shadcn Table */}
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  {COLS.map(({ key, label }) => (
                    <TableHead
                      key={key}
                      className="whitespace-nowrap cursor-pointer select-none hover:text-foreground transition-colors"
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
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={COLS.length + 1} className="py-20 text-center text-sm text-muted-foreground">
                      No vehicles match your current filters.
                    </TableCell>
                  </TableRow>
                ) : filtered.map(v => {
                  const sm = STATUS_META[v.status];
                  const StatusIcon = sm.icon;
                  return (
                    <TableRow key={v.id} className="group">
                      <TableCell className="font-mono font-semibold text-foreground whitespace-nowrap">{v.id}</TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${sm.bg} ${sm.text}`}>
                          <StatusIcon className="h-3 w-3" />
                          {v.status}
                        </span>
                      </TableCell>
                      <TableCell className="text-muted-foreground whitespace-nowrap">{v.type}</TableCell>
                      <TableCell className="font-medium text-foreground whitespace-nowrap">{v.make}</TableCell>
                      <TableCell className="font-mono text-muted-foreground">{v.year}</TableCell>
                      <TableCell className="font-mono text-muted-foreground whitespace-nowrap">{v.capacity}</TableCell>
                      <TableCell className="font-mono text-muted-foreground text-center">{v.seats}</TableCell>
                      <TableCell className="font-mono text-muted-foreground whitespace-nowrap">{v.odometer}</TableCell>
                      <TableCell className="text-muted-foreground">{v.region}</TableCell>
                      <TableCell className="font-mono text-muted-foreground whitespace-nowrap">{v.lastService}</TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground" onClick={() => setModal(v)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(v.id)}>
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
        </div>

      </div>
    </>
  );
}
