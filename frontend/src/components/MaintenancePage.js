import React, { useState, useEffect } from 'react';
import {
  Wrench, Plus, CheckCircle2, Clock, ArrowRight, X, Search, RefreshCw, AlertTriangle
} from 'lucide-react';
import { Button } from './ui/button';
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell
} from './ui/table';
import { vehicleService } from '../services/vehicleService';
import { maintenanceLogService } from '../services/maintenanceLogService';
import { useAppContext } from '../context/AppContext';
import { Pagination, DEFAULT_PAGE_SIZE } from './ui/pagination';

const SERVICE_TYPES = [
  'Oil Change', 'Tyre Replace', 'Engine Repair', 'Brake Service',
  'Battery Replace', 'AC Repair', 'Body Work', 'Suspension', 'Transmission', 'General Inspection'
];

const STATUS_META = {
  OPEN: { bg: 'bg-amber-500/10', text: 'text-amber-600 dark:text-amber-400', icon: Wrench, label: 'Open' },
  CLOSED: { bg: 'bg-emerald-500/10', text: 'text-emerald-600 dark:text-emerald-400', icon: CheckCircle2, label: 'Closed' },
};

const EMPTY_FORM = { vehicleId: '', maintenanceType: '', cost: '', startDate: '', status: 'OPEN', description: '' };
const inputCls = 'w-full rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all';
const selectCls = `${inputCls} appearance-none cursor-pointer`;

