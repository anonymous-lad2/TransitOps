import React, { useState, useEffect } from 'react';
import {
  Gauge, TrendingUp, IndianRupee, Percent, AlertCircle, Sparkles
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { vehicleService } from '../services/vehicleService';
import { fuelLogService } from '../services/fuelLogService';
import { expenseService } from '../services/expenseService';
import { tripService } from '../services/tripService';

export default function AnalyticsPage() {
  const { currentOrg } = useAppContext();
  const [vehicles, setVehicles] = useState([]);
  const [fuelLogs, setFuelLogs] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!currentOrg) return;
      try {
        setLoading(true);
        const [vRes, fRes, eRes, tRes] = await Promise.all([
          vehicleService.list(currentOrg.id),
          fuelLogService.list(currentOrg.id),
          expenseService.list(currentOrg.id),
          tripService.list(currentOrg.id),
        ]);
        setVehicles(vRes.data || []);
        setFuelLogs(fRes.data || []);
        setExpenses(eRes.data || []);
        setTrips(tRes.data || []);
      } catch (err) {
        console.error('Failed to fetch analytics data:', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [currentOrg]);

  const fuelCostTotal = fuelLogs.reduce((sum, log) => sum + Number(log.totalCost || 0), 0);
  const expenseTotal = expenses.reduce((sum, exp) => sum + Number(exp.amount || 0), 0);
  const totalOperationalCost = fuelCostTotal + expenseTotal;
  const totalAcquisitionCost = vehicles.reduce((sum, v) => sum + Number(v.acquisitionCost || 0), 0);
  const totalRevenue = trips.reduce((sum, t) => sum + Number(t.revenue || 0), 0);

  const totalLiters = fuelLogs.reduce((sum, log) => sum + Number(log.liters || 0), 0);
  const totalOdo = vehicles.reduce((sum, v) => sum + Number(v.odometer || 0), 0);
  const fuelEfficiency = totalLiters > 0 ? (totalOdo / totalLiters) : 0;

  const onTrip = vehicles.filter((v) => v.status === 'ON_TRIP').length;
  const utilization = vehicles.length > 0 ? Math.round((onTrip / vehicles.length) * 100) : 0;

  const calculatedROI = totalAcquisitionCost > 0
    ? ((totalRevenue - totalOperationalCost) / totalAcquisitionCost) * 100
    : 0;

  // Monthly revenue buckets from trip.completedAt / dateCreated
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const revenueByMonth = monthNames.map((month, idx) => {
    const val = trips.reduce((sum, t) => {
      const raw = t.completedAt || t.dateCreated;
      if (!raw || t.status !== 'COMPLETED') return sum;
      const d = new Date(typeof raw === 'number' ? raw : raw);
      return d.getMonth() === idx ? sum + Number(t.revenue || 0) : sum;
    }, 0);
    return { month, val };
  });
  const maxRevenue = Math.max(1, ...revenueByMonth.map((m) => m.val));

  // Costliest vehicles = fuel + expenses by vehicleId
  const costByVehicle = {};
  fuelLogs.forEach((log) => {
    if (!log.vehicleId) return;
    costByVehicle[log.vehicleId] = (costByVehicle[log.vehicleId] || 0) + Number(log.totalCost || 0);
  });
  expenses.forEach((exp) => {
    if (!exp.vehicleId) return;
    costByVehicle[exp.vehicleId] = (costByVehicle[exp.vehicleId] || 0) + Number(exp.amount || 0);
  });
  const costliest = Object.entries(costByVehicle)
    .map(([id, cost]) => {
      const v = vehicles.find((x) => x.id === id);
      return { name: v?.registrationNumber || id.slice(0, 8), cost };
    })
    .sort((a, b) => b.cost - a.cost)
    .slice(0, 5);
  const maxCost = Math.max(1, ...costliest.map((c) => c.cost));
  const costColors = ['bg-rose-500', 'bg-amber-500', 'bg-sky-500', 'bg-violet-500', 'bg-emerald-500'];

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-y-auto p-6 space-y-6">
      <div>
        <h2 className="text-base font-bold text-foreground leading-none">Reports & Analytics</h2>
        <p className="text-[11px] text-muted-foreground mt-1">
          {loading ? 'Loading API metrics...' : 'Computed from live vehicles, trips, fuel, and expenses'}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Fuel Efficiency</span>
            <div className="h-8 w-8 rounded-lg bg-sky-500/10 flex items-center justify-center">
              <Gauge className="h-4.5 w-4.5 text-sky-500" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-black text-foreground tracking-tight">
              {fuelEfficiency > 0 ? `${fuelEfficiency.toFixed(1)} km/L` : '—'}
            </p>
            <p className="text-[10px] text-muted-foreground">Odometer / liters logged</p>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Fleet Utilization</span>
            <div className="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
              <TrendingUp className="h-4.5 w-4.5 text-emerald-500" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-black text-foreground tracking-tight">{utilization}%</p>
            <p className="text-[10px] text-muted-foreground">{onTrip} of {vehicles.length} on trip</p>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 space-y-4">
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
            <p className="text-[10px] text-muted-foreground">Fuel + expenses</p>
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Vehicle ROI</span>
            <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Percent className="h-4.5 w-4.5 text-primary" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-black text-foreground tracking-tight">{calculatedROI.toFixed(1)}%</p>
            <p className="text-[10px] text-muted-foreground">Revenue ₹{totalRevenue.toLocaleString('en-IN')}</p>
          </div>
        </div>
      </div>

      <div className="border border-border/80 bg-muted/20 p-3 rounded-lg flex items-center gap-2 text-[11px] text-muted-foreground">
        <AlertCircle className="h-4 w-4 text-primary shrink-0" />
        <span>
          <strong className="text-foreground font-semibold">ROI formula:</strong> (Revenue - (Expenses + Fuel)) / Acquisition Cost
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-card border border-border rounded-xl p-5 space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Monthly Revenue (Completed Trips)</h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">From trip.revenue on completed trips</p>
          </div>
          <div className="flex items-end justify-between h-48 pt-6 px-4 border-b border-border relative gap-1">
            {revenueByMonth.map((item) => {
              const pctHeight = `${Math.max(2, (item.val / maxRevenue) * 100)}%`;
              return (
                <div key={item.month} className="flex flex-col items-center gap-2 flex-1 group cursor-pointer relative z-10">
                  <div className="absolute bottom-full mb-1 bg-popover text-popover-foreground border border-border px-2 py-0.5 rounded text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-md">
                    ₹{item.val.toLocaleString()}
                  </div>
                  <div className="w-full max-w-10 rounded-t bg-primary/80 group-hover:bg-primary transition-all" style={{ height: item.val > 0 ? pctHeight : '2px' }} />
                  <span className="text-[10px] font-semibold text-muted-foreground">{item.month}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 flex flex-col gap-5">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Top Costliest Vehicles</h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">Fuel + expenses by vehicle</p>
          </div>
          <div className="space-y-5 flex-1">
            {costliest.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">No cost data yet.</p>
            ) : (
              costliest.map((v, i) => (
                <div key={v.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="font-mono text-foreground">{v.name}</span>
                    <span className="text-muted-foreground">₹{v.cost.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div className={`h-full rounded-full ${costColors[i % costColors.length]}`} style={{ width: `${(v.cost / maxCost) * 100}%` }} />
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="bg-primary/5 rounded-lg p-3 text-[11px] text-muted-foreground leading-normal flex items-start gap-2">
            <Sparkles className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <span>Metrics update automatically as you add fuel, expenses, and trips.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
