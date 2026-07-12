import React, { useState, useEffect } from 'react';
import {
  Plus, Search, Pencil, Trash2,
  CheckCircle2, Clock, Ban,
  ChevronUp, ChevronDown, RefreshCw, AlertTriangle
} from 'lucide-react';
import { Button } from './ui/button';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select';
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell
} from './ui/table';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from './ui/dialog';
import { driverService } from '../services/driverService';
import { useAppContext } from '../context/AppContext';
import { Pagination, DEFAULT_PAGE_SIZE } from './ui/pagination';

const STATUS_META = {
  AVAILABLE: { bg: 'bg-sky-500/10', text: 'text-sky-600 dark:text-sky-400', icon: Clock, label: 'Available' },
  ON_TRIP: { bg: 'bg-emerald-500/10', text: 'text-emerald-600 dark:text-emerald-400', icon: CheckCircle2, label: 'On Trip' },
  OFF_DUTY: { bg: 'bg-muted', text: 'text-muted-foreground', icon: Clock, label: 'Off Duty' },
  SUSPENDED: { bg: 'bg-rose-500/10', text: 'text-rose-600 dark:text-rose-400', icon: Ban, label: 'Suspended' },
};

const COLS = [
  { key: 'name', label: 'Name' },
  { key: 'status', label: 'Status' },
  { key: 'contactNumber', label: 'Phone' },
  { key: 'licenseNumber', label: 'License No.' },
  { key: 'licenseCategory', label: 'Category' },
  { key: 'licenseExpiryDate', label: 'License Expiry' },
  { key: 'safetyScore', label: 'Safety Score' },
];

const EMPTY_FORM = {
  name: '',
  contactNumber: '',
  licenseNumber: '',
  licenseCategory: 'LMV',
  licenseExpiryDate: '',
  safetyScore: '80',
  status: 'AVAILABLE',
};

const inputCls = 'w-full rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all';
const selectCls = `${inputCls} appearance-none cursor-pointer`;

function Field({ label, error, children }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block">{label}</label>
      {children}
      {error && <p className="text-[10px] text-destructive font-medium">{error}</p>}
    </div>
  );
}

