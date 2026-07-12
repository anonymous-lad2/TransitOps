import React, { useState, useEffect } from 'react';
import {
  MapPin, Truck, Users, Package, Navigation, Play,
  CheckCircle2, XCircle, ArrowRight, ShieldAlert, Check, RefreshCw, AlertTriangle
} from 'lucide-react';
import { Button } from './ui/button';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select';
import { vehicleService } from '../services/vehicleService';
import { driverService } from '../services/driverService';
import { tripService } from '../services/tripService';
import { useAppContext } from '../context/AppContext';
import { Pagination, DEFAULT_PAGE_SIZE } from './ui/pagination';

const STATUS_FLOW = ['DRAFT', 'DISPATCHED', 'COMPLETED', 'CANCELLED'];

const STATUS_LABEL = {
  DRAFT: 'Draft',
  DISPATCHED: 'Dispatched',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};

export default function TripsPage() {
  const { currentOrg, currentUser } = useAppContext();

  const [apiVehicles, setApiVehicles] = useState([]);
  const [apiDrivers, setApiDrivers] = useState([]);
  const [trips, setTrips] = useState([]);
  const [page, setPage] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState(null);

  const [source, setSource] = useState('');
  const [destination, setDestination] = useState('');
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [selectedDriverId, setSelectedDriverId] = useState('');
  const [cargoWeight, setCargoWeight] = useState('');
  const [distance, setDistance] = useState('');
  const [activeStep, setActiveStep] = useState('DRAFT');
  const [completeTrip, setCompleteTrip] = useState(null);
  const [endOdometer, setEndOdometer] = useState('');
  const [fuelConsumed, setFuelConsumed] = useState('');
  const [revenue, setRevenue] = useState('');

  const loadVehicles = async () => {
    if (!currentOrg) return;
    try {
      const [vRes, dRes] = await Promise.all([
        vehicleService.list(currentOrg.id, { status: 'AVAILABLE', size: 100 }),
        driverService.list(currentOrg.id, { status: 'AVAILABLE', size: 100 }),
      ]);
      const today = new Date().toISOString().slice(0, 10);
      setApiVehicles(vRes.data || []);
      setApiDrivers((dRes.data || []).filter((d) => !d.licenseExpiryDate || d.licenseExpiryDate >= today));
    } catch (err) {
      console.error('Failed to load dispatch options:', err);
    }
  };

  const loadTrips = async (status = activeStep, pageOverride = page) => {
    if (!currentOrg) return;
    try {
      setLoading(true);
      setApiError(null);
      const tRes = await tripService.list(currentOrg.id, {
        status,
        page: pageOverride,
        size: DEFAULT_PAGE_SIZE,
      });
      setTrips(tRes.data || []);
      setTotalElements(tRes.paging?.totalElements ?? (tRes.data || []).length);
    } catch (err) {
      console.error('Failed to load trips data:', err);
      setApiError(err.message || 'Failed to load trips.');
    } finally {
      setLoading(false);
    }
  };

  const loadData = async () => {
    await Promise.all([loadVehicles(), loadTrips()]);
  };

  useEffect(() => {
    loadVehicles();
  }, [currentOrg]);

  useEffect(() => {
    setPage(0);
  }, [currentOrg, activeStep]);

  useEffect(() => {
    loadTrips();
  }, [currentOrg, activeStep, page]);

  const availableVehicles = apiVehicles;
  const availableDrivers = apiDrivers;

  const selectedVehicleObj = apiVehicles.find((v) => v.id === selectedVehicleId);
  const maxCap = selectedVehicleObj ? selectedVehicleObj.maxLoadCapacity : null;
  const cargoNum = parseFloat(cargoWeight) || 0;
  const isBlocked = maxCap !== null && cargoNum > maxCap;
  const exceededBy = isBlocked ? (cargoNum - maxCap).toFixed(1) : 0;

  const handleCreateTrip = async (e, status = 'DRAFT') => {
    e.preventDefault();
    if (!currentOrg || isBlocked || !source || !destination || !selectedVehicleId || !selectedDriverId || !cargoWeight) return;

    const payload = {
      organizationId: currentOrg.id,
      createdByUserId: currentUser?.id || null,
      source: source.trim(),
      destination: destination.trim(),
      vehicleId: selectedVehicleId,
      driverId: selectedDriverId,
      cargoWeight: parseFloat(cargoWeight),
      plannedDistance: distance ? parseFloat(distance) : null,
      status,
    };

    try {
      setApiError(null);
      await tripService.create(payload);
      setSource('');
      setDestination('');
      setSelectedVehicleId('');
      setSelectedDriverId('');
      setCargoWeight('');
      setDistance('');
      setPage(0);
      setActiveStep(status);
      await Promise.all([loadVehicles(), loadTrips(status, 0)]);
    } catch (err) {
      console.error('Create trip failed:', err);
      setApiError(err.message || 'Failed to create trip.');
    }
  };

  const handleStatusChange = async (trip, newStatus, extras = {}) => {
    if (!currentOrg || !trip?.id) return;
    try {
      setApiError(null);
      // Send only mutable trip fields — never spread list DTO extras
      await tripService.update(trip.id, {
        organizationId: currentOrg.id,
        source: trip.source,
        destination: trip.destination,
        vehicleId: trip.vehicleId,
        driverId: trip.driverId,
        cargoWeight: trip.cargoWeight,
        plannedDistance: trip.plannedDistance,
        startOdometer: trip.startOdometer,
        endOdometer: trip.endOdometer,
        fuelConsumed: trip.fuelConsumed,
        revenue: trip.revenue,
        actualDistance: trip.actualDistance,
        status: newStatus,
        ...extras,
      });
      // Stay on the current board step; only this trip leaves the list
      setTrips((prev) => prev.filter((t) => t.id !== trip.id));
      setTotalElements((n) => Math.max(0, n - 1));
      setCompleteTrip(null);
      setEndOdometer('');
      setFuelConsumed('');
      setRevenue('');
      await loadVehicles();
    } catch (err) {
      setApiError(err.message || 'Failed to update trip status.');
      await loadTrips(activeStep, page);
    }
  };

  const submitComplete = async (e) => {
    e.preventDefault();
    if (!completeTrip) return;
    await handleStatusChange(completeTrip, 'COMPLETED', {
      endOdometer: endOdometer ? parseFloat(endOdometer) : null,
      fuelConsumed: fuelConsumed ? parseFloat(fuelConsumed) : null,
      revenue: revenue ? parseFloat(revenue) : completeTrip.revenue || 0,
    });
  };

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <div className="px-6 py-5 border-b border-border flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-foreground leading-none">Trip Dispatcher</h2>
          <p className="text-[11px] text-muted-foreground mt-1">
            Plan, allocate, and dispatch trips with API-backed data.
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
        <div className="lg:w-96 shrink-0 p-6 overflow-y-auto">
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-border bg-muted/20">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-3">Trip Lifecycle</p>
              <div className="flex items-center justify-between relative px-2">
                <div className="absolute left-4 right-4 top-3 h-[2px] bg-muted z-0" />
                {STATUS_FLOW.map((step) => {
                  const active = step === activeStep;
                  return (
                    <button key={step} type="button" onClick={() => setActiveStep(step)} className="flex flex-col items-center z-10 focus:outline-none cursor-pointer">
                      <div className={`h-6.5 w-6.5 rounded-full flex items-center justify-center border text-[10px] font-bold transition-all ${
                        active ? 'bg-primary border-primary text-primary-foreground shadow-sm' : 'bg-card border-border text-muted-foreground'
                      }`}>
                        {STATUS_LABEL[step].charAt(0)}
                      </div>
                      <span className={`text-[9px] font-semibold mt-1 ${active ? 'text-primary' : 'text-muted-foreground'}`}>
                        {STATUS_LABEL[step]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={(e) => handleCreateTrip(e, 'DISPATCHED')} className="p-5 space-y-4">
              <p className="text-xs font-bold text-foreground uppercase tracking-wide border-b border-border/60 pb-1">Create Trip</p>
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Source</label>
                  <div className="relative">
                    <MapPin className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <input type="text" value={source} onChange={(e) => setSource(e.target.value)} placeholder="e.g. Depot A" className="pl-8 pr-3 py-1.5 w-full rounded-md border border-border bg-muted/30 text-xs focus:outline-none focus:ring-2 focus:ring-ring" required />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Destination</label>
                  <div className="relative">
                    <MapPin className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <input type="text" value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="e.g. Hub B" className="pl-8 pr-3 py-1.5 w-full rounded-md border border-border bg-muted/30 text-xs focus:outline-none focus:ring-2 focus:ring-ring" required />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Vehicle (Available)</label>
                  <Select value={selectedVehicleId} onValueChange={setSelectedVehicleId} className="w-full">
                    <SelectTrigger className="w-full bg-muted/30"><SelectValue placeholder="Select vehicle..." /></SelectTrigger>
                    <SelectContent>
                      {availableVehicles.length === 0 ? (
                        <SelectItem value="none" disabled>No vehicles available</SelectItem>
                      ) : (
                        availableVehicles.map((v) => (
                          <SelectItem key={v.id} value={v.id}>
                            {v.registrationNumber} — {v.maxLoadCapacity} kg
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Driver (Available)</label>
                  <Select value={selectedDriverId} onValueChange={setSelectedDriverId} className="w-full">
                    <SelectTrigger className="w-full bg-muted/30"><SelectValue placeholder="Select driver..." /></SelectTrigger>
                    <SelectContent>
                      {availableDrivers.length === 0 ? (
                        <SelectItem value="none" disabled>No drivers available</SelectItem>
                      ) : (
                        availableDrivers.map((d) => (
                          <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Cargo Weight (kg)</label>
                  <div className="relative">
                    <Package className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <input type="number" value={cargoWeight} onChange={(e) => setCargoWeight(e.target.value)} className="pl-8 pr-3 py-1.5 w-full rounded-md border border-border bg-muted/30 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-ring" required />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Planned Distance (km)</label>
                  <div className="relative">
                    <Navigation className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <input type="number" value={distance} onChange={(e) => setDistance(e.target.value)} className="pl-8 pr-3 py-1.5 w-full rounded-md border border-border bg-muted/30 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-ring" />
                  </div>
                </div>
              </div>

              {selectedVehicleObj && cargoWeight && (
                <div className={`p-3 rounded-lg border text-[11px] leading-relaxed flex gap-2 ${
                  isBlocked ? 'bg-destructive/10 border-destructive/20 text-destructive' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                }`}>
                  {isBlocked ? (
                    <>
                      <ShieldAlert className="h-4 w-4 shrink-0" />
                      <div>
                        <p className="font-semibold">Capacity Blocked</p>
                        <p>Exceeded by {exceededBy} kg</p>
                      </div>
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4 shrink-0" />
                      <div>
                        <p className="font-semibold">Capacity Safe</p>
                        <p>{cargoNum} / {maxCap} kg</p>
                      </div>
                    </>
                  )}
                </div>
              )}

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isBlocked || !source || !destination || !selectedVehicleId || !selectedDriverId || !cargoWeight || !currentOrg}
                  className="flex-1 h-9 text-xs"
                  onClick={(e) => handleCreateTrip(e, 'DRAFT')}
                >
                  Save Draft
                </Button>
                <Button
                  type="submit"
                  disabled={isBlocked || !source || !destination || !selectedVehicleId || !selectedDriverId || !cargoWeight || !currentOrg}
                  className="flex-1 h-9 text-xs"
                >
                  Dispatch
                </Button>
              </div>
            </form>
          </div>
        </div>

        <div className="flex-1 p-6 overflow-y-auto">
          <div className="bg-card border border-border rounded-xl overflow-hidden flex flex-col h-full min-h-[400px]">
            <div className="px-5 py-4 border-b border-border shrink-0">
              <h3 className="text-sm font-semibold text-foreground">Live Board</h3>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {totalElements} {STATUS_LABEL[activeStep]?.toLowerCase() || ''} trips
              </p>
            </div>
            <div className="flex-1 p-5 space-y-3.5 overflow-y-auto">
              {loading ? (
                <div className="py-16 text-center text-sm text-muted-foreground">Loading trips...</div>
              ) : trips.length === 0 ? (
                <div className="py-16 text-center text-sm text-muted-foreground">No trips yet. Dispatch one from the form.</div>
              ) : (
                trips.map((trip) => (
                  <div key={trip.id} className="border border-border/80 rounded-xl bg-muted/15 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-foreground text-sm">{trip.id?.slice(0, 8)}</span>
                        <span className="text-xs font-semibold text-primary/95 flex items-center gap-1">
                          <Truck className="h-3.5 w-3.5" />
                          {trip.vehicleRegistrationNumber || trip.vehicleName || '—'}
                        </span>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {trip.driverName || '—'}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-foreground flex items-center gap-2">
                        <span>{trip.source}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span>{trip.destination}</span>
                      </p>
                      <div className="flex items-center gap-3.5 text-[11px] text-muted-foreground">
                        <span className="font-mono">Cargo: {trip.cargoWeight} kg</span>
                        {trip.plannedDistance != null && (
                          <>
                            <span>·</span>
                            <span className="font-mono">Distance: {trip.plannedDistance} km</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold ${
                        trip.status === 'DISPATCHED' ? 'bg-sky-500/10 text-sky-600 dark:text-sky-400' :
                        trip.status === 'COMPLETED' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' :
                        trip.status === 'CANCELLED' ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400' :
                        'bg-muted text-muted-foreground'
                      }`}>
                        {STATUS_LABEL[trip.status] || trip.status}
                      </span>
                      <div className="flex gap-1.5">
                        {trip.status === 'DRAFT' && (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-sky-500"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleStatusChange(trip, 'DISPATCHED');
                            }}
                            title="Dispatch"
                          >
                            <Play className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {trip.status === 'DISPATCHED' && (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-emerald-500"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setCompleteTrip(trip);
                              setEndOdometer(trip.startOdometer ? String(Number(trip.startOdometer) + Number(trip.plannedDistance || 0)) : '');
                              setFuelConsumed(trip.fuelConsumed != null ? String(trip.fuelConsumed) : '');
                              setRevenue(trip.revenue != null ? String(trip.revenue) : '5000');
                            }}
                            title="Complete"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {(trip.status === 'DRAFT' || trip.status === 'DISPATCHED') && (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-destructive"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleStatusChange(trip, 'CANCELLED');
                            }}
                            title="Cancel"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="px-5 border-t border-border shrink-0">
              <Pagination
                page={page}
                pageSize={DEFAULT_PAGE_SIZE}
                totalElements={totalElements}
                onPageChange={setPage}
              />
            </div>
          </div>
        </div>
      </div>

      {completeTrip && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={submitComplete} className="bg-card border border-border rounded-xl p-5 w-full max-w-md space-y-3 shadow-xl">
            <h3 className="text-sm font-bold">Complete Trip</h3>
            <p className="text-[11px] text-muted-foreground">
              {completeTrip.source} → {completeTrip.destination}
            </p>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground">End odometer (km)</label>
              <input type="number" step="0.1" value={endOdometer} onChange={(e) => setEndOdometer(e.target.value)} className="w-full rounded-md border border-border bg-muted/30 px-3 py-2 text-xs" required />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground">Fuel consumed (L)</label>
              <input type="number" step="0.01" value={fuelConsumed} onChange={(e) => setFuelConsumed(e.target.value)} className="w-full rounded-md border border-border bg-muted/30 px-3 py-2 text-xs" />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground">Revenue (₹)</label>
              <input type="number" step="0.01" value={revenue} onChange={(e) => setRevenue(e.target.value)} className="w-full rounded-md border border-border bg-muted/30 px-3 py-2 text-xs" />
            </div>
            <div className="flex gap-2 pt-1">
              <Button type="button" variant="outline" size="sm" className="h-8 text-xs flex-1" onClick={() => setCompleteTrip(null)}>Cancel</Button>
              <Button type="submit" size="sm" className="h-8 text-xs flex-1">Mark Completed</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
