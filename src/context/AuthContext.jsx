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
import {
  clearAuthSession,
  getAuthToken,
  getAuthUser,
  setAuthSession,
  setAuthUser,
} from "../shared/utils/authStorage";

const AuthContext = createContext(undefined);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getAuthUser());
  const [token, setToken] = useState(() => getAuthToken());
  const [isLoading, setIsLoading] = useState(!!getAuthToken());

  const persist = useCallback((nextToken, nextUser) => {
    setAuthSession(nextToken, nextUser);
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const logout = useCallback(() => {
    clearAuthSession();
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
        setAuthUser(data.user);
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
    setAuthUser(nextUser);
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
