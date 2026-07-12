import React, { useState, useEffect } from 'react';
import {
  Plus, Search, Pencil, Trash2,
  CheckCircle2, Wrench, Ban, Truck,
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
import { vehicleService } from '../services/vehicleService';
import { useAppContext } from '../context/AppContext';
import { Pagination, DEFAULT_PAGE_SIZE } from './ui/pagination';

// ─── Mappings ──────────────────────────────────────────────────────────────────

const STATUS_META = {
  'AVAILABLE': { bg: 'bg-emerald-500/10', text: 'text-emerald-600 dark:text-emerald-400', icon: CheckCircle2, label: 'Available' },
  'ON_TRIP':   { bg: 'bg-sky-500/10',    text: 'text-sky-600 dark:text-sky-400',         icon: Truck,        label: 'On Trip' },
  'IN_SHOP':   { bg: 'bg-amber-500/10',  text: 'text-amber-600 dark:text-amber-400',     icon: Wrench,       label: 'In Shop' },
  'RETIRED':   { bg: 'bg-rose-500/10',   text: 'text-rose-600 dark:text-rose-400',       icon: Ban,          label: 'Retired' },
};

const COLS = [
  { key: 'registrationNumber', label: 'Reg. Number' },
  { key: 'name',               label: 'Name'        },
  { key: 'status',             label: 'Status'      },
  { key: 'type',               label: 'Type'        },
  { key: 'maxLoadCapacity',    label: 'Max Load'    },
  { key: 'odometer',           label: 'Odometer'    },
  { key: 'acquisitionCost',    label: 'Acq. Cost'   },
  { key: 'region',             label: 'Region'      },
];

const VEHICLE_TYPES = ['BUS', 'VAN', 'TRUCK', 'MINIBUS', 'HEAVY', 'PICKUP'];

const EMPTY_FORM = {
  registrationNumber: '',
  name: '',
  type: 'VAN',
  maxLoadCapacity: '',
  acquisitionCost: '',
  odometer: '0',
  status: 'AVAILABLE',
  region: 'North',
};

const inputCls = "w-full rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all";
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

// ─── Vehicles Page ────────────────────────────────────────────────────────────

export default function VehiclesPage() {
  const { currentOrg, currentUser } = useAppContext();
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [totalMatched, setTotalMatched] = useState(0);
  const [statusCounts, setStatusCounts] = useState({
    AVAILABLE: 0, ON_TRIP: 0, IN_SHOP: 0, RETIRED: 0,
  });
  const [fleetTotal, setFleetTotal] = useState(0);

  const [search, setSearch]             = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterType, setFilterType]     = useState('All Types');
  const [filterStatus, setFilterStatus] = useState('All Statuses');
  const [sortKey, setSortKey]           = useState('registrationNumber');
  const [sortAsc, setSortAsc]           = useState(true);
  const [page, setPage]                 = useState(0);

  // Modal Dialog states
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add'); // 'add' | 'edit'
  const [form, setForm] = useState(EMPTY_FORM);
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const fetchStatusCounts = async () => {
    if (!currentOrg) return;
    try {
      const res = await vehicleService.list(currentOrg.id, { size: 100 });
      const all = res.data || [];
      setFleetTotal(res.paging?.totalElements ?? all.length);
      setStatusCounts(
        Object.fromEntries(
          ['AVAILABLE', 'ON_TRIP', 'IN_SHOP', 'RETIRED'].map((s) => [
            s,
            all.filter((v) => v.status === s).length,
          ])
        )
      );
    } catch (_) {
      /* counts are secondary */
    }
  };

  const fetchVehicles = async () => {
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
      if (filterType !== 'All Types') params.type = filterType;
      if (debouncedSearch) params.search = debouncedSearch;

      const res = await vehicleService.list(currentOrg.id, params);
      setVehicles(res.data || []);
      setTotalMatched(res.paging?.totalElements ?? (res.data || []).length);
    } catch (err) {
      console.error('Fetch vehicles failed:', err);
      setApiError(err.message || 'Failed to fetch vehicles from server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatusCounts();
  }, [currentOrg]);

  useEffect(() => {
    setPage(0);
  }, [filterType, filterStatus, debouncedSearch, sortKey, sortAsc, currentOrg]);

  useEffect(() => {
    fetchVehicles();
  }, [currentOrg, filterType, filterStatus, debouncedSearch, sortKey, sortAsc, page]);

  const toggleSort = (key) => {
    if (sortKey === key) setSortAsc((a) => !a);
    else { setSortKey(key); setSortAsc(true); }
  };

  const openAddModal = () => {
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setModalMode('add');
    setModalOpen(true);
  };

  const openEditModal = (vehicle) => {
    setForm({
      registrationNumber: vehicle.registrationNumber || '',
      name: vehicle.name || '',
      type: vehicle.type || 'VAN',
      maxLoadCapacity: String(vehicle.maxLoadCapacity || ''),
      acquisitionCost: String(vehicle.acquisitionCost || ''),
      odometer: String(vehicle.odometer || '0'),
      status: vehicle.status || 'AVAILABLE',
      region: vehicle.region || 'North',
    });
    setSelectedId(vehicle.id);
    setFieldErrors({});
    setModalMode('edit');
    setModalOpen(true);
  };

  const setFormField = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = async (e) => {
    e.preventDefault();
    if (!currentOrg) return;
    setFieldErrors({});

    const payload = {
      organizationId: currentOrg.id,
      createdByUserId: currentUser?.id || null,
      registrationNumber: form.registrationNumber.trim(),
      name: form.name.trim(),
      type: form.type,
      maxLoadCapacity: parseFloat(form.maxLoadCapacity),
      acquisitionCost: parseFloat(form.acquisitionCost),
      odometer: parseFloat(form.odometer) || 0,
      status: form.status,
      region: form.region,
    };

    // Client-side validations
    const errors = {};
    if (!payload.registrationNumber) errors.registrationNumber = 'Registration number is required';
    if (!payload.name) errors.name = 'Name is required';
    if (isNaN(payload.maxLoadCapacity) || payload.maxLoadCapacity < 0.01) {
      errors.maxLoadCapacity = 'Capacity must be at least 0.01';
    }
    if (isNaN(payload.acquisitionCost) || payload.acquisitionCost < 0) {
      errors.acquisitionCost = 'Cost must be 0 or greater';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    try {
      if (modalMode === 'add') {
        await vehicleService.create(payload);
      } else {
        await vehicleService.update(selectedId, payload);
      }
      setModalOpen(false);
      await Promise.all([fetchVehicles(), fetchStatusCounts()]);
    } catch (err) {
      console.error('Save vehicle failed:', err);
      if (err.errors && err.errors.length > 0) {
        const backendErrors = {};
        err.errors.forEach(e => {
          if (e.field) backendErrors[e.field] = e.description;
        });
        setFieldErrors(backendErrors);
        setApiError(err.message || 'Validation failed.');
      } else {
        setApiError(err.message || 'Failed to save vehicle details.');
      }
    }
  };

  const handleDelete = async (vehicle) => {
    if (!currentOrg) return;
    if (window.confirm(`Remove ${vehicle.registrationNumber} from fleet?`)) {
      try {
        await vehicleService.delete(vehicle.id, currentOrg.id);
        await Promise.all([fetchVehicles(), fetchStatusCounts()]);
      } catch (err) {
        console.error('Delete vehicle failed:', err);
        alert(err.message || 'Failed to delete vehicle.');
      }
    }
  };

  const counts = statusCounts;

  return (
    <>
      {/* ─── Shadcn Dialog Modal ─── */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{modalMode === 'add' ? 'Add New Vehicle' : 'Edit Vehicle'}</DialogTitle>
            <DialogDescription>
              {modalMode === 'add' ? 'Register a new transport asset in the fleet registry.' : 'Update details of your existing vehicle.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            {apiError && (
              <div className="bg-destructive/10 text-destructive text-xs p-3 rounded-lg flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{apiError}</span>
              </div>
            )}
            
            <div className="grid grid-cols-2 gap-4">
              <Field label="Registration No. *" error={fieldErrors.registrationNumber}>
                <input value={form.registrationNumber} onChange={e => setFormField('registrationNumber', e.target.value)} placeholder="e.g. KA01AB1234" className={`${inputCls} font-mono`} required />
              </Field>
              <Field label="Name *" error={fieldErrors.name}>
                <input value={form.name} onChange={e => setFormField('name', e.target.value)} placeholder="e.g. Van 12" className={inputCls} required />
              </Field>
              <Field label="Type *" error={fieldErrors.type}>
                <select value={form.type} onChange={e => setFormField('type', e.target.value)} className={selectCls}>
                  {VEHICLE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="Max Load (kg) *" error={fieldErrors.maxLoadCapacity}>
                <input type="number" step="0.01" value={form.maxLoadCapacity} onChange={e => setFormField('maxLoadCapacity', e.target.value)} placeholder="e.g. 500" className={inputCls} required />
              </Field>
              <Field label="Acquisition Cost (₹) *" error={fieldErrors.acquisitionCost}>
                <input type="number" step="0.01" value={form.acquisitionCost} onChange={e => setFormField('acquisitionCost', e.target.value)} placeholder="e.g. 1500000" className={inputCls} required />
              </Field>
              <Field label="Odometer (km)" error={fieldErrors.odometer}>
                <input type="number" step="0.1" value={form.odometer} onChange={e => setFormField('odometer', e.target.value)} className={`${inputCls} font-mono`} />
              </Field>
              <Field label="Status" error={fieldErrors.status}>
                <select value={form.status} onChange={e => setFormField('status', e.target.value)} className={selectCls}>
                  {Object.entries(STATUS_META).map(([val, meta]) => <option key={val} value={val}>{meta.label}</option>)}
                </select>
              </Field>
              <Field label="Region" error={fieldErrors.region}>
                <select value={form.region} onChange={e => setFormField('region', e.target.value)} className={selectCls}>
                  {['North','South','East','West'].map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </Field>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" size="sm" className="h-8 text-xs" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="h-8 text-xs">{modalMode === 'add' ? 'Add Vehicle' : 'Save Changes'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <div className="flex-1 flex flex-col min-w-0">
        {/* ── Page Header ── */}
        <div className="px-6 py-5 border-b border-border">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h2 className="text-base font-bold text-foreground leading-none">Fleet Vehicles</h2>
              <p className="text-[11px] text-muted-foreground mt-1">
                {fleetTotal} vehicles registered · {counts['AVAILABLE'] || 0} available
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="h-8 text-xs" onClick={fetchVehicles} disabled={loading}>
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              </Button>
              <Button size="sm" className="h-8 text-xs gap-1.5" onClick={openAddModal}>
                <Plus className="h-3.5 w-3.5" />
                Add Vehicle
              </Button>
            </div>
          </div>

          {/* Clickable status chips */}
          <div className="flex items-center gap-2 mt-4 flex-wrap">
            {Object.entries(STATUS_META).map(([status, m]) => {
              const Icon = m.icon;
              const active = filterStatus === status;
              return (
                <button
                  key={status}
                  onClick={() => setFilterStatus(active ? 'All Statuses' : status)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-all ${m.bg} ${m.text} ${active ? 'ring-2 ring-current ring-offset-1 ring-offset-background' : 'opacity-70 hover:opacity-100'}`}
                >
                  <Icon className="h-3 w-3" />
                  {m.label} <span className="font-bold ml-0.5">{counts[status] || 0}</span>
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

        {/* ── Controls bar ── */}
        <div className="flex flex-row items-center gap-2.5 px-6 py-3 border-b border-border bg-muted/10">
          <div className="relative shrink-0">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search registration or model..."
              className="pl-8 pr-3 py-1.5 w-52 rounded-md border border-border bg-background text-xs placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all"
            />
          </div>
          <Select value={filterType} onValueChange={setFilterType} className="shrink-0">
            <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              {['All Types', ...VEHICLE_TYPES].map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterStatus} onValueChange={setFilterStatus} className="shrink-0">
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="All Statuses">All Statuses</SelectItem>
              {Object.entries(STATUS_META).map(([val, m]) => <SelectItem key={val} value={val}>{m.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <span className="text-[11px] text-muted-foreground ml-auto tabular-nums shrink-0">
            {totalMatched} of {fleetTotal}
          </span>
        </div>

        {/* ── Table card ── */}
        <div className="p-6">
          {apiError && !loading && vehicles.length === 0 && (
            <div className="border border-destructive/20 bg-destructive/10 text-destructive text-sm p-6 rounded-xl text-center space-y-3">
              <p>{apiError}</p>
              <Button size="sm" onClick={fetchVehicles}>Retry Connection</Button>
            </div>
          )}

          {loading ? (
            <div className="py-24 text-center text-sm text-muted-foreground">
              <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
              Loading vehicles...
            </div>
          ) : (
            <div className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Vehicle Registry</h3>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{totalMatched} vehicles listed</p>
                </div>
              </div>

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
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={COLS.length + 1} className="py-20 text-center text-sm text-muted-foreground">
                        Loading vehicles…
                      </TableCell>
                    </TableRow>
                  ) : vehicles.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={COLS.length + 1} className="py-20 text-center text-sm text-muted-foreground">
                        {debouncedSearch || filterType !== 'All Types' || filterStatus !== 'All Statuses'
                          ? 'No vehicles match these filters.'
                          : 'No vehicles registered.'}
                      </TableCell>
                    </TableRow>
                  ) : vehicles.map(v => {
                    const sm = STATUS_META[v.status] || STATUS_META['AVAILABLE'];
                    const StatusIcon = sm.icon;
                    return (
                      <TableRow key={v.id} className="group">
                        <TableCell className="font-mono font-semibold text-foreground whitespace-nowrap">{v.registrationNumber}</TableCell>
                        <TableCell className="font-medium text-foreground whitespace-nowrap">{v.name}</TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${sm.bg} ${sm.text}`}>
                            <StatusIcon className="h-3 w-3" />
                            {sm.label}
                          </span>
                        </TableCell>
                        <TableCell className="text-muted-foreground whitespace-nowrap">{v.type}</TableCell>
                        <TableCell className="font-mono text-muted-foreground whitespace-nowrap">{v.maxLoadCapacity} kg</TableCell>
                        <TableCell className="font-mono text-muted-foreground whitespace-nowrap">{v.odometer?.toLocaleString()} km</TableCell>
                        <TableCell className="font-mono text-muted-foreground whitespace-nowrap">₹{v.acquisitionCost?.toLocaleString()}</TableCell>
                        <TableCell className="text-muted-foreground">{v.region}</TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground" onClick={() => openEditModal(v)}>
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(v)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              <div className="px-5 border-t border-border">
                <Pagination
                  page={page}
                  pageSize={DEFAULT_PAGE_SIZE}
                  totalElements={totalMatched}
                  onPageChange={setPage}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
