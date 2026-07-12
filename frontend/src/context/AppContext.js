import React, { createContext, useState, useEffect, useContext, useMemo } from 'react';
import { organizationService } from '../services/organizationService';
import { normalizeRole } from '../lib/rbac';

const TOKEN_KEY = 'transitops_token';
const USER_KEY = 'transitops_user';
const ORG_KEY = 'transitops_org_id';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [organizations, setOrganizations] = useState([]);
  const [currentOrg, setCurrentOrg] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadConfig = async () => {
    try {
      setLoading(true);
      setError(null);

      const savedUser = localStorage.getItem(USER_KEY);
      if (savedUser) {
        try {
          setCurrentUser(JSON.parse(savedUser));
        } catch (e) {
          localStorage.removeItem(USER_KEY);
        }
      }

      const res = await organizationService.list({ size: 100 });
      let orgs = res.data || [];

      // Only show orgs the signed-in user belongs to (backend also enforces this)
      let user = null;
      try {
        user = savedUser ? JSON.parse(savedUser) : null;
      } catch (_) {
        user = null;
      }
      const membershipOrgIds = (user?.memberships || [])
        .filter((m) => m.enabled !== false)
        .map((m) => m.organizationId)
        .filter(Boolean);
      if (membershipOrgIds.length > 0) {
        orgs = orgs.filter((o) => membershipOrgIds.includes(o.id));
      } else if (user) {
        orgs = [];
      }

      setOrganizations(orgs);

      const savedOrgId = localStorage.getItem(ORG_KEY);
      const found = orgs.find((o) => o.id === savedOrgId);
      if (found) {
        setCurrentOrg(found);
      } else if (orgs.length > 0) {
        const preferred =
          orgs.find((o) => membershipOrgIds.includes(o.id)) || orgs[0];
        setCurrentOrg(preferred);
        localStorage.setItem(ORG_KEY, preferred.id);
      } else {
        setCurrentOrg(null);
        localStorage.removeItem(ORG_KEY);
      }
    } catch (err) {
      console.error('Failed to load initial config', err);
      setError(err.message || 'Server connection failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const selectOrg = (org) => {
    setCurrentOrg(org);
    if (org) {
      localStorage.setItem(ORG_KEY, org.id);
    } else {
      localStorage.removeItem(ORG_KEY);
    }
  };

  const updateOrg = (org) => {
    if (!org?.id) return;
    setOrganizations((prev) => prev.map((o) => (o.id === org.id ? { ...o, ...org } : o)));
    setCurrentOrg((prev) => (prev?.id === org.id ? { ...prev, ...org } : prev));
  };

  const handleCreateOrg = async (name, country = 'IN', timezone = 'Asia/Kolkata') => {
    const res = await organizationService.create({ name, enabled: true, timezone, country });
    const newOrg = res.data;
    setOrganizations((prev) => [...prev, newOrg]);
    selectOrg(newOrg);
    return newOrg;
  };

  const handleLogin = (user, authToken) => {
    setCurrentUser(user);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    if (authToken) {
      setToken(authToken);
      localStorage.setItem(TOKEN_KEY, authToken);
    }

    const memberships = user?.memberships || [];
    if (memberships.length > 0) {
      const preferredId = memberships[0].organizationId;
      const matched = organizations.find((o) => o.id === preferredId);
      if (matched) {
        selectOrg(matched);
      } else {
        localStorage.setItem(ORG_KEY, preferredId);
      }
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setToken(null);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
  };

  const currentRole = useMemo(() => {
    if (!currentUser || !currentOrg) return 'dispatcher';
    const membership = (currentUser.memberships || []).find(
      (m) => m.organizationId === currentOrg.id
    );
    // Org creators are stored as admin; unknown membership stays least-privileged
    return normalizeRole(membership?.role || 'dispatcher');
  }, [currentUser, currentOrg]);

  return (
    <AppContext.Provider
      value={{
        organizations,
        currentOrg,
        currentUser,
        currentRole,
        token,
        loading,
        error,
        selectOrg,
        updateOrg,
        createOrg: handleCreateOrg,
        login: handleLogin,
        logout: handleLogout,
        reload: loadConfig,
        setCurrentUser,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}