export default function MaintenancePage() {
  const { currentOrg, currentUser } = useAppContext();
  const [vehicles, setVehicles] = useState([]);
  const [logs, setLogs] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [statusCounts, setStatusCounts] = useState({ OPEN: 0, CLOSED: 0 });
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const fetchCounts = async () => {
    if (!currentOrg) return;
    try {
      const res = await maintenanceLogService.list(currentOrg.id, { size: 100 });
      const all = res.data || [];
      setStatusCounts({
        OPEN: all.filter((l) => l.status === 'OPEN').length,
        CLOSED: all.filter((l) => l.status === 'CLOSED').length,
      });
    } catch (_) { /* ignore */ }
  };

  const fetchLogs = async () => {
    if (!currentOrg) return;
    try {
      setLoading(true);
      setApiError(null);
      const params = { page, size: DEFAULT_PAGE_SIZE };
      if (filterStatus !== 'All') params.status = filterStatus;
      if (debouncedSearch) params.search = debouncedSearch;
      const mRes = await maintenanceLogService.list(currentOrg.id, params);
      setLogs(mRes.data || []);
      setTotal(mRes.paging?.totalElements ?? (mRes.data || []).length);
    } catch (err) {
      console.error('Failed to load maintenance:', err);
      setApiError(err.message || 'Failed to load maintenance logs.');
    } finally {
      setLoading(false);
    }
  };

  const loadData = async () => {
    if (!currentOrg) return;
    try {
      setLoading(true);
      setApiError(null);
      const vRes = await vehicleService.list(currentOrg.id, { size: 100 });
      setVehicles(vRes.data || []);
      await Promise.all([fetchLogs(), fetchCounts()]);
    } catch (err) {
      console.error('Failed to load maintenance:', err);
      setApiError(err.message || 'Failed to load maintenance logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!currentOrg) return;
    vehicleService.list(currentOrg.id, { size: 100 })
      .then((vRes) => setVehicles(vRes.data || []))
      .catch(() => {});
    fetchCounts();
  }, [currentOrg]);

  useEffect(() => {
    setPage(0);
  }, [currentOrg, filterStatus, debouncedSearch]);

  useEffect(() => {
    fetchLogs();
  }, [currentOrg, filterStatus, debouncedSearch, page]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentOrg || !form.vehicleId || !form.startDate) return;
    try {
      await maintenanceLogService.create({
        organizationId: currentOrg.id,
        createdByUserId: currentUser?.id || null,
        vehicleId: form.vehicleId,
        maintenanceType: form.maintenanceType || null,
        description: form.description || null,
        cost: form.cost === '' ? null : parseFloat(form.cost),
        status: form.status,
        startDate: form.startDate,
      });
      setForm(EMPTY_FORM);
      setSubmitted(true);
      setTimeout(() => setSubmitted(false), 2500);
      await Promise.all([fetchLogs(), fetchCounts()]);
    } catch (err) {
      setApiError(err.message || 'Failed to create maintenance log.');
    }
  };

  const toggleStatus = async (log) => {
    if (!currentOrg || log.status === 'CLOSED') return;
    try {
      await maintenanceLogService.update(log.id, {
        ...log,
        status: 'CLOSED',
        endDate: new Date().toISOString().slice(0, 10),
      });
      await Promise.all([fetchLogs(), fetchCounts()]);
    } catch (err) {
      setApiError(err.message || 'Failed to update status.');
    }
  };

  const deleteLog = async (id) => {
    if (!currentOrg || !window.confirm('Delete this maintenance record?')) return;
    try {
      await maintenanceLogService.delete(id, currentOrg.id);
      await Promise.all([fetchLogs(), fetchCounts()]);
    } catch (err) {
      setApiError(err.message || 'Delete failed.');
    }
  };

  const counts = statusCounts;

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <div className="px-6 py-5 border-b border-border flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-foreground leading-none">Maintenance</h2>
          <p className="text-[11px] text-muted-foreground mt-1">
            {logs.length} service records · {counts.OPEN} open · {counts.CLOSED} closed
          </p>
        </div>
        <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={loadData} disabled={loading}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {apiError && (
        <div className="mx-6 mt-3 flex items-center gap-2 text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          {apiError}
        </div>
      )}

      <div className="flex flex-1 min-h-0 flex-col lg:flex-row gap-0 divide-y lg:divide-y-0 lg:divide-x divide-border overflow-hidden">
        <div className="lg:w-80 xl:w-96 shrink-0 p-6 overflow-y-auto">
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-border bg-muted/20">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-amber-500/10 flex items-center justify-center">
                  <Wrench className="h-3.5 w-3.5 text-amber-500" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Log Service Record</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">Creates via API</p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block">Vehicle *</label>
                <select value={form.vehicleId} onChange={(e) => set('vehicleId', e.target.value)} className={selectCls} required>
                  <option value="">Select vehicle…</option>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>{v.registrationNumber} — {v.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block">Service Type</label>
                <select value={form.maintenanceType} onChange={(e) => set('maintenanceType', e.target.value)} className={selectCls}>
                  <option value="">Select type…</option>
                  {SERVICE_TYPES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block">Cost (₹)</label>
                <input type="number" min="0" value={form.cost} onChange={(e) => set('cost', e.target.value)} className={`${inputCls} font-mono`} />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block">Start Date *</label>
                <input type="date" value={form.startDate} onChange={(e) => set('startDate', e.target.value)} className={inputCls} required />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block">Status</label>
                <select value={form.status} onChange={(e) => set('status', e.target.value)} className={selectCls}>
                  <option value="OPEN">Open</option>
                  <option value="CLOSED">Closed</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block">Notes</label>
                <textarea value={form.description} onChange={(e) => set('description', e.target.value)} rows={3} className={`${inputCls} resize-none`} />
              </div>
              <Button type="submit" className="w-full h-9 text-xs gap-1.5" disabled={!currentOrg}>
                <Plus className="h-3.5 w-3.5" />
                Log Service Record
              </Button>
              {submitted && <p className="text-[11px] text-emerald-500 text-center font-medium">✓ Record saved</p>}
            </form>

            <div className="px-5 pb-5 space-y-2">
              <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">Status Flow</p>
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <span className="text-amber-500 font-semibold">Open</span>
                <ArrowRight className="h-3 w-3 shrink-0" />
                <span className="text-emerald-500 font-semibold">Closed</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 flex flex-col min-w-0 p-6 overflow-hidden">
          <div className="flex items-center gap-2.5 mb-4 flex-wrap">
            <div className="relative shrink-0">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search vehicle or service..."
                className="pl-8 pr-3 py-1.5 w-52 rounded-md border border-border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            {['All', 'OPEN', 'CLOSED'].map((s) => {
              const active = filterStatus === s;
              const meta = s !== 'All' ? STATUS_META[s] : null;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setFilterStatus(s)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-all ${
                    active
                      ? meta
                        ? `${meta.bg} ${meta.text} ring-2 ring-current ring-offset-1 ring-offset-background`
                        : 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {s === 'All' ? 'All' : STATUS_META[s].label}{' '}
                  {s !== 'All' && <span className="ml-0.5 font-bold">{counts[s] ?? 0}</span>}
                </button>
              );
            })}
          </div>

          <div className="bg-card border border-border rounded-xl overflow-hidden flex flex-col flex-1 min-h-0">
            <div className="overflow-auto flex-1" style={{ maxHeight: '480px' }}>
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    {['Vehicle', 'Service', 'Cost', 'Start', 'Status', 'Notes', ''].map((h, i) => (
                      <TableHead key={i} className="whitespace-nowrap">{h}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="py-16 text-center text-sm text-muted-foreground">Loading...</TableCell>
                    </TableRow>
                  ) : logs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="py-16 text-center text-sm text-muted-foreground">No maintenance records found.</TableCell>
                    </TableRow>
                  ) : (
                    logs.map((log) => {
                      const sm = STATUS_META[log.status] || STATUS_META.OPEN;
                      const StatusIcon = sm.icon;
                      return (
                        <TableRow key={log.id} className="group">
                          <TableCell className="font-mono font-semibold text-xs">
                            {log.vehicleRegistrationNumber || log.vehicleName || log.vehicleId?.slice(0, 8)}
                          </TableCell>
                          <TableCell className="text-muted-foreground whitespace-nowrap">{log.maintenanceType || '—'}</TableCell>
                          <TableCell className="font-mono tabular-nums">
                            {log.cost != null ? `₹${Number(log.cost).toLocaleString('en-IN')}` : '—'}
                          </TableCell>
                          <TableCell className="font-mono text-muted-foreground text-xs">{log.startDate}</TableCell>
                          <TableCell>
                            <button
                              type="button"
                              onClick={() => toggleStatus(log)}
                              title={log.status === 'OPEN' ? 'Mark closed' : 'Closed'}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${sm.bg} ${sm.text}`}
                            >
                              <StatusIcon className="h-3 w-3" />
                              {sm.label}
                            </button>
                          </TableCell>
                          <TableCell className="text-muted-foreground text-xs max-w-[200px] truncate">{log.description || '—'}</TableCell>
                          <TableCell className="text-right">
                            <button
                              type="button"
                              onClick={() => deleteLog(log.id)}
                              className="opacity-0 group-hover:opacity-100 transition-opacity h-6 w-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 ml-auto"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
            <div className="px-5 border-t border-border bg-muted/10 shrink-0">
              <div className="flex items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-4">
                  {Object.entries(counts).map(([s, c]) => (
                    <span key={s} className={`text-[11px] font-semibold ${STATUS_META[s].text}`}>
                      {c} {STATUS_META[s].label}
                    </span>
                  ))}
                </div>
                <span className="text-[11px] text-muted-foreground">
                  Page total: ₹{logs.reduce((a, l) => a + Number(l.cost || 0), 0).toLocaleString('en-IN')}
                </span>
              </div>
              <Pagination
                page={page}
                pageSize={DEFAULT_PAGE_SIZE}
                totalElements={total}
                onPageChange={setPage}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
