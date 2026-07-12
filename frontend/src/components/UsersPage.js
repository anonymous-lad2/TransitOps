import React, { useEffect, useState } from 'react';
import { Plus, RefreshCw, AlertTriangle, Shield } from 'lucide-react';
import { Button } from './ui/button';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from './ui/select';
import {
  Table, TableHeader, TableBody, TableHead, TableRow, TableCell
} from './ui/table';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from './ui/dialog';
import { useAppContext } from '../context/AppContext';
import { userService } from '../services/userService';
import { ROLES, roleLabel, normalizeRole } from '../lib/rbac';
import { Pagination, DEFAULT_PAGE_SIZE } from './ui/pagination';

const inputCls = 'w-full rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring';

export default function UsersPage() {
  const { currentOrg, currentUser, currentRole } = useAppContext();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    role: 'dispatcher',
  });

  const isAdmin = currentRole === 'admin';

  const loadUsers = async () => {
    if (!currentOrg) return;
    try {
      setLoading(true);
      setApiError(null);
      const res = await userService.list({
        organizationId: currentOrg.id,
        page,
        size: DEFAULT_PAGE_SIZE,
      });
      setUsers(res.data || []);
      setTotal(res.paging?.totalElements ?? (res.data || []).length);
    } catch (err) {
      setApiError(err.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(0);
  }, [currentOrg]);

  useEffect(() => {
    loadUsers();
  }, [currentOrg, page]);

  const membershipRole = (user) => {
    const m = (user.memberships || []).find((x) => x.organizationId === currentOrg?.id);
    return normalizeRole(m?.role || 'dispatcher');
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!currentOrg || !isAdmin) return;
    try {
      setApiError(null);
      const createRes = await userService.create({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim() || '-',
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      const newUser = createRes.data;
      await userService.addToOrganization(newUser.id, currentOrg.id, form.role);
      setModalOpen(false);
      setForm({ firstName: '', lastName: '', email: '', password: '', role: 'dispatcher' });
      await loadUsers();
    } catch (err) {
      setApiError(err.message || 'Failed to add user.');
    }
  };

  const handleRoleChange = async (user, role) => {
    if (!currentOrg || !isAdmin) return;
    if (user.id === currentUser?.id && role !== 'admin') {
      if (!window.confirm('Changing your own role may lock you out of Users/Settings. Continue?')) return;
    }
    try {
      await userService.updateOrganizationRole(user.id, currentOrg.id, role);
      await loadUsers();
    } catch (err) {
      setApiError(err.message || 'Failed to update role.');
    }
  };

  if (!isAdmin) {
    return (
      <div className="flex-1 flex items-center justify-center p-12">
        <div className="text-center space-y-2">
          <Shield className="h-8 w-8 text-muted-foreground mx-auto" />
          <p className="text-sm font-semibold">Admin access required</p>
          <p className="text-xs text-muted-foreground">Only organization admins can manage users and roles.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
      <div className="px-6 py-5 border-b border-border flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-foreground">Users & Roles</h2>
          <p className="text-[11px] text-muted-foreground mt-1">
            Invite users and assign RBAC roles for {currentOrg?.name || 'this organization'}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={loadUsers} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button size="sm" className="h-8 text-xs gap-1.5" onClick={() => setModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Add User
          </Button>
        </div>
      </div>

      {apiError && (
        <div className="mx-6 mt-3 flex items-center gap-2 text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          {apiError}
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add User</DialogTitle>
            <DialogDescription>Create a user and assign an organization role.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleInvite} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-muted-foreground">First name</label>
                <input className={inputCls} value={form.firstName} onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))} required />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-muted-foreground">Last name</label>
                <input className={inputCls} value={form.lastName} onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground">Email</label>
              <input type="email" className={inputCls} value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} required />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground">Temp password</label>
              <input type="password" minLength={6} className={inputCls} value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} required />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground">Role</label>
              <Select value={form.role} onValueChange={(role) => setForm((f) => ({ ...f, role }))} className="w-full">
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.values(ROLES).map((r) => (
                    <SelectItem key={r.id} value={r.id}>{r.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" className="h-8 text-xs" onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm" className="h-8 text-xs">Create & Assign</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <div className="p-6 flex-1 overflow-auto">
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30 hover:bg-muted/30">
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={4} className="py-12 text-center text-sm text-muted-foreground">Loading...</TableCell>
                </TableRow>
              ) : users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="py-12 text-center text-sm text-muted-foreground">No users in this organization.</TableCell>
                </TableRow>
              ) : (
                users.map((u) => {
                  const role = membershipRole(u);
                  const name = [u.firstName, u.lastName].filter((p) => p && p !== '-').join(' ') || '—';
                  return (
                    <TableRow key={u.id}>
                      <TableCell className="font-medium">{name}</TableCell>
                      <TableCell className="text-muted-foreground text-xs">{u.email}</TableCell>
                      <TableCell className="w-56">
                        <Select value={role} onValueChange={(r) => handleRoleChange(u, r)} className="w-full">
                          <SelectTrigger className="w-full h-8"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {Object.values(ROLES).map((r) => (
                              <SelectItem key={r.id} value={r.id}>{r.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${u.enabled ? 'bg-emerald-500/10 text-emerald-600' : 'bg-muted text-muted-foreground'}`}>
                          {u.enabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
          <div className="px-4 border-t border-border">
            <Pagination
              page={page}
              pageSize={DEFAULT_PAGE_SIZE}
              totalElements={total}
              onPageChange={setPage}
            />
          </div>
        </div>
        <p className="text-[11px] text-muted-foreground mt-3">
          Role limits which pages appear in the sidebar. Admins see all pages including Users & Settings.
        </p>
      </div>
    </div>
  );
}
