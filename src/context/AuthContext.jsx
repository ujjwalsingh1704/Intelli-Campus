import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { authService } from "../shared/services/authService";
import { ROLE_DASHBOARD } from "../types";

const AuthContext = createContext(undefined);

const TOKEN_KEY = "ic_token";
const USER_KEY = "ic_user";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem(USER_KEY);
    return stored ? JSON.parse(stored) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [isLoading, setIsLoading] = useState(!!localStorage.getItem(TOKEN_KEY));

  const persist = useCallback((nextToken, nextUser) => {
    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return;
    }
    authService
      .me()
      .then(({ data }) => {
        setUser(data.user);
        localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      })
      .catch((err) => {
        if (err?.response?.status === 401) logout();
      })
      .finally(() => setIsLoading(false));
  }, [token, logout]);

  const login = useCallback(
    async (payload) => {
      const { data } = await authService.login(payload);
      persist(data.token, data.user);
      return ROLE_DASHBOARD[data.user.role];
    },
    [persist],
  );

  const register = useCallback(
    async (payload) => {
      const { data } = await authService.register(payload);
      persist(data.token, data.user);
      return ROLE_DASHBOARD[data.user.role];
    },
    [persist],
  );

  const hasRole = useCallback(
    (...roles) => (user ? roles.includes(user.role) : false),
    [user],
  );

  const refreshUser = useCallback((nextUser) => {
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
  }, []);

  const value = useMemo(
    () => ({ user, token, isLoading, login, register, logout, hasRole, refreshUser }),
    [user, token, isLoading, login, register, logout, hasRole, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
