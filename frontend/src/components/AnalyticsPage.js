import React, { useState, useEffect } from 'react';
import {
  Gauge, TrendingUp, IndianRupee, Percent, AlertCircle, Sparkles, Download, FileText
} from 'lucide-react';
import { Button } from './ui/button';
import { useAppContext } from '../context/AppContext';
import { vehicleService } from '../services/vehicleService';
import { fuelLogService } from '../services/fuelLogService';
import { expenseService } from '../services/expenseService';
import { tripService } from '../services/tripService';
import { maintenanceLogService } from '../services/maintenanceLogService';
import { exportAnalyticsPdf } from '../lib/exportAnalyticsPdf';

function downloadCsv(filename, rows) {
  const escape = (v) => {
    const s = v == null ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = rows.map((r) => r.map(escape).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AnalyticsPage() {
  const { currentOrg } = useAppContext();
  const [vehicles, setVehicles] = useState([]);
  const [fuelLogs, setFuelLogs] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [trips, setTrips] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      if (!currentOrg) return;
      try {
        setLoading(true);
        const [vRes, fRes, eRes, tRes, mRes] = await Promise.all([
          vehicleService.list(currentOrg.id, { size: 100 }),
          fuelLogService.list(currentOrg.id, { size: 100 }),
          expenseService.list(currentOrg.id, { size: 100 }),
          tripService.list(currentOrg.id, { size: 100 }),
          maintenanceLogService.list(currentOrg.id, { size: 100 }),
        ]);
        setVehicles(vRes.data || []);
        setFuelLogs(fRes.data || []);
        setExpenses(eRes.data || []);
        setTrips(tRes.data || []);
        setMaintenance(mRes.data || []);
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
  const maintenanceTotal = maintenance.reduce((sum, m) => sum + Number(m.cost || 0), 0);
  const totalOperationalCost = fuelCostTotal + expenseTotal + maintenanceTotal;
  const totalAcquisitionCost = vehicles.reduce((sum, v) => sum + Number(v.acquisitionCost || 0), 0);
  const totalRevenue = trips.reduce((sum, t) => sum + Number(t.revenue || 0), 0);

  const totalLiters = fuelLogs.reduce((sum, log) => sum + Number(log.liters || 0), 0);
  const totalDistance = trips.reduce((sum, t) => sum + Number(t.actualDistance || t.plannedDistance || 0), 0);
  const fuelEfficiency = totalLiters > 0 ? (totalDistance / totalLiters) : 0;

  const onTrip = vehicles.filter((v) => v.status === 'ON_TRIP').length;
  const utilization = vehicles.length > 0 ? Math.round((onTrip / vehicles.length) * 100) : 0;

  const calculatedROI = totalAcquisitionCost > 0
    ? ((totalRevenue - totalOperationalCost) / totalAcquisitionCost) * 100
    : 0;

  // Monthly revenue — last 12 calendar months ending this month
  const now = new Date();
  const monthBuckets = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (11 - i), 1);
    return {
      key: `${d.getFullYear()}-${d.getMonth()}`,
      year: d.getFullYear(),
      monthIndex: d.getMonth(),
      label: d.toLocaleString('en', { month: 'short' }),
      val: 0,
    };
  });
  const bucketMap = Object.fromEntries(monthBuckets.map((b) => [b.key, b]));

  const parseTripDate = (raw) => {
    if (raw == null || raw === '') return null;
    if (typeof raw === 'number') {
      const d = new Date(raw);
      return Number.isNaN(d.getTime()) ? null : d;
    }
    if (Array.isArray(raw) && raw.length >= 3) {
      const d = new Date(raw[0], raw[1] - 1, raw[2]);
      return Number.isNaN(d.getTime()) ? null : d;
    }
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? null : d;
  };

  trips.forEach((t) => {
    if (t.status !== 'COMPLETED') return;
    const revenue = Number(t.revenue || 0);
    if (!revenue) return;
    const d = parseTripDate(t.completedAt) || parseTripDate(t.dateCreated);
    if (!d) return;
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    if (bucketMap[key]) bucketMap[key].val += revenue;
  });

  const revenueByMonth = monthBuckets.map((b) => ({ month: b.label, val: b.val, key: b.key }));
  const maxRevenue = Math.max(1, ...revenueByMonth.map((m) => m.val));
  const chartBarMaxPx = 168;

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
  maintenance.forEach((m) => {
    const vid = m.vehicleId;
    if (!vid) return;
    costByVehicle[vid] = (costByVehicle[vid] || 0) + Number(m.cost || 0);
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

  const exportCsv = () => {
    const summary = [
      ['Metric', 'Value'],
      ['Fuel Efficiency (km/L)', fuelEfficiency.toFixed(2)],
      ['Fleet Utilization %', utilization],
      ['Operational Cost', totalOperationalCost],
      ['Fuel Cost', fuelCostTotal],
      ['Expenses', expenseTotal],
      ['Maintenance Cost', maintenanceTotal],
      ['Revenue', totalRevenue],
      ['ROI %', calculatedROI.toFixed(2)],
      [],
      ['Vehicle', 'Status', 'Type', 'Region', 'Acquisition', 'Odometer'],
      ...vehicles.map((v) => [v.registrationNumber, v.status, v.type, v.region, v.acquisitionCost, v.odometer]),
      [],
      ['Trip', 'Route', 'Status', 'Revenue', 'Distance', 'Fuel'],
      ...trips.map((t) => [
        t.id?.slice(0, 8),
        `${t.source} → ${t.destination}`,
        t.status,
        t.revenue,
        t.actualDistance || t.plannedDistance,
        t.fuelConsumed,
      ]),
    ];
    downloadCsv(`transitops-analytics-${(currentOrg?.name || 'org').replace(/\s+/g, '-')}.csv`, summary);
  };

  const exportPdf = () => {
    exportAnalyticsPdf({
      orgName: currentOrg?.name,
      kpis: {
        fuelEfficiency,
        utilization,
        totalOperationalCost,
        calculatedROI,
        totalRevenue,
        fuelCostTotal,
        maintenanceTotal,
        expenseTotal,
      },
      revenueByMonth,
      costliest,
      vehicles,
      trips,
      fuelLogs,
      maintenance,
      expenses,
    });
  };

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-y-auto p-6 space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-foreground leading-none">Reports & Analytics</h2>
          <p className="text-[11px] text-muted-foreground mt-1">
            {loading ? 'Loading API metrics...' : 'Computed from live vehicles, trips, fuel, maintenance, and expenses'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={exportCsv} disabled={loading}>
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
          <Button size="sm" className="h-8 text-xs gap-1.5" onClick={exportPdf} disabled={loading}>
            <FileText className="h-3.5 w-3.5" />
            Download PDF
          </Button>
        </div>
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
            <p className="text-[10px] text-muted-foreground">Fuel + maint + expenses</p>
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
          <strong className="text-foreground font-semibold">ROI formula:</strong> (Revenue - (Maintenance + Fuel + Expenses)) / Acquisition Cost
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-card border border-border rounded-xl p-5 space-y-6">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Monthly Revenue (Completed Trips)</h3>
            <p className="text-[11px] text-muted-foreground mt-0.5">Last 12 months · from trip.revenue</p>
          </div>
          <div className="flex items-end gap-1.5 h-52 px-2 pt-2 border-b border-border">
            {revenueByMonth.map((item) => {
              const barH = item.val > 0
                ? Math.max(10, Math.round((item.val / maxRevenue) * chartBarMaxPx))
                : 3;
              return (
                <div
                  key={item.key}
                  className="flex-1 min-w-0 flex flex-col justify-end items-center h-full gap-1.5 group relative"
                  title={`₹${item.val.toLocaleString('en-IN')}`}
                >
                  <span className="absolute bottom-[calc(100%-0.25rem)] mb-1 text-[9px] font-bold text-foreground bg-popover border border-border rounded px-1.5 py-0.5 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-sm pointer-events-none z-10">
                    ₹{item.val.toLocaleString('en-IN')}
                  </span>
                  <div
                    className="w-full max-w-[2rem] rounded-t-md bg-primary/85 group-hover:bg-primary transition-[height,background-color] duration-300 ease-out"
                    style={{ height: `${barH}px` }}
                  />
                  <span className="text-[10px] font-semibold text-muted-foreground shrink-0">{item.month}</span>
                </div>
              );
            })}
          </div>
          {revenueByMonth.every((m) => m.val === 0) && !loading && (
            <p className="text-[11px] text-muted-foreground text-center -mt-2">No completed-trip revenue in this period yet.</p>
          )}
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
