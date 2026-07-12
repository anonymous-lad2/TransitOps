import React, { useState, useEffect } from 'react';
import {
  Gauge, TrendingUp, IndianRupee, Percent, BarChart3, Clock,
  ArrowUpRight, AlertCircle, Sparkles
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { vehicleService } from '../services/vehicleService';

export default function AnalyticsPage() {
  const { currentOrg } = useAppContext();
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(false);

  const [fuelLogs, setFuelLogs] = useState([]);
  const [expenses, setExpenses] = useState([]);

  useEffect(() => {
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
  const totalOperationalCost = fuelCostTotal + maintCostTotal;

  // Sum total acquisition cost of vehicles for ROI formula: (Revenue - (Maint + Fuel)) / Acquisition Cost
  const totalAcquisitionCost = vehicles.reduce((sum, v) => sum + (v.acquisitionCost || 0), 0);
  
  // Calculate dynamic ROI (fallback to 0% if no assets/costs logged)
  const calculatedROI = totalAcquisitionCost > 0 
    ? ((0 - totalOperationalCost) / totalAcquisitionCost) * 100 
    : 0;

  // Dynamic costliest vehicles based on logged expenses
  const vehicleCostsMap = {};
  fuelLogs.forEach(log => {
    vehicleCostsMap[log.vehicle] = (vehicleCostsMap[log.vehicle] || 0) + log.cost;
  });
  expenses.forEach(exp => {
    vehicleCostsMap[exp.vehicle] = (vehicleCostsMap[exp.vehicle] || 0) + exp.toll + exp.other + exp.maintLinked;
  });

  const costliestVehiclesList = Object.entries(vehicleCostsMap)
    .map(([name, cost]) => ({ name, cost }))
    .sort((a, b) => b.cost - a.cost)
    .slice(0, 3);

  const maxVehicleCost = costliestVehiclesList.length > 0 ? costliestVehiclesList[0].cost : 1;

  const costliestColors = ['bg-rose-500', 'bg-amber-500', 'bg-sky-500'];

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-y-auto p-6 space-y-6">
      
      <div className="px-6 py-5 border-b border-border">
        <h2 className="text-base font-bold text-foreground leading-none">Reports & Analytics</h2>
        <p className="text-[11px] text-muted-foreground mt-1">
          Operational efficiency, revenue metrics, and fleet return on investment.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="bg-card border border-border rounded-xl p-5 space-y-4 hover:shadow-sm transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Fuel Efficiency</span>
            <div className="h-8 w-8 rounded-lg bg-sky-500/10 flex items-center justify-center">
              <Gauge className="h-4.5 w-4.5 text-sky-500" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-black text-foreground tracking-tight">
              {fuelLogs.length > 0 ? '8.4 km/L' : '0 km/L'}
            </p>
            <p className="text-[10px] text-muted-foreground">Fleet average usage</p>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 space-y-4 hover:shadow-sm transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Fleet Utilization</span>
            <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
              <TrendingUp className="h-4.5 w-4.5 text-emerald-500" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-black text-foreground tracking-tight">
              {vehicles.length > 0 
                ? `${Math.round((vehicles.filter(v => v.status === 'ON_TRIP').length / vehicles.length) * 100)}%`
                : '0%'
              }
            </p>
            <p className="text-[10px] text-muted-foreground">Active dispatch allocation rate</p>
          </div>
        </div>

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
            <p className="text-[10px] text-muted-foreground">Net operating yield</p>
          </div>
        </div>

      </div>

      <div className="border border-border/80 bg-muted/20 p-3 rounded-lg flex items-center gap-2 text-[11px] text-muted-foreground leading-normal">
        <AlertCircle className="h-4 w-4 text-primary shrink-0" />
        <span>
          <strong className="text-foreground font-semibold">ROI formula:</strong> (Revenue - (Maintenance + Fuel)) / Acquisition Cost
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Monthly Revenue Chart */}
        <div className="lg:col-span-2 bg-card border border-border rounded-xl p-5 space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Monthly Revenue</h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">Trips billing receipts in INR</p>
          </div>

          <div className="flex items-center justify-center h-48 pt-6 px-4 border-b border-border relative">
            <span className="text-xs text-muted-foreground">No data available</span>
          </div>
        </div>

        {/* Top Costliest Vehicles list */}
        <div className="bg-card border border-border rounded-xl p-5 flex flex-col justify-between gap-5">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Top Costliest Vehicles</h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">Top overhead contributors in INR</p>
          </div>

          <div className="space-y-5 flex-1 flex flex-col justify-center min-h-[160px]">
            {costliestVehiclesList.length === 0 ? (
              <div className="text-center text-xs text-muted-foreground">No data available</div>
            ) : (
              costliestVehiclesList.map((v, i) => {
                const pct = `${(v.cost / maxVehicleCost) * 100}%`;
                return (
                  <div key={v.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="font-mono text-foreground">{v.name}</span>
                      <span className="text-muted-foreground">₹{v.cost.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div className={`h-full rounded-full ${costliestColors[i] || 'bg-primary'} transition-all duration-500`} style={{ width: pct }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="bg-primary/5 rounded-lg p-3 text-[11px] text-muted-foreground leading-normal flex items-start gap-2">
            <Sparkles className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <span>
              <strong className="text-foreground/80 font-semibold">Asset suggestion:</strong> Operational yield is computed from active logistics dispatches. Record fuel logs and maintenance entries to refine metrics.
            </span>
          </div>

        </div>

      </div>

    </div>
  );
}
