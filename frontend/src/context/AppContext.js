import React, { createContext, useState, useEffect, useContext } from 'react';
import { organizationService } from '../services/organizationService';
import { userService } from '../services/userService';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [organizations, setOrganizations] = useState([]);
  const [currentOrg, setCurrentOrg] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Initial load: Fetch organizations
  const loadConfig = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await organizationService.list({ size: 100 });
      const orgs = res.data || [];
      setOrganizations(orgs);
      
      // Load saved org from localstorage or default to first
      const savedOrgId = localStorage.getItem('transitops_org_id');
      const found = orgs.find(o => o.id === savedOrgId);
      if (found) {
        setCurrentOrg(found);
      } else if (orgs.length > 0) {
        setCurrentOrg(orgs[0]);
        localStorage.setItem('transitops_org_id', orgs[0].id);
      }

      // Check for saved user session
      const savedUser = localStorage.getItem('transitops_user');
      if (savedUser) {
        try {
          setCurrentUser(JSON.parse(savedUser));
        } catch (e) {
          localStorage.removeItem('transitops_user');
        }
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
      localStorage.setItem('transitops_org_id', org.id);
    } else {
      localStorage.removeItem('transitops_org_id');
    }
  };

  const handleCreateOrg = async (name, country = 'IN', timezone = 'Asia/Kolkata') => {
    const res = await organizationService.create({ name, enabled: true, timezone, country });
    const newOrg = res.data;
    setOrganizations(prev => [...prev, newOrg]);
    selectOrg(newOrg);
    return newOrg;
  };

  const handleLogin = (user) => {
    setCurrentUser(user);
    localStorage.setItem('transitops_user', JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('transitops_user');
  };

  return (
    <AppContext.Provider
      value={{
        organizations,
        currentOrg,
        currentUser,
        loading,
        error,
        selectOrg,
        createOrg: handleCreateOrg,
        login: handleLogin,
        logout: handleLogout,
        reload: loadConfig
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
