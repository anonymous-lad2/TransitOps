import React, { useState, useEffect } from 'react';
import {
  Fuel, Plus, Landmark, RefreshCw, AlertTriangle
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
import { fuelLogService } from '../services/fuelLogService';
import { expenseService } from '../services/expenseService';
import { useAppContext } from '../context/AppContext';
import { Pagination, DEFAULT_PAGE_SIZE } from './ui/pagination';

const EXPENSE_TYPES = ['TOLL', 'PARKING', 'MAINTENANCE', 'REPAIR', 'INSURANCE', 'FINE', 'OTHER'];

const inputCls = 'w-full rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all';

function Field({ label, children }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block">{label}</label>
      {children}
    </div>
  );
}

export default function FuelExpensesPage() {
  const { currentOrg, currentUser } = useAppContext();
  const [vehicles, setVehicles] = useState([]);
  const [fuelLogs, setFuelLogs] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState(null);

  const [fuelModalOpen, setFuelModalOpen] = useState(false);
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [fuelForm, setFuelForm] = useState({ vehicleId: '', date: '', liters: '', cost: '' });
  const [expForm, setExpForm] = useState({ vehicleId: '', expenseType: 'TOLL', amount: '', date: '', description: '' });
  const [fuelPage, setFuelPage] = useState(0);
  const [fuelTotal, setFuelTotal] = useState(0);
  const [expensePage, setExpensePage] = useState(0);
  const [expenseTotal, setExpenseTotal] = useState(0);
  const [totalFuelCost, setTotalFuelCost] = useState(0);
  const [totalExpenseCost, setTotalExpenseCost] = useState(0);

  const loadVehiclesAndTotals = async () => {
    if (!currentOrg) return;
    const [vRes, fAll, eAll] = await Promise.all([
      vehicleService.list(currentOrg.id, { size: 100 }),
      fuelLogService.list(currentOrg.id, { size: 100 }),
      expenseService.list(currentOrg.id, { size: 100 }),
    ]);
    setVehicles(vRes.data || []);
    setTotalFuelCost((fAll.data || []).reduce((sum, item) => sum + Number(item.totalCost || 0), 0));
    setTotalExpenseCost((eAll.data || []).reduce((sum, item) => sum + Number(item.amount || 0), 0));
  };

  const loadFuel = async () => {
    if (!currentOrg) return;
    const fRes = await fuelLogService.list(currentOrg.id, { page: fuelPage, size: DEFAULT_PAGE_SIZE });
    setFuelLogs(fRes.data || []);
    setFuelTotal(fRes.paging?.totalElements ?? (fRes.data || []).length);
  };

  const loadExpenses = async () => {
    if (!currentOrg) return;
    const eRes = await expenseService.list(currentOrg.id, { page: expensePage, size: DEFAULT_PAGE_SIZE });
    setExpenses(eRes.data || []);
    setExpenseTotal(eRes.paging?.totalElements ?? (eRes.data || []).length);
  };

  const loadData = async () => {
    if (!currentOrg) return;
    try {
      setLoading(true);
      setApiError(null);
      await Promise.all([loadVehiclesAndTotals(), loadFuel(), loadExpenses()]);
    } catch (err) {
      console.error('Failed to load fuel/expenses:', err);
      setApiError(err.message || 'Failed to load data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setFuelPage(0);
    setExpensePage(0);
  }, [currentOrg]);

  useEffect(() => {
    if (!currentOrg) return;
    loadVehiclesAndTotals().catch(() => {});
  }, [currentOrg]);

  useEffect(() => {
    if (!currentOrg) return;
    setLoading(true);
    loadFuel()
      .catch((err) => setApiError(err.message || 'Failed to load fuel logs.'))
      .finally(() => setLoading(false));
  }, [currentOrg, fuelPage]);

  useEffect(() => {
    if (!currentOrg) return;
    loadExpenses().catch((err) => setApiError(err.message || 'Failed to load expenses.'));
  }, [currentOrg, expensePage]);

  const vehicleLabel = (id) => {
    const v = vehicles.find((x) => x.id === id);
    return v?.registrationNumber || id?.slice(0, 8) || '—';
  };

  const handleLogFuel = async (e) => {
    e.preventDefault();
    if (!currentOrg || !fuelForm.vehicleId || !fuelForm.date || !fuelForm.liters || !fuelForm.cost) return;
    const liters = parseFloat(fuelForm.liters);
    const totalCost = parseFloat(fuelForm.cost);
    try {
      await fuelLogService.create({
        organizationId: currentOrg.id,
        createdByUserId: currentUser?.id || null,
        vehicleId: fuelForm.vehicleId,
        liters,
        totalCost,
        costPerLiter: liters > 0 ? totalCost / liters : null,
        fuelDate: fuelForm.date,
      });
      setFuelForm({ vehicleId: '', date: '', liters: '', cost: '' });
      setFuelModalOpen(false);
      setFuelPage(0);
      await Promise.all([loadFuel(), loadVehiclesAndTotals()]);
    } catch (err) {
      setApiError(err.message || 'Failed to log fuel.');
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!currentOrg || !expForm.amount || !expForm.date) return;
    try {
      await expenseService.create({
        organizationId: currentOrg.id,
        createdByUserId: currentUser?.id || null,
        vehicleId: expForm.vehicleId || null,
        expenseType: expForm.expenseType,
        amount: parseFloat(expForm.amount),
        description: expForm.description || null,
        expenseDate: expForm.date,
      });
      setExpForm({ vehicleId: '', expenseType: 'TOLL', amount: '', date: '', description: '' });
      setExpModalOpen(false);
      setExpensePage(0);
      await Promise.all([loadExpenses(), loadVehiclesAndTotals()]);
    } catch (err) {
      setApiError(err.message || 'Failed to add expense.');
    }
  };

  const totalOperationalCost = totalFuelCost + totalExpenseCost;

  return (
    <div className="w-full shrink-0 p-6 space-y-6 pb-8">
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-base font-bold text-foreground">Fuel & Expenses</h2>
          <p className="text-[11px] text-muted-foreground mt-1">
            Operational cost ₹{totalOperationalCost.toLocaleString('en-IN')}
            <span className="text-muted-foreground/80">
              {' '}· Fuel ₹{totalFuelCost.toLocaleString('en-IN')} · Expenses ₹{totalExpenseCost.toLocaleString('en-IN')}
            </span>
          </p>
        </div>
        <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={loadData} disabled={loading}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {apiError && (
        <div className="flex items-center gap-2 text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          {apiError}
        </div>
      )}

      <Dialog open={fuelModalOpen} onOpenChange={setFuelModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Log Fuel Consumption</DialogTitle>
            <DialogDescription>Record fuel fill-up via API.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleLogFuel} className="space-y-4">
            <Field label="Vehicle *">
              <Select value={fuelForm.vehicleId} onValueChange={(val) => setFuelForm((f) => ({ ...f, vehicleId: val }))} className="w-full">
                <SelectTrigger className="w-full bg-muted/30"><SelectValue placeholder="Select vehicle..." /></SelectTrigger>
                <SelectContent>
                  {vehicles.map((v) => (
                    <SelectItem key={v.id} value={v.id}>{v.registrationNumber}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Fill-up Date *">
              <input type="date" value={fuelForm.date} onChange={(e) => setFuelForm((f) => ({ ...f, date: e.target.value }))} className={inputCls} required />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Liters *">
                <input type="number" step="0.01" value={fuelForm.liters} onChange={(e) => setFuelForm((f) => ({ ...f, liters: e.target.value }))} className={inputCls} required />
              </Field>
              <Field label="Fuel Cost (₹) *">
                <input type="number" step="0.01" value={fuelForm.cost} onChange={(e) => setFuelForm((f) => ({ ...f, cost: e.target.value }))} className={inputCls} required />
              </Field>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" className="h-8 text-xs" onClick={() => setFuelModalOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="h-8 text-xs">Log Fuel</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={expModalOpen} onOpenChange={setExpModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Expense</DialogTitle>
            <DialogDescription>Record toll, parking, or other costs via API.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddExpense} className="space-y-4">
            <Field label="Vehicle">
              <Select value={expForm.vehicleId} onValueChange={(val) => setExpForm((f) => ({ ...f, vehicleId: val }))} className="w-full">
                <SelectTrigger className="w-full bg-muted/30"><SelectValue placeholder="Optional vehicle..." /></SelectTrigger>
                <SelectContent>
                  {vehicles.map((v) => (
                    <SelectItem key={v.id} value={v.id}>{v.registrationNumber}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Type *">
              <Select value={expForm.expenseType} onValueChange={(val) => setExpForm((f) => ({ ...f, expenseType: val }))} className="w-full">
                <SelectTrigger className="w-full bg-muted/30"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {EXPENSE_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Amount (₹) *">
                <input type="number" step="0.01" value={expForm.amount} onChange={(e) => setExpForm((f) => ({ ...f, amount: e.target.value }))} className={inputCls} required />
              </Field>
              <Field label="Date *">
                <input type="date" value={expForm.date} onChange={(e) => setExpForm((f) => ({ ...f, date: e.target.value }))} className={inputCls} required />
              </Field>
            </div>
            <Field label="Description">
              <input value={expForm.description} onChange={(e) => setExpForm((f) => ({ ...f, description: e.target.value }))} className={inputCls} />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" className="h-8 text-xs" onClick={() => setExpModalOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="h-8 text-xs">Add Expense</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <div className="bg-card border border-border rounded-xl overflow-hidden shrink-0">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
          <div className="flex items-center gap-2">
            <Fuel className="h-4.5 w-4.5 text-primary shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-foreground">Fuel Logs</h3>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {fuelTotal} records · Total ₹{totalFuelCost.toLocaleString('en-IN')}
              </p>
            </div>
          </div>
          <Button size="sm" className="h-8 text-xs gap-1.5" onClick={() => setFuelModalOpen(true)} disabled={!currentOrg}>
            <Plus className="h-3.5 w-3.5" />
            Log Fuel
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead>Vehicle</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Liters</TableHead>
              <TableHead>Fuel Cost</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {fuelLogs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="py-10 text-center text-sm text-muted-foreground">
                  {loading ? 'Loading...' : 'No fuel logs yet.'}
                </TableCell>
              </TableRow>
            ) : fuelLogs.map((log) => (
              <TableRow key={log.id}>
                <TableCell className="font-mono font-semibold">{vehicleLabel(log.vehicleId)}</TableCell>
                <TableCell className="font-mono text-muted-foreground text-xs">{log.fuelDate}</TableCell>
                <TableCell className="font-mono text-muted-foreground">{log.liters} L</TableCell>
                <TableCell className="font-mono text-foreground font-semibold">₹{Number(log.totalCost || 0).toLocaleString('en-IN')}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className="px-5 border-t border-border">
          <Pagination
            page={fuelPage}
            pageSize={DEFAULT_PAGE_SIZE}
            totalElements={fuelTotal}
            onPageChange={setFuelPage}
          />
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden shrink-0">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
          <div className="flex items-center gap-2">
            <Landmark className="h-4.5 w-4.5 text-primary shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-foreground">Expenses</h3>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {expenseTotal} records · Total ₹{totalExpenseCost.toLocaleString('en-IN')}
              </p>
            </div>
          </div>
          <Button size="sm" className="h-8 text-xs gap-1.5" onClick={() => setExpModalOpen(true)} disabled={!currentOrg}>
            <Plus className="h-3.5 w-3.5" />
            Add Expense
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead>Type</TableHead>
              <TableHead>Vehicle</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Description</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {expenses.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                  {loading ? 'Loading...' : 'No expenses yet.'}
                </TableCell>
              </TableRow>
            ) : expenses.map((exp) => (
              <TableRow key={exp.id}>
                <TableCell className="font-semibold text-xs">{exp.expenseType}</TableCell>
                <TableCell className="font-mono text-muted-foreground">{vehicleLabel(exp.vehicleId)}</TableCell>
                <TableCell className="font-mono text-muted-foreground text-xs">{exp.expenseDate}</TableCell>
                <TableCell className="font-mono font-semibold">₹{Number(exp.amount || 0).toLocaleString('en-IN')}</TableCell>
                <TableCell className="text-xs text-muted-foreground max-w-[220px] truncate">{exp.description || '—'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className="px-5 border-t border-border">
          <Pagination
            page={expensePage}
            pageSize={DEFAULT_PAGE_SIZE}
            totalElements={expenseTotal}
            onPageChange={setExpensePage}
          />
        </div>
      </div>
    </div>
  );
}
