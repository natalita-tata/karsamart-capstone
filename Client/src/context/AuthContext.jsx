import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, TOKEN_KEY, USER_KEY } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const updateUser = useCallback((nextUser) => {
    setUser(nextUser);
    if (nextUser) {
      localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    } else {
      localStorage.removeItem(USER_KEY);
    }
  }, []);

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const refreshMe = useCallback(async () => {
    const savedToken = localStorage.getItem(TOKEN_KEY);
    if (!savedToken) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      if (data?.user) {
        setUser(data.user);
        localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      }
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshMe();
    const handleExpired = () => clearSession();
    window.addEventListener('karsamart:auth-expired', handleExpired);
    return () => window.removeEventListener('karsamart:auth-expired', handleExpired);
  }, [refreshMe, clearSession]);

  const loginCustomer = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    persistSession(data.token, data.user);
    return data;
  };

  const registerCustomer = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    persistSession(data.token, data.user);
    return data;
  };

  const loginAdmin = async (credentials) => {
    const { data } = await api.post('/auth/admin/login', credentials);
    persistSession(data.token, data.user);
    return data;
  };

  const registerAdmin = async (payload) => {
    const { data } = await api.post('/auth/admin/register', payload);
    persistSession(data.token, data.user);
    return data;
  };

  const logout = async () => {
    try {
      if (localStorage.getItem(TOKEN_KEY)) {
        await api.post('/auth/logout');
      }
    } catch {
      // Tetap bersihkan sesi lokal walau jaringan terganggu
    } finally {
      clearSession();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        isAdmin: user?.usertype === 'admin',
        isCustomer: user?.usertype === 'customer',
        loginCustomer,
        registerCustomer,
        loginAdmin,
        registerAdmin,
        logout,
        refreshMe,
        setUser: updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider');
  return ctx;
}
