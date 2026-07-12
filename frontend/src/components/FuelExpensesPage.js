import React, { useState, useEffect } from 'react';
import {
  Fuel, IndianRupee, Plus, Landmark, RefreshCw, AlertTriangle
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

  const loadData = async () => {
    if (!currentOrg) return;
    try {
      setLoading(true);
      setApiError(null);
      const [vRes, fRes, eRes] = await Promise.all([
        vehicleService.list(currentOrg.id),
        fuelLogService.list(currentOrg.id),
        expenseService.list(currentOrg.id),
      ]);
      setVehicles(vRes.data || []);
      setFuelLogs(fRes.data || []);
      setExpenses(eRes.data || []);
    } catch (err) {
      console.error('Failed to load fuel/expenses:', err);
      setApiError(err.message || 'Failed to load data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [currentOrg]);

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
      const res = await fuelLogService.create({
        organizationId: currentOrg.id,
        createdByUserId: currentUser?.id || null,
        vehicleId: fuelForm.vehicleId,
        liters,
        totalCost,
        costPerLiter: liters > 0 ? totalCost / liters : null,
        fuelDate: fuelForm.date,
      });
      setFuelLogs((prev) => [res.data, ...prev]);
      setFuelForm({ vehicleId: '', date: '', liters: '', cost: '' });
      setFuelModalOpen(false);
    } catch (err) {
      setApiError(err.message || 'Failed to log fuel.');
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    if (!currentOrg || !expForm.amount || !expForm.date) return;
    try {
      const res = await expenseService.create({
        organizationId: currentOrg.id,
        createdByUserId: currentUser?.id || null,
        vehicleId: expForm.vehicleId || null,
        expenseType: expForm.expenseType,
        amount: parseFloat(expForm.amount),
        description: expForm.description || null,
        expenseDate: expForm.date,
      });
      setExpenses((prev) => [res.data, ...prev]);
      setExpForm({ vehicleId: '', expenseType: 'TOLL', amount: '', date: '', description: '' });
      setExpModalOpen(false);
    } catch (err) {
      setApiError(err.message || 'Failed to add expense.');
    }
  };

  const totalFuelCost = fuelLogs.reduce((sum, item) => sum + Number(item.totalCost || 0), 0);
  const totalExpenseCost = expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const totalOperationalCost = totalFuelCost + totalExpenseCost;

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-y-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-foreground">Fuel & Expenses</h2>
          <p className="text-[11px] text-muted-foreground mt-1">API-backed fuel logs and expense records</p>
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

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
          <div className="flex items-center gap-2">
            <Fuel className="h-4.5 w-4.5 text-primary shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-foreground">Fuel Logs</h3>
              <p className="text-[11px] text-muted-foreground mt-0.5">{fuelLogs.length} records from API</p>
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
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
          <div className="flex items-center gap-2">
            <Landmark className="h-4.5 w-4.5 text-primary shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-foreground">Expenses</h3>
              <p className="text-[11px] text-muted-foreground mt-0.5">{expenses.length} records from API</p>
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
      </div>

      <div className="bg-primary/5 border border-primary/20 rounded-xl p-5 flex items-center justify-between">
        <div className="space-y-1">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Total Operational Cost</p>
          <p className="text-[10px] text-muted-foreground">
            Fuel ₹{totalFuelCost.toLocaleString('en-IN')} + Expenses ₹{totalExpenseCost.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="flex items-center gap-2 text-primary font-bold text-2xl tracking-tight">
          <IndianRupee className="h-6 w-6" />
          <span>{totalOperationalCost.toLocaleString('en-IN')}</span>
        </div>
      </div>
    </div>
  );
}