export default function DriversPage() {
  const { currentOrg, currentUser } = useAppContext();
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('All Statuses');
  const [sortKey, setSortKey] = useState('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(0);
  const [totalMatched, setTotalMatched] = useState(0);
  const [driverTotal, setDriverTotal] = useState(0);
  const [statusCounts, setStatusCounts] = useState({
    AVAILABLE: 0, ON_TRIP: 0, OFF_DUTY: 0, SUSPENDED: 0,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [form, setForm] = useState(EMPTY_FORM);
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const fetchStatusCounts = async () => {
    if (!currentOrg) return;
    try {
      const res = await driverService.list(currentOrg.id, { size: 100 });
      const all = res.data || [];
      setDriverTotal(res.paging?.totalElements ?? all.length);
      setStatusCounts(
        Object.fromEntries(
          Object.keys(STATUS_META).map((s) => [s, all.filter((d) => d.status === s).length])
        )
      );
    } catch (_) { /* ignore */ }
  };

  const fetchDrivers = async () => {
    if (!currentOrg) return;
    try {
      setLoading(true);
      setApiError(null);
      const params = {
        page,
        size: DEFAULT_PAGE_SIZE,
        sort: `${sortKey},${sortAsc ? 'asc' : 'desc'}`,
      };
      if (filterStatus !== 'All Statuses') params.status = filterStatus;
      if (debouncedSearch) params.search = debouncedSearch;
      const res = await driverService.list(currentOrg.id, params);
      setDrivers(res.data || []);
      setTotalMatched(res.paging?.totalElements ?? (res.data || []).length);
    } catch (err) {
      console.error('Fetch drivers failed:', err);
      setApiError(err.message || 'Failed to fetch drivers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatusCounts();
  }, [currentOrg]);

  useEffect(() => {
    setPage(0);
  }, [filterStatus, debouncedSearch, sortKey, sortAsc, currentOrg]);

  useEffect(() => {
    fetchDrivers();
  }, [currentOrg, filterStatus, debouncedSearch, sortKey, sortAsc, page]);

  const toggleSort = (key) => {
    if (sortKey === key) setSortAsc((a) => !a);
    else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const openAddModal = () => {
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setSelectedId(null);
    setModalMode('add');
    setModalOpen(true);
  };

  const openEditModal = (driver) => {
    setForm({
      name: driver.name || '',
      contactNumber: driver.contactNumber || '',
      licenseNumber: driver.licenseNumber || '',
      licenseCategory: driver.licenseCategory || 'LMV',
      licenseExpiryDate: driver.licenseExpiryDate || '',
      safetyScore: String(driver.safetyScore ?? '80'),
      status: driver.status || 'AVAILABLE',
    });
    setSelectedId(driver.id);
    setFieldErrors({});
    setModalMode('edit');
    setModalOpen(true);
  };

  const setFormField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSave = async (e) => {
    e.preventDefault();
    if (!currentOrg) return;
    setFieldErrors({});

    const payload = {
      organizationId: currentOrg.id,
      createdByUserId: currentUser?.id || null,
      name: form.name.trim(),
      contactNumber: form.contactNumber.trim() || null,
      licenseNumber: form.licenseNumber.trim(),
      licenseCategory: form.licenseCategory.trim(),
      licenseExpiryDate: form.licenseExpiryDate,
      safetyScore: form.safetyScore === '' ? null : parseFloat(form.safetyScore),
      status: form.status,
    };

    const errors = {};
    if (!payload.name) errors.name = 'Name is required';
    if (!payload.licenseNumber) errors.licenseNumber = 'License number is required';
    if (!payload.licenseCategory) errors.licenseCategory = 'Category is required';
    if (!payload.licenseExpiryDate) errors.licenseExpiryDate = 'Expiry date is required';
    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      return;
    }

    try {
      if (modalMode === 'add') {
        await driverService.create(payload);
      } else {
        await driverService.update(selectedId, payload);
      }
      setModalOpen(false);
      await Promise.all([fetchDrivers(), fetchStatusCounts()]);
    } catch (err) {
      console.error('Save driver failed:', err);
      if (err.errors?.length) {
        const backendErrors = {};
        err.errors.forEach((e) => {
          if (e.field) backendErrors[e.field] = e.description;
        });
        setFieldErrors(backendErrors);
      }
      setApiError(err.message || 'Save failed.');
    }
  };

  const handleDelete = async (id) => {
    if (!currentOrg || !window.confirm('Remove this driver?')) return;
    try {
      await driverService.delete(id, currentOrg.id);
      await Promise.all([fetchDrivers(), fetchStatusCounts()]);
    } catch (err) {
      setApiError(err.message || 'Delete failed.');
    }
  };

  const counts = statusCounts;

  const getLicenseExpiryState = (dateStr) => {
    if (!dateStr) return 'none';
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expiry = new Date(dateStr);
    expiry.setHours(0, 0, 0, 0);
    const diffDays = (expiry - today) / (1000 * 60 * 60 * 24);
    if (diffDays < 0) return 'expired';
    if (diffDays <= 90) return 'expiring';
    return 'valid';
  };

  return (
    <>
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{modalMode === 'add' ? 'Add New Driver' : 'Edit Driver'}</DialogTitle>
            <DialogDescription>
              {modalMode === 'add' ? 'Register a driver via API.' : 'Update driver details.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Full Name *" error={fieldErrors.name}>
                <input value={form.name} onChange={(e) => setFormField('name', e.target.value)} className={inputCls} required />
              </Field>
              <Field label="Phone" error={fieldErrors.contactNumber}>
                <input value={form.contactNumber} onChange={(e) => setFormField('contactNumber', e.target.value)} className={inputCls} />
              </Field>
              <Field label="License No. *" error={fieldErrors.licenseNumber}>
                <input value={form.licenseNumber} onChange={(e) => setFormField('licenseNumber', e.target.value)} className={`${inputCls} font-mono`} required />
              </Field>
              <Field label="Category *" error={fieldErrors.licenseCategory}>
                <input value={form.licenseCategory} onChange={(e) => setFormField('licenseCategory', e.target.value)} className={inputCls} required />
              </Field>
              <Field label="License Expiry *" error={fieldErrors.licenseExpiryDate}>
                <input type="date" value={form.licenseExpiryDate} onChange={(e) => setFormField('licenseExpiryDate', e.target.value)} className={inputCls} required />
              </Field>
              <Field label="Status">
                <select value={form.status} onChange={(e) => setFormField('status', e.target.value)} className={selectCls}>
                  {Object.keys(STATUS_META).map((s) => (
                    <option key={s} value={s}>{STATUS_META[s].label}</option>
                  ))}
                </select>
              </Field>
              <Field label="Safety Score" error={fieldErrors.safetyScore}>
                <input type="number" min="0" max="100" step="0.01" value={form.safetyScore} onChange={(e) => setFormField('safetyScore', e.target.value)} className={inputCls} />
              </Field>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" className="h-8 text-xs" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="h-8 text-xs">{modalMode === 'add' ? 'Add Driver' : 'Save Changes'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="px-6 py-5 border-b border-border">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h2 className="text-base font-bold text-foreground leading-none">Drivers</h2>
              <p className="text-[11px] text-muted-foreground mt-1">
                {driverTotal} registered · {counts.ON_TRIP || 0} on trip · {counts.AVAILABLE || 0} available
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={fetchDrivers} disabled={loading}>
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Button size="sm" className="h-8 text-xs gap-1.5" onClick={openAddModal} disabled={!currentOrg}>
                <Plus className="h-3.5 w-3.5" />
                Add Driver
              </Button>
            </div>
          </div>

          {apiError && (
            <div className="mt-3 flex items-center gap-2 text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              {apiError}
            </div>
          )}

          <div className="flex items-center gap-2 mt-4 flex-wrap">
            {Object.entries(STATUS_META).map(([status, m]) => {
              const Icon = m.icon;
              const active = filterStatus === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setFilterStatus(active ? 'All Statuses' : status)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-all ${m.bg} ${m.text} ${active ? 'ring-2 ring-current ring-offset-1 ring-offset-background' : 'opacity-70 hover:opacity-100'}`}
                >
                  <Icon className="h-3 w-3" />
                  {m.label} <span className="font-bold ml-0.5">{counts[status] || 0}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-row items-center gap-2.5 px-6 py-3 border-b border-border bg-muted/10">
          <div className="relative shrink-0">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or license..."
              className="pl-8 pr-3 py-1.5 w-56 rounded-md border border-border bg-background text-xs placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <Select value={filterStatus} onValueChange={setFilterStatus} className="shrink-0">
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="All Statuses">All Statuses</SelectItem>
              {Object.entries(STATUS_META).map(([k, m]) => (
                <SelectItem key={k} value={k}>{m.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-[11px] text-muted-foreground ml-auto tabular-nums shrink-0">
            {totalMatched} of {driverTotal}
          </span>
        </div>

        <div className="p-6 overflow-hidden flex-1 flex flex-col">
          <div className="bg-card border border-border rounded-xl overflow-hidden flex flex-col flex-1">
            <div className="overflow-auto flex-1">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 hover:bg-muted/30 sticky top-0 z-10">
                    {COLS.map(({ key, label }) => (
                      <TableHead key={key} className="whitespace-nowrap cursor-pointer select-none bg-card" onClick={() => toggleSort(key)}>
                        <span className="inline-flex items-center gap-1">
                          {label}
                          {sortKey === key ? (sortAsc ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : <ChevronDown className="h-3 w-3 opacity-20" />}
                        </span>
                      </TableHead>
                    ))}
                    <TableHead className="text-right bg-card">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={COLS.length + 1} className="py-20 text-center text-sm text-muted-foreground">Loading drivers...</TableCell>
                    </TableRow>
                  ) : drivers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={COLS.length + 1} className="py-20 text-center text-sm text-muted-foreground">
                        {currentOrg
                          ? (debouncedSearch || filterStatus !== 'All Statuses'
                            ? 'No drivers match these filters.'
                            : 'No drivers found. Add one to get started.')
                          : 'Select an organization first.'}
                      </TableCell>
                    </TableRow>
                  ) : (
                    drivers.map((d) => {
                      const sm = STATUS_META[d.status] || STATUS_META.AVAILABLE;
                      const StatusIcon = sm.icon;
                      const expiryState = getLicenseExpiryState(d.licenseExpiryDate);
                      return (
                        <TableRow key={d.id} className="group">
                          <TableCell className="font-medium text-foreground whitespace-nowrap">{d.name}</TableCell>
                          <TableCell>
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${sm.bg} ${sm.text}`}>
                              <StatusIcon className="h-3 w-3" />
                              {sm.label}
                            </span>
                          </TableCell>
                          <TableCell className="font-mono text-muted-foreground text-xs">{d.contactNumber || '—'}</TableCell>
                          <TableCell className="font-mono text-muted-foreground text-xs">{d.licenseNumber}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">{d.licenseCategory}</TableCell>
                          <TableCell className="whitespace-nowrap">
                            {expiryState === 'expired' ? (
                              <span
                                className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-red-600 dark:text-red-400"
                                title="Expired"
                              >
                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" aria-hidden />
                                {d.licenseExpiryDate}
                              </span>
                            ) : expiryState === 'expiring' ? (
                              <span
                                className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-amber-600 dark:text-amber-400"
                                title="Expiring soon"
                              >
                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden />
                                {d.licenseExpiryDate}
                              </span>
                            ) : (
                              <span className="font-mono text-xs text-muted-foreground">
                                {d.licenseExpiryDate || '—'}
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="font-mono text-muted-foreground text-xs">{d.safetyScore ?? '—'}</TableCell>
                          <TableCell className="text-right">
                            <div className="inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEditModal(d)}>
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(d.id)}>
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
            <div className="px-5 border-t border-border shrink-0">
              <Pagination
                page={page}
                pageSize={DEFAULT_PAGE_SIZE}
                totalElements={totalMatched}
                onPageChange={setPage}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
