import React, { useState, useEffect } from 'react';
import {
  Fuel, IndianRupee, Plus, FileSpreadsheet, AlertTriangle, CalendarDays,
  Wrench, Activity, Landmark, RefreshCw, X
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

// ─── Initial Mock Data ────────────────────────────────────────────────────────

const INITIAL_FUEL_LOGS = [
  { id: 'FL-001', vehicle: 'VAN-05',  date: '2026-07-05', liters: 42,  cost: 3150 },
  { id: 'FL-002', vehicle: 'TRK-11',  date: '2026-07-06', liters: 110, cost: 8400 },
  { id: 'FL-003', vehicle: 'MINI-08', date: '2026-07-06', liters: 28,  cost: 2050 },
];

const INITIAL_EXPENSES = [
  { id: 'EXP-001', trip: 'TR-001', vehicle: 'VAN-05', toll: 120, other: 0,   maintLinked: 0,     status: 'Available' },
  { id: 'EXP-002', trip: 'TR-002', vehicle: 'TRK-12', toll: 340, other: 150, maintLinked: 18000, status: 'Completed' },
];

const inputCls = "w-full rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all";
const selectCls = `${inputCls} appearance-none cursor-pointer`;

function Field({ label, children }) {
  return (
    <div className="space-y-1.5">
      <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide block">{label}</label>
      {children}
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function FuelExpensesPage() {
  const { currentOrg } = useAppContext();
  const [vehicles, setVehicles] = useState([]);
  
  // Local state persisted in localStorage
  const [fuelLogs, setFuelLogs] = useState(() => {
    const saved = localStorage.getItem('transitops_fuel_logs');
    return saved ? JSON.parse(saved) : INITIAL_FUEL_LOGS;
  });

  const [expenses, setExpenses] = useState(() => {
    const saved = localStorage.getItem('transitops_expenses');
    return saved ? JSON.parse(saved) : INITIAL_EXPENSES;
  });

  // Modal open states
  const [fuelModalOpen, setFuelModalOpen] = useState(false);
  const [expModalOpen, setExpModalOpen] = useState(false);

  // Form states
  const [fuelForm, setFuelForm] = useState({ vehicle: '', date: '', liters: '', cost: '' });
  const [expForm, setExpForm] = useState({ trip: '', vehicle: '', toll: '', other: '', maintLinked: '0', status: 'Completed' });

  // Fetch real vehicles for selectors
  useEffect(() => {
    const loadVehicles = async () => {
      if (!currentOrg) return;
      try {
        const res = await vehicleService.list(currentOrg.id);
        setVehicles(res.data || []);
      } catch (err) {
        console.error('Failed to load vehicles:', err);
      }
    };
    loadVehicles();
  }, [currentOrg]);

  const saveFuelLogs = (logs) => {
    setFuelLogs(logs);
    localStorage.setItem('transitops_fuel_logs', JSON.stringify(logs));
  };

  const saveExpenses = (exps) => {
    setExpenses(exps);
    localStorage.setItem('transitops_expenses', JSON.stringify(exps));
  };

  // Submit Fuel Log
  const handleLogFuel = (e) => {
    e.preventDefault();
    if (!fuelForm.vehicle || !fuelForm.date || !fuelForm.liters || !fuelForm.cost) return;

    const newLog = {
      id: `FL-${String(fuelLogs.length + 1).padStart(3, '0')}`,
      vehicle: fuelForm.vehicle,
      date: fuelForm.date,
      liters: parseFloat(fuelForm.liters),
      cost: parseFloat(fuelForm.cost)
    };

    saveFuelLogs([newLog, ...fuelLogs]);
    setFuelForm({ vehicle: '', date: '', liters: '', cost: '' });
    setFuelModalOpen(false);
  };

  // Submit Expense
  const handleAddExpense = (e) => {
    e.preventDefault();
    if (!expForm.trip || !expForm.vehicle || !expForm.toll || !expForm.other) return;

    const newExp = {
      id: `EXP-${String(expenses.length + 1).padStart(3, '0')}`,
      trip: expForm.trip,
      vehicle: expForm.vehicle,
      toll: parseFloat(expForm.toll) || 0,
      other: parseFloat(expForm.other) || 0,
      maintLinked: parseFloat(expForm.maintLinked) || 0,
      status: expForm.status
    };

    saveExpenses([newExp, ...expenses]);
    setExpForm({ trip: '', vehicle: '', toll: '', other: '', maintLinked: '0', status: 'Completed' });
    setExpModalOpen(false);
  };

  // Calculations
  const totalFuelCost = fuelLogs.reduce((sum, item) => sum + item.cost, 0);
  const totalMaintCost = expenses.reduce((sum, item) => sum + item.maintLinked, 0);
  
  // Total operational cost formula (as seen in user sketch): FUEL + MAINT
  const totalOperationalCost = totalFuelCost + totalMaintCost;

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-y-auto p-6 space-y-6">

      {/* ─── Fuel Log Modal ─── */}
      <Dialog open={fuelModalOpen} onOpenChange={setFuelModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Log Fuel Consumption</DialogTitle>
            <DialogDescription>Record fuel fill-up quantity and transaction cost.</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleLogFuel} className="space-y-4">
            <Field label="Vehicle *">
              <Select value={fuelForm.vehicle} onValueChange={(val) => setFuelForm(f => ({ ...f, vehicle: val }))}>
                <SelectTrigger className="w-full bg-muted/30">
                  <SelectValue placeholder="Select vehicle..." />
                </SelectTrigger>
                <SelectContent>
                  {vehicles.map(v => (
                    <SelectItem key={v.id} value={v.registrationNumber}>{v.registrationNumber}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Fill-up Date *">
              <input type="date" value={fuelForm.date} onChange={e => setFuelForm(f => ({ ...f, date: e.target.value }))} className={inputCls} required />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Liters *">
                <input type="number" step="0.1" value={fuelForm.liters} onChange={e => setFuelForm(f => ({ ...f, liters: e.target.value }))} placeholder="e.g. 45" className={inputCls} required />
              </Field>
              <Field label="Fuel Cost (₹) *">
                <input type="number" step="0.01" value={fuelForm.cost} onChange={e => setFuelForm(f => ({ ...f, cost: e.target.value }))} placeholder="e.g. 3500" className={inputCls} required />
              </Field>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" className="h-8 text-xs" onClick={() => setFuelModalOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="h-8 text-xs">Log Fuel</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ─── Expense Modal ─── */}
      <Dialog open={expModalOpen} onOpenChange={setExpModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Other Expense</DialogTitle>
            <DialogDescription>Record tolls, parking, or linked maintenance overheads.</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddExpense} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Trip ID *">
                <input type="text" value={expForm.trip} onChange={e => setExpForm(f => ({ ...f, trip: e.target.value }))} placeholder="e.g. TR-005" className={inputCls} required />
              </Field>
              <Field label="Vehicle *">
                <Select value={expForm.vehicle} onValueChange={(val) => setExpForm(f => ({ ...f, vehicle: val }))}>
                  <SelectTrigger className="w-full bg-muted/30">
                    <SelectValue placeholder="Select vehicle..." />
                  </SelectTrigger>
                  <SelectContent>
                    {vehicles.map(v => (
                      <SelectItem key={v.id} value={v.registrationNumber}>{v.registrationNumber}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Field label="Toll (₹) *">
                <input type="number" value={expForm.toll} onChange={e => setExpForm(f => ({ ...f, toll: e.target.value }))} placeholder="120" className={inputCls} required />
              </Field>
              <Field label="Other Cost (₹) *">
                <input type="number" value={expForm.other} onChange={e => setExpForm(f => ({ ...f, other: e.target.value }))} placeholder="0" className={inputCls} required />
              </Field>
              <Field label="Linked Maint. (₹)">
                <input type="number" value={expForm.maintLinked} onChange={e => setExpForm(f => ({ ...f, maintLinked: e.target.value }))} placeholder="0" className={inputCls} />
              </Field>
            </div>
            <Field label="Trip status">
              <select value={expForm.status} onChange={e => setExpForm(f => ({ ...f, status: e.target.value }))} className={selectCls}>
                <option value="Completed">Completed</option>
                <option value="Available">Available</option>
              </select>
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" className="h-8 text-xs" onClick={() => setExpModalOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="h-8 text-xs">Add Expense</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ─── Fuel Logs Table Card ─── */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
          <div className="flex items-center gap-2">
            <Fuel className="h-4.5 w-4.5 text-primary shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-foreground">Fuel Logs</h3>
              <p className="text-[11px] text-muted-foreground mt-0.5">Recorded diesel/petrol fill-ups across fleet</p>
            </div>
          </div>
          <Button size="sm" className="h-8 text-xs gap-1.5" onClick={() => setFuelModalOpen(true)}>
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
            {fuelLogs.map((log) => (
              <TableRow key={log.id}>
                <TableCell className="font-mono font-semibold text-foreground">{log.vehicle}</TableCell>
                <TableCell className="font-mono text-muted-foreground text-xs">{log.date}</TableCell>
                <TableCell className="font-mono text-muted-foreground">{log.liters} L</TableCell>
                <TableCell className="font-mono text-foreground font-semibold">₹{log.cost.toLocaleString('en-IN')}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* ─── Other Expenses Table Card ─── */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border">
          <div className="flex items-center gap-2">
            <Landmark className="h-4.5 w-4.5 text-primary shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-foreground">Other Expenses (Toll / Misc)</h3>
              <p className="text-[11px] text-muted-foreground mt-0.5">Linked trip costs and maintenance</p>
            </div>
          </div>
          <Button size="sm" className="h-8 text-xs gap-1.5" onClick={() => setExpModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Add Expense
          </Button>
        </div>

        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead>Trip ID</TableHead>
              <TableHead>Vehicle</TableHead>
              <TableHead>Toll</TableHead>
              <TableHead>Other</TableHead>
              <TableHead>Maint. (Linked)</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {expenses.map((exp) => {
              const total = exp.toll + exp.other + exp.maintLinked;
              return (
                <TableRow key={exp.id}>
                  <TableCell className="font-mono font-semibold text-foreground">{exp.trip}</TableCell>
                  <TableCell className="font-mono text-muted-foreground">{exp.vehicle}</TableCell>
                  <TableCell className="font-mono text-muted-foreground">₹{exp.toll.toLocaleString('en-IN')}</TableCell>
                  <TableCell className="font-mono text-muted-foreground">₹{exp.other.toLocaleString('en-IN')}</TableCell>
                  <TableCell className="font-mono text-muted-foreground">₹{exp.maintLinked.toLocaleString('en-IN')}</TableCell>
                  <TableCell className="font-mono text-foreground font-semibold">₹{total.toLocaleString('en-IN')}</TableCell>
                  <TableCell>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                      exp.status === 'Available' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-sky-500/10 text-sky-600 dark:text-sky-400'
                    }`}>
                      {exp.status}
                    </span>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* ─── Bottom Summary Banner ─── */}
      <div className="bg-primary/5 border border-primary/20 rounded-xl p-5 flex items-center justify-between">
        <div className="space-y-1">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">TOTAL OPERATIONAL COST (AUTO)</p>
          <p className="text-[10px] text-muted-foreground leading-normal">
            Calculated as: Fuel Cost (₹{totalFuelCost.toLocaleString('en-IN')}) + Linked Maintenance (₹{totalMaintCost.toLocaleString('en-IN')})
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
