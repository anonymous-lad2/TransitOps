import React, { useEffect, useState } from 'react';
import { Check, Minus, Eye, AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from './ui/button';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select';
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell
} from './ui/table';
import { useAppContext } from '../context/AppContext';
import { settingsService } from '../services/settingsService';
import { RBAC_MATRIX, ROLES, roleLabel } from '../lib/rbac';

const inputCls = 'w-full rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring';

function AccessCell({ value }) {
  if (value === 'full') {
    return <Check className="h-4 w-4 text-emerald-500 mx-auto" />;
  }
  if (value === 'view') {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-500 justify-center w-full">
        <Eye className="h-3 w-3" /> View
      </span>
    );
  }
  return <Minus className="h-4 w-4 text-muted-foreground/50 mx-auto" />;
}

export default function SettingsPage() {
  const { currentOrg, currentRole, updateOrg } = useAppContext();
  const [depotName, setDepotName] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [distanceUnit, setDistanceUnit] = useState('km');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);

  const loadSettings = async () => {
    if (!currentOrg?.id) return;
    try {
      setLoading(true);
      setError(null);
      const res = await settingsService.get(currentOrg.id);
      const data = res.data || {};
      setDepotName(data.name || currentOrg.name || '');
      setCurrency(data.currency || 'INR');
      setDistanceUnit(data.distanceUnit || 'km');
    } catch (err) {
      setError(err.message || 'Failed to load settings.');
      setDepotName(currentOrg.name || '');
      setCurrency(currentOrg.currency || 'INR');
      setDistanceUnit(currentOrg.distanceUnit || 'km');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, [currentOrg?.id]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!currentOrg?.id || !depotName.trim()) return;
    try {
      setSaving(true);
      setError(null);
      const res = await settingsService.update(currentOrg.id, {
        name: depotName.trim(),
        currency,
        distanceUnit,
      });
      const data = res.data;
      if (data && updateOrg) {
        updateOrg({
          ...currentOrg,
          name: data.name,
          currency: data.currency,
          distanceUnit: data.distanceUnit,
        });
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-foreground">Settings & RBAC</h2>
          <p className="text-[11px] text-muted-foreground mt-1">
            Organization preferences and role-based access overview · your role: {roleLabel(currentRole)}
          </p>
        </div>
        <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={loadSettings} disabled={loading || !currentOrg}>
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-semibold">General</h3>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground">Depot / Org name</label>
              <input
                className={inputCls}
                value={depotName}
                onChange={(e) => setDepotName(e.target.value)}
                required
                disabled={loading || saving}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground">Currency</label>
              <Select value={currency} onValueChange={setCurrency} className="w-full" disabled={loading || saving}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="INR">INR (₹)</SelectItem>
                  <SelectItem value="USD">USD ($)</SelectItem>
                  <SelectItem value="EUR">EUR (€)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground">Distance unit</label>
              <Select value={distanceUnit} onValueChange={setDistanceUnit} className="w-full" disabled={loading || saving}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="km">Kilometers</SelectItem>
                  <SelectItem value="mi">Miles</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" size="sm" className="h-8 text-xs" disabled={!currentOrg || loading || saving || !depotName.trim()}>
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
            {saved && <p className="text-[11px] text-emerald-500">✓ Settings saved</p>}
          </form>
        </div>

        <div className="bg-card border border-border rounded-xl p-5 space-y-4 overflow-auto">
          <h3 className="text-sm font-semibold">Role-based access (RBAC)</h3>
          <p className="text-[11px] text-muted-foreground">
            Assign roles from the Users page. Admins manage membership; other roles see limited pages.
          </p>
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/20 hover:bg-muted/20">
                <TableHead>Role</TableHead>
                <TableHead className="text-center">Fleet</TableHead>
                <TableHead className="text-center">Drivers</TableHead>
                <TableHead className="text-center">Trips</TableHead>
                <TableHead className="text-center">Fuel</TableHead>
                <TableHead className="text-center">Analytics</TableHead>
                <TableHead className="text-center">Users</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {RBAC_MATRIX.map((row) => (
                <TableRow key={row.role}>
                  <TableCell className="font-medium text-xs whitespace-nowrap">{ROLES[row.role]?.label || row.role}</TableCell>
                  <TableCell><AccessCell value={row.fleet} /></TableCell>
                  <TableCell><AccessCell value={row.drivers} /></TableCell>
                  <TableCell><AccessCell value={row.trips} /></TableCell>
                  <TableCell><AccessCell value={row.fuel} /></TableCell>
                  <TableCell><AccessCell value={row.analytics} /></TableCell>
                  <TableCell><AccessCell value={row.users} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
