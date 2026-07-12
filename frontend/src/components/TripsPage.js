import React, { useState, useEffect } from 'react';
import {
  MapPin, Truck, Users, Package, Navigation, AlertCircle, Play,
  CheckCircle2, XCircle, FileText, ArrowRight, ShieldAlert, Check
} from 'lucide-react';
import { Button } from './ui/button';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select';
import { vehicleService } from '../services/vehicleService';
import { useAppContext } from '../context/AppContext';

const STATUS_FLOW = ['Draft', 'Dispatched', 'Completed', 'Cancelled'];

export default function TripsPage() {
  const { currentOrg } = useAppContext();
  
  const [apiVehicles, setApiVehicles] = useState([]);
  const [loadingVehicles, setLoadingVehicles] = useState(false);
  const [drivers, setDrivers] = useState([]);
  
  const [trips, setTrips] = useState(() => {
    const saved = localStorage.getItem('transitops_trips');
    return saved ? JSON.parse(saved) : []; // DEFAULT TO EMPTY ARRAY - NO MOCK DATA!
  });

  useEffect(() => {
    // Load drivers list from localstorage to show registered ones in dropdown
    const savedDrivers = localStorage.getItem('transitops_drivers');
    if (savedDrivers) setDrivers(JSON.parse(savedDrivers));
  }, []);

  const saveTrips = (newTrips) => {
    setTrips(newTrips);
    localStorage.setItem('transitops_trips', JSON.stringify(newTrips));
  };

  const [source, setSource] = useState('');
  const [destination, setDestination] = useState('');
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [selectedDriver, setSelectedDriver] = useState('');
  const [cargoWeight, setCargoWeight] = useState('');
  const [distance, setDistance] = useState('');
  const [activeStep, setActiveStep] = useState('Draft');

  useEffect(() => {
    const loadVehicles = async () => {
      if (!currentOrg) return;
      try {
        setLoadingVehicles(true);
        const res = await vehicleService.list(currentOrg.id);
        setApiVehicles(res.data || []);
      } catch (err) {
        console.error('Failed to fetch vehicles for trips:', err);
      } finally {
        setLoadingVehicles(false);
      }
    };
    loadVehicles();
  }, [currentOrg]);

  const availableVehicles = apiVehicles.filter(v => v.status === 'AVAILABLE');
  const availableDrivers = drivers.filter(d => d.status === 'Available');

  const selectedVehicleObj = apiVehicles.find(v => v.id === selectedVehicleId);
  const maxCap = selectedVehicleObj ? selectedVehicleObj.maxLoadCapacity : null;
  const cargoNum = parseFloat(cargoWeight) || 0;

  const isBlocked = maxCap !== null && cargoNum > maxCap;
  const exceededBy = isBlocked ? (cargoNum - maxCap).toFixed(1) : 0;

  const handleCreateTrip = (e) => {
    e.preventDefault();
    if (isBlocked || !source || !destination || !selectedVehicleId || !selectedDriver || !cargoWeight || !distance) return;

    const newTrip = {
      id: `TR-${String(trips.length + 1).padStart(3, '0')}`,
      source,
      destination,
      vehicle: selectedVehicleObj.registrationNumber,
      driver: selectedDriver,
      cargoWeight: parseFloat(cargoWeight),
      distance: parseFloat(distance),
      status: 'Dispatched',
      eta: `${Math.round(parseFloat(distance) * 1.2)} min`
    };

    try {
      vehicleService.update(selectedVehicleId, {
        ...selectedVehicleObj,
        status: 'ON_TRIP'
      });
      setApiVehicles(prev => prev.map(v => v.id === selectedVehicleId ? { ...v, status: 'ON_TRIP' } : v));
    } catch (err) {
      console.error('Failed to update vehicle status:', err);
    }

    saveTrips([newTrip, ...trips]);

    // Clear form
    setSource('');
    setDestination('');
    setSelectedVehicleId('');
    setSelectedDriver('');
    setCargoWeight('');
    setDistance('');
    setActiveStep('Draft');
  };

  const handleStatusChange = (tripId, newStatus) => {
    const updated = trips.map(t => {
      if (t.id !== tripId) return t;
      return {
        ...t,
        status: newStatus,
        eta: newStatus === 'Completed' ? '—' : t.eta
      };
    });
    saveTrips(updated);
  };

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <div className="px-6 py-5 border-b border-border">
        <h2 className="text-base font-bold text-foreground leading-none">Trip Dispatcher</h2>
        <p className="text-[11px] text-muted-foreground mt-1">
          Plan, allocate, and dispatch trips with automatic capacity verification.
        </p>
      </div>

      <div className="flex flex-1 min-h-0 flex-col lg:flex-row gap-0 divide-y lg:divide-y-0 lg:divide-x divide-border overflow-hidden">
        
        {/* LEFT FORM */}
        <div className="lg:w-96 shrink-0 p-6 overflow-y-auto">
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-border bg-muted/20">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-3">Trip Lifecycle</p>
              
              <div className="flex items-center justify-between relative px-2">
                <div className="absolute left-4 right-4 top-3 h-[2px] bg-muted z-0" />
                {STATUS_FLOW.map((step) => {
                  const active = step === activeStep;
                  return (
                    <button
                      key={step}
                      type="button"
                      onClick={() => setActiveStep(step)}
                      className="flex flex-col items-center z-10 focus:outline-none cursor-pointer"
                    >
                      <div className={`h-6.5 w-6.5 rounded-full flex items-center justify-center border text-[10px] font-bold transition-all ${
                        active 
                          ? 'bg-primary border-primary text-primary-foreground shadow-sm'
                          : 'bg-card border-border text-muted-foreground hover:border-muted-foreground'
                      }`}>
                        {step.charAt(0)}
                      </div>
                      <span className={`text-[9px] font-semibold mt-1 transition-colors ${active ? 'text-primary' : 'text-muted-foreground'}`}>
                        {step}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleCreateTrip} className="p-5 space-y-4">
              <p className="text-xs font-bold text-foreground uppercase tracking-wide border-b border-border/60 pb-1">Create Trip</p>
              
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Source Depot/Hub</label>
                  <div className="relative">
                    <MapPin className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <input
                      type="text"
                      value={source}
                      onChange={e => setSource(e.target.value)}
                      placeholder="e.g. Gandhinagar Depot"
                      className="pl-8 pr-3 py-1.5 w-full rounded-md border border-border bg-muted/30 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Destination Hub/Site</label>
                  <div className="relative">
                    <MapPin className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <input
                      type="text"
                      value={destination}
                      onChange={e => setDestination(e.target.value)}
                      placeholder="e.g. Ahmedabad Hub"
                      className="pl-8 pr-3 py-1.5 w-full rounded-md border border-border bg-muted/30 text-xs text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Vehicle (Available Only)</label>
                  <Select value={selectedVehicleId} onValueChange={setSelectedVehicleId}>
                    <SelectTrigger className="w-full bg-muted/30">
                      <SelectValue placeholder="Select available vehicle..." />
                    </SelectTrigger>
                    <SelectContent>
                      {availableVehicles.length === 0 ? (
                        <SelectItem value="" disabled>No vehicles available</SelectItem>
                      ) : (
                        availableVehicles.map(v => (
                          <SelectItem key={v.id} value={v.id}>
                            {v.registrationNumber} — {v.maxLoadCapacity} kg capacity
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Driver (Available Only)</label>
                  <Select value={selectedDriver} onValueChange={setSelectedDriver}>
                    <SelectTrigger className="w-full bg-muted/30">
                      <SelectValue placeholder="Select available driver..." />
                    </SelectTrigger>
                    <SelectContent>
                      {availableDrivers.length === 0 ? (
                        <SelectItem value="" disabled>No drivers available</SelectItem>
                      ) : (
                        availableDrivers.map(d => (
                          <SelectItem key={d.name} value={d.name}>{d.name}</SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Cargo Weight (kg)</label>
                  <div className="relative">
                    <Package className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <input
                      type="number"
                      value={cargoWeight}
                      onChange={e => setCargoWeight(e.target.value)}
                      placeholder="e.g. 450"
                      className="pl-8 pr-3 py-1.5 w-full rounded-md border border-border bg-muted/30 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring font-mono"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Planned Distance (km)</label>
                  <div className="relative">
                    <Navigation className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <input
                      type="number"
                      value={distance}
                      onChange={e => setDistance(e.target.value)}
                      placeholder="e.g. 38"
                      className="pl-8 pr-3 py-1.5 w-full rounded-md border border-border bg-muted/30 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring font-mono"
                      required
                    />
                  </div>
                </div>
              </div>

              {selectedVehicleObj && cargoWeight && (
                <div className={`p-3 rounded-lg border text-[11px] leading-relaxed flex gap-2 ${
                  isBlocked
                    ? 'bg-destructive/10 border-destructive/20 text-destructive'
                    : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                }`}>
                  {isBlocked ? (
                    <>
                      <AlertCircle className="h-4 w-4 shrink-0 text-destructive" />
                      <div>
                        <p className="font-semibold">Capacity Blocked</p>
                        <p>Vehicle Max: {maxCap} kg</p>
                        <p>Cargo weight: {cargoNum} kg</p>
                        <p className="font-bold mt-1">✗ Capacity exceeded by {exceededBy} kg — dispatch blocked.</p>
                      </div>
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4 shrink-0 text-emerald-500" />
                      <div>
                        <p className="font-semibold">Capacity Safe</p>
                        <p>Vehicle Capacity: {maxCap} kg</p>
                        <p>Cargo weight: {cargoNum} kg ({((cargoNum / maxCap) * 100).toFixed(0)}% utilized)</p>
                      </div>
                    </>
                  )}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <Button
                  type="submit"
                  disabled={isBlocked || !source || !destination || !selectedVehicleId || !selectedDriver || !cargoWeight || !distance}
                  className="flex-1 h-9 text-xs"
                >
                  Dispatch
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 text-xs"
                  onClick={() => {
                    setSource(''); setDestination(''); setSelectedVehicleId(''); setSelectedDriver(''); setCargoWeight(''); setDistance('');
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </div>
        </div>

        {/* RIGHT COLUMN: Live Board */}
        <div className="flex-1 p-6 overflow-y-auto">
          <div className="bg-card border border-border rounded-xl overflow-hidden flex flex-col h-full min-h-[400px]">
            <div className="px-5 py-4 border-b border-border shrink-0">
              <h3 className="text-sm font-semibold text-foreground">Live Board</h3>
              <p className="text-[11px] text-muted-foreground mt-0.5">Real-time status updates of active dispatches.</p>
            </div>

            <div className="flex-1 p-5 space-y-3.5 overflow-y-auto">
              {trips.length === 0 ? (
                <div className="py-16 text-center text-sm text-muted-foreground">
                  No data available
                </div>
              ) : (
                trips.map(trip => (
                  <div
                    key={trip.id}
                    className="border border-border/80 rounded-xl bg-muted/15 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-primary/20 transition-all group"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-foreground text-sm">{trip.id}</span>
                        <span className="text-[10px] text-muted-foreground">·</span>
                        <span className="text-xs font-semibold text-primary/95 flex items-center gap-1">
                          <Truck className="h-3.5 w-3.5" />
                          {trip.vehicle}
                        </span>
                        <span className="text-[10px] text-muted-foreground">·</span>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {trip.driver}
                        </span>
                      </div>
                      
                      <p className="text-xs font-semibold text-foreground flex items-center gap-2">
                        <span>{trip.source}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span>{trip.destination}</span>
                      </p>

                      <div className="flex items-center gap-3.5 text-[11px] text-muted-foreground">
                        <span className="font-mono">Cargo: {trip.cargoWeight} kg</span>
                        <span>·</span>
                        <span className="font-mono">Distance: {trip.distance} km</span>
                        <span>·</span>
                        <span className="font-mono">ETA: {trip.eta}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 self-end md:self-center">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold ${
                        trip.status === 'Dispatched' ? 'bg-sky-500/10 text-sky-600 dark:text-sky-400' :
                        trip.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' :
                        trip.status === 'Cancelled' ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400' :
                        'bg-muted text-muted-foreground'
                      }`}>
                        <CircleDot className="h-2.5 w-2.5" />
                        {trip.status}
                      </span>

                      <div className="flex gap-1.5">
                        {trip.status === 'Draft' && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-sky-500 hover:bg-sky-500/10"
                            onClick={() => handleStatusChange(trip.id, 'Dispatched')}
                          >
                            <Play className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {trip.status === 'Dispatched' && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-emerald-500 hover:bg-emerald-500/10"
                            onClick={() => handleStatusChange(trip.id, 'Completed')}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {(trip.status === 'Draft' || trip.status === 'Dispatched') && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-destructive hover:bg-destructive/10"
                            onClick={() => handleStatusChange(trip.id, 'Cancelled')}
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
          </div>
        </div>

      </div>
    </div>
  );
}

function CircleDot({ className }) {
  return (
    <span className={`inline-block h-2 w-2 rounded-full shrink-0 ${className}`} />
  );
}
