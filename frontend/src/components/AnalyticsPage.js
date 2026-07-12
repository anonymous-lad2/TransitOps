import React, { useState, useEffect } from 'react';
import {
  Gauge, TrendingUp, IndianRupee, Percent, BarChart3, Clock,
  ArrowUpRight, AlertCircle, Sparkles
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { vehicleService } from '../services/vehicleService';

// ─── Static Data Mocks if LocalStorage Empty ──────────────────────────────────

const MOCK_REVENUE = [
  { month: 'Jan', val: 42000 },
  { month: 'Feb', val: 51000 },
  { month: 'Mar', val: 48000 },
  { month: 'Apr', val: 65000 },
  { month: 'May', val: 58000 },
  { month: 'Jun', val: 78000 },
  { month: 'Jul', val: 72000 },
];

const MOCK_COSTLIEST = [
  { name: 'TRUCK-11', cost: 18000, color: 'bg-rose-500', width: '90%' },
  { name: 'MINI-03',  cost: 6200,  color: 'bg-amber-500', width: '45%' },
  { name: 'VAN-05',   cost: 3150,  color: 'bg-sky-500',   width: '25%' },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function AnalyticsPage() {
  const { currentOrg } = useAppContext();
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(false);

  // Fetch metrics dynamically from localStorage to show real operational cost!
  const [fuelLogs, setFuelLogs] = useState([]);
  const [expenses, setExpenses] = useState([]);

  useEffect(() => {
    // Sync with fuel expenses page data
    const logs = localStorage.getItem('transitops_fuel_logs');
    const exps = localStorage.getItem('transitops_expenses');
    if (logs) setFuelLogs(JSON.parse(logs));
    if (exps) setExpenses(JSON.parse(exps));
  }, []);

  useEffect(() => {
    const loadVehicles = async () => {
      if (!currentOrg) return;
      try {
        setLoading(true);
        const res = await vehicleService.list(currentOrg.id);
        setVehicles(res.data || []);
      } catch (err) {
        console.error('Failed to fetch vehicles for analytics:', err);
      } finally {
        setLoading(false);
      }
    };
    loadVehicles();
  }, [currentOrg]);

  // Calculations
  const fuelCostTotal = fuelLogs.reduce((sum, log) => sum + log.cost, 0);
  const maintCostTotal = expenses.reduce((sum, exp) => sum + exp.maintLinked, 0);
  const totalOperationalCost = (fuelCostTotal + maintCostTotal) || 34070; // fallback to user design cost if empty

  // Sum total acquisition cost of vehicles for ROI formula: (Revenue - (Maint + Fuel)) / Acquisition Cost
  const totalAcquisitionCost = vehicles.reduce((sum, v) => sum + (v.acquisitionCost || 0), 0) || 12500000;
  
  // Total Mock Revenue sum
  const totalRevenue = MOCK_REVENUE.reduce((sum, item) => sum + item.val, 0);
  
  // Calculate ROI percentage based on formula
  const calculatedROI = totalAcquisitionCost > 0 
    ? ((totalRevenue - totalOperationalCost) / totalAcquisitionCost) * 100 
    : 14.2;

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-y-auto p-6 space-y-6">
      
      {/* Page Header */}
      <div className="px-6 py-5 border-b border-border">
        <h2 className="text-base font-bold text-foreground leading-none">Reports & Analytics</h2>
        <p className="text-[11px] text-muted-foreground mt-1">
          Operational efficiency, revenue metrics, and fleet return on investment.
        </p>
      </div>

      {/* ─── KPI Cards row ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Fuel Efficiency */}
        <div className="bg-card border border-border rounded-xl p-5 space-y-4 hover:shadow-sm transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Fuel Efficiency</span>
            <div className="h-8 w-8 rounded-lg bg-sky-500/10 flex items-center justify-center">
              <Gauge className="h-4.5 w-4.5 text-sky-500" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-black text-foreground tracking-tight">8.4 km/L</p>
            <p className="text-[10px] text-muted-foreground">Fleet average diesel usage</p>
          </div>
        </div>

        {/* Fleet Utilization */}
        <div className="bg-card border border-border rounded-xl p-5 space-y-4 hover:shadow-sm transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Fleet Utilization</span>
            <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
              <TrendingUp className="h-4.5 w-4.5 text-emerald-500" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-black text-foreground tracking-tight">81%</p>
            <p className="text-[10px] text-muted-foreground">Active dispatch allocation rate</p>
          </div>
        </div>

        {/* Operational Cost */}
        <div className="bg-card border border-border rounded-xl p-5 space-y-4 hover:shadow-sm transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Operational Cost</span>
            <div className="h-8 w-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
              <IndianRupee className="h-4.5 w-4.5 text-amber-500" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-black text-foreground tracking-tight">
              ₹{totalOperationalCost.toLocaleString('en-IN')}
            </p>
            <p className="text-[10px] text-muted-foreground">Fuel + linked maintenance spent</p>
          </div>
        </div>

        {/* Vehicle ROI */}
        <div className="bg-card border border-border rounded-xl p-5 space-y-4 hover:shadow-sm transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Vehicle ROI</span>
            <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Percent className="h-4.5 w-4.5 text-primary" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-black text-foreground tracking-tight">
              {calculatedROI.toFixed(1)}%
            </p>
            <div className="flex items-center gap-1 mt-0.5">
              <p className="text-[10px] text-muted-foreground">Net operating yield</p>
              <span className="inline-flex items-center gap-0.5 text-[9px] text-emerald-500 font-semibold bg-emerald-500/10 px-1 rounded">
                <ArrowUpRight className="h-2 w-2" /> +1.2%
              </span>
            </div>
          </div>
        </div>

      </div>

      {/* ROI Note Banner */}
      <div className="border border-border/80 bg-muted/20 p-3 rounded-lg flex items-center gap-2 text-[11px] text-muted-foreground leading-normal">
        <AlertCircle className="h-4 w-4 text-primary shrink-0" />
        <span>
          <strong className="text-foreground font-semibold">ROI formula:</strong> (Revenue - (Maintenance + Fuel)) / Acquisition Cost
        </span>
      </div>

      {/* ─── Charts Section ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Monthly Revenue Chart */}
        <div className="lg:col-span-2 bg-card border border-border rounded-xl p-5 space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Monthly Revenue</h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">Trips billing receipts in INR</p>
          </div>

          {/* Simple Pure CSS Bar Chart */}
          <div className="flex items-end justify-between h-48 pt-6 px-4 border-b border-border relative">
            
            {/* Grid line indicators */}
            <div className="absolute left-0 right-0 top-6 border-t border-dashed border-border/40 text-[9px] text-muted-foreground/40 pl-1 select-none pointer-events-none">₹80k</div>
            <div className="absolute left-0 right-0 top-20 border-t border-dashed border-border/40 text-[9px] text-muted-foreground/40 pl-1 select-none pointer-events-none">₹50k</div>
            <div className="absolute left-0 right-0 top-36 border-t border-dashed border-border/40 text-[9px] text-muted-foreground/40 pl-1 select-none pointer-events-none">₹20k</div>

            {MOCK_REVENUE.map((item) => {
              const maxVal = 80000;
              const pctHeight = `${(item.val / maxVal) * 100}%`;
              return (
                <div key={item.month} className="flex flex-col items-center gap-2 w-1/8 group cursor-pointer relative z-10">
                  {/* Tooltip */}
                  <div className="absolute bottom-full mb-1 bg-popover text-popover-foreground border border-border px-2 py-0.5 rounded text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-md">
                    ₹{item.val.toLocaleString()}
                  </div>
                  {/* Bar */}
                  <div 
                    className="w-8 sm:w-10 rounded-t bg-primary/80 group-hover:bg-primary transition-all duration-300 shadow-sm"
                    style={{ height: pctHeight }}
                  />
                  {/* Label */}
                  <span className="text-[10px] font-semibold text-muted-foreground">{item.month}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Costliest Vehicles list */}
        <div className="bg-card border border-border rounded-xl p-5 flex flex-col justify-between gap-5">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Top Costliest Vehicles</h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">Top overhead contributors in Indian Rupee</p>
          </div>

          <div className="space-y-5 flex-1 flex flex-col justify-center">
            {MOCK_COSTLIEST.map((v) => (
              <div key={v.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="font-mono text-foreground">{v.name}</span>
                  <span className="text-muted-foreground">₹{v.cost.toLocaleString('en-IN')}</span>
                </div>
                {/* Horizontal Progress Bar */}
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div className={`h-full rounded-full ${v.color} transition-all duration-500`} style={{ width: v.width }} />
                </div>
              </div>
            ))}
          </div>

          {/* Sparkline Insights info */}
          <div className="bg-primary/5 rounded-lg p-3 text-[11px] text-muted-foreground leading-normal flex items-start gap-2">
            <Sparkles className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <span>
              <strong className="text-foreground/80 font-semibold">Asset suggestion:</strong> Replacing `TRUCK-11` engine head has increased overall service expense. Consider leasing option to lower CAPEX.
            </span>
          </div>

        </div>

      </div>

    </div>
  );
}
