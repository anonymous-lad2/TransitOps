import React, { useState } from 'react';
import {
  Wrench, Plus, CheckCircle2, Clock, AlertCircle, ArrowRight, X, Search
} from 'lucide-react';
import { Button } from './ui/button';
import { Select } from './ui/select';
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell
} from './ui/table';

// ─── Data ─────────────────────────────────────────────────────────────────────

const SERVICE_TYPES = ['Oil Change', 'Tyre Replace', 'Engine Repair', 'Brake Service', 'Battery Replace', 'AC Repair', 'Body Work', 'Suspension', 'Transmission', 'General Inspection'];
const VEHICLE_IDS   = ['VAN-01', 'TRK-02', 'MIN-03', 'VAN-04', 'TRK-05', 'MIN-06', 'VAN-07', 'TRK-08', 'VAN-09', 'MIN-10'];

const INITIAL_LOGS = [
  { id: 'MNT-001', vehicle: 'VAN-05',  service: 'Oil Change',       cost: 2500,  date: '2026-07-07', status: 'In Shop',    notes: 'Routine oil change scheduled.' },
  { id: 'MNT-002', vehicle: 'TRK-11',  service: 'Engine Repair',    cost: 18000, date: '2026-07-05', status: 'Completed',  notes: 'Major engine overhaul.' },
  { id: 'MNT-003', vehicle: 'MIN-03',  service: 'Tyre Replace',     cost: 6200,  date: '2026-07-06', status: 'In Shop',    notes: 'All 4 tyres replaced.' },
  { id: 'MNT-004', vehicle: 'TRK-08',  service: 'Brake Service',    cost: 4500,  date: '2026-07-01', status: 'Completed',  notes: 'Front and rear brakes.' },
  { id: 'MNT-005', vehicle: 'VAN-01',  service: 'Battery Replace',  cost: 3800,  date: '2026-06-28', status: 'Completed',  notes: 'Old battery replaced.' },
  { id: 'MNT-006', vehicle: 'MIN-06',  service: 'AC Repair',        cost: 5500,  date: '2026-07-10', status: 'Pending',    notes: 'AC compressor issue.' },
  { id: 'MNT-007', vehicle: 'VAN-04',  service: 'Suspension',       cost: 9200,  date: '2026-07-08', status: 'In Shop',    notes: 'Rear suspension damaged.' },
];

const STATUS_META = {
  'In Shop':   { bg: 'bg-amber-500/10',   text: 'text-amber-600 dark:text-amber-400',   icon: Wrench        },
  'Completed': { bg: 'bg-emerald-500/10', text: 'text-emerald-600 dark:text-emerald-400',icon: CheckCircle2  },
  'Pending':   { bg: 'bg-sky-500/10',     text: 'text-sky-600 dark:text-sky-400',        icon: Clock         },
};

const EMPTY_FORM = { vehicle: '', serviceType: '', cost: '', date: '', status: 'In Shop', notes: '' };
const inputCls  = 'w-full rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all';
const selectCls = `${inputCls} appearance-none cursor-pointer`;

// ─── Maintenance Page ─────────────────────────────────────────────────────────

export default function MaintenancePage() {
  const [logs, setLogs]                 = useState(INITIAL_LOGS);
  const [form, setForm]                 = useState(EMPTY_FORM);
  const [search, setSearch]             = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [submitted, setSubmitted]       = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.vehicle || !form.serviceType || !form.cost || !form.date) return;
    const newLog = {
      id: `MNT-${String(logs.length + 1).padStart(3, '0')}`,
      vehicle: form.vehicle,
      service: form.serviceType,
      cost: Number(form.cost),
      date: form.date,
      status: form.status,
      notes: form.notes,
    };
    setLogs(l => [newLog, ...l]);
    setForm(EMPTY_FORM);
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
  };

  const toggleStatus = (id) => {
    setLogs(ls => ls.map(l => {
      if (l.id !== id) return l;
      const next = l.status === 'In Shop' ? 'Completed' : l.status === 'Pending' ? 'In Shop' : l.status;
      return { ...l, status: next };
    }));
  };

  const deleteLog = (id) =>
    window.confirm('Delete this maintenance record?') && setLogs(ls => ls.filter(l => l.id !== id));

  const filtered = logs.filter(l =>
    (filterStatus === 'All' || l.status === filterStatus) &&
    [l.vehicle, l.service, l.id].some(s => s.toLowerCase().includes(search.toLowerCase()))
  );

  const counts = {
    'In Shop':   logs.filter(l => l.status === 'In Shop').length,
    'Pending':   logs.filter(l => l.status === 'Pending').length,
    'Completed': logs.filter(l => l.status === 'Completed').length,
  };

  return (
    <div className="flex-1 flex flex-col min-w-0">

      {/* ── Page header ─── */}
      <div className="px-6 py-5 border-b border-border">
        <h2 className="text-base font-bold text-foreground leading-none">Maintenance</h2>
        <p className="text-[11px] text-muted-foreground mt-1">
          {logs.length} service records · {counts['In Shop']} in shop · {counts['Pending']} pending
        </p>
      </div>

      {/* ── Two-column layout ─── */}
      <div className="flex flex-1 min-h-0 flex-col lg:flex-row gap-0 divide-y lg:divide-y-0 lg:divide-x divide-border overflow-hidden">

        {/* ── LEFT: Log Form ─────────────────────────────── */}
        <div className="lg:w-80 xl:w-96 shrink-0 p-6 overflow-y-auto">
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            {/* Form header */}
            <div className="px-5 py-4 border-b border-border bg-muted/20">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-amber-500/10 flex items-center justify-center">
                  <Wrench className="h-3.5 w-3.5 text-amber-500" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Log Service Record</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">Create a new maintenance entry</p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              {/* Vehicle */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block">Vehicle *</label>
                <select value={form.vehicle} onChange={e => set('vehicle', e.target.value)} className={selectCls} required>
                  <option value="">Select vehicle…</option>
                  {VEHICLE_IDS.map(v => <option key={v}>{v}</option>)}
                </select>
              </div>

              {/* Service Type */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block">Service Type *</label>
                <select value={form.serviceType} onChange={e => set('serviceType', e.target.value)} className={selectCls} required>
                  <option value="">Select type…</option>
                  {SERVICE_TYPES.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>

              {/* Cost */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block">Cost (₹) *</label>
                <input
                  type="number" min="0" value={form.cost}
                  onChange={e => set('cost', e.target.value)}
                  placeholder="e.g. 2500"
                  className={`${inputCls} font-mono`}
                  required
                />
              </div>

              {/* Date */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block">Date *</label>
                <input type="date" value={form.date} onChange={e => set('date', e.target.value)} className={inputCls} required />
              </div>

              {/* Status */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block">Initial Status</label>
                <select value={form.status} onChange={e => set('status', e.target.value)} className={selectCls}>
                  {['Pending','In Shop','Completed'].map(s => <option key={s}>{s}</option>)}
                </select>
              </div>

              {/* Notes */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block">Notes</label>
                <textarea
                  value={form.notes} onChange={e => set('notes', e.target.value)}
                  placeholder="Optional service notes…"
                  rows={3}
                  className={`${inputCls} resize-none`}
                />
              </div>

              <Button type="submit" className="w-full h-9 text-xs gap-1.5">
                <Plus className="h-3.5 w-3.5" />
                Log Service Record
              </Button>

              {submitted && (
                <p className="text-[11px] text-emerald-500 text-center font-medium">
                  ✓ Record logged successfully
                </p>
              )}
            </form>

            {/* Business rules note */}
            <div className="px-5 pb-5 space-y-2">
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">Status Flow</p>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                  <span className="text-sky-500 font-semibold">Available</span>
                  <ArrowRight className="h-3 w-3 shrink-0" />
                  <span className="text-amber-500 font-semibold">In Shop</span>
                  <span className="text-muted-foreground/60 ml-1">on create</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                  <span className="text-amber-500 font-semibold">In Shop</span>
                  <ArrowRight className="h-3 w-3 shrink-0" />
                  <span className="text-emerald-500 font-semibold">Available</span>
                  <span className="text-muted-foreground/60 ml-1">on complete</span>
                </div>
              </div>
              <p className="text-[10px] text-muted-foreground/60 mt-2 leading-relaxed">
                Note: In Shop vehicles are removed from the dispatch pool.
              </p>
            </div>
          </div>
        </div>

        {/* ── RIGHT: Service Log table ────────────────────── */}
        <div className="flex-1 flex flex-col min-w-0 p-6 overflow-hidden">

          {/* Controls */}
          <div className="flex items-center gap-2.5 mb-4 flex-wrap">
            <div className="relative shrink-0">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
              <input
                value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search vehicle or service..."
                className="pl-8 pr-3 py-1.5 w-52 rounded-md border border-border bg-background text-xs placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
              />
            </div>
            {['All','In Shop','Pending','Completed'].map(s => {
              const active = filterStatus === s;
              const meta   = s !== 'All' ? STATUS_META[s] : null;
              return (
                <button
                  key={s}
                  onClick={() => setFilterStatus(s)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-all ${
                    active
                      ? meta
                        ? `${meta.bg} ${meta.text} ring-2 ring-current ring-offset-1 ring-offset-background`
                        : 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {s} {s !== 'All' && <span className="ml-0.5 font-bold">{counts[s] ?? 0}</span>}
                </button>
              );
            })}
            <span className="text-[11px] text-muted-foreground ml-auto tabular-nums shrink-0">
              {filtered.length} records
            </span>
          </div>

          {/* Table card */}
          <div className="bg-card border border-border rounded-xl overflow-hidden flex flex-col flex-1 min-h-0">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border shrink-0">
              <div>
                <h3 className="text-sm font-semibold text-foreground">Service Log</h3>
                <p className="text-[11px] text-muted-foreground mt-0.5">All maintenance records</p>
              </div>
            </div>

            <div className="overflow-auto flex-1" style={{ maxHeight: '480px' }}>
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    {['Record ID','Vehicle','Service Type','Cost (₹)','Date','Status','Notes',''].map((h, i) => (
                      <TableHead key={i} className={`whitespace-nowrap ${i === 7 ? 'text-right' : ''}`}>{h}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="py-16 text-center text-sm text-muted-foreground">
                        No maintenance records found.
                      </TableCell>
                    </TableRow>
                  ) : filtered.map(log => {
                    const sm = STATUS_META[log.status] ?? STATUS_META['Pending'];
                    const StatusIcon = sm.icon;
                    return (
                      <TableRow key={log.id} className="group">
                        <TableCell className="font-mono font-semibold text-foreground whitespace-nowrap text-xs">{log.id}</TableCell>
                        <TableCell className="font-mono font-semibold text-foreground whitespace-nowrap">{log.vehicle}</TableCell>
                        <TableCell className="text-muted-foreground whitespace-nowrap">{log.service}</TableCell>
                        <TableCell className="font-mono text-foreground tabular-nums whitespace-nowrap">
                          ₹{log.cost.toLocaleString('en-IN')}
                        </TableCell>
                        <TableCell className="font-mono text-muted-foreground whitespace-nowrap text-xs">{log.date}</TableCell>
                        <TableCell>
                          <button
                            onClick={() => toggleStatus(log.id)}
                            title="Click to advance status"
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-opacity hover:opacity-75 ${sm.bg} ${sm.text}`}
                          >
                            <StatusIcon className="h-3 w-3" />
                            {log.status}
                          </button>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-xs max-w-[200px] truncate">{log.notes || '—'}</TableCell>
                        <TableCell className="text-right">
                          <button
                            onClick={() => deleteLog(log.id)}
                            className="opacity-0 group-hover:opacity-100 transition-opacity h-6 w-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 ml-auto"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Footer */}
            <div className="px-5 py-2.5 border-t border-border bg-muted/10 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-4">
                {Object.entries(counts).map(([s, c]) => {
                  const m = STATUS_META[s];
                  return (
                    <span key={s} className={`text-[11px] font-semibold ${m.text}`}>
                      {c} {s}
                    </span>
                  );
                })}
              </div>
              <span className="text-[11px] text-muted-foreground">
                Total: ₹{logs.reduce((a, l) => a + l.cost, 0).toLocaleString('en-IN')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
