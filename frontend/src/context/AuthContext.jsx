import { createContext, useContext, useEffect, useState } from "react";
import { authApi } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = async () => {
    const token = localStorage.getItem("ecosort_token");
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await authApi.profile();
      setUser(data);
    } catch {
      localStorage.removeItem("ecosort_token");
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshProfile();
  }, []);

  const login = async (credentials) => {
    const { data } = await authApi.login(credentials);
    if (!data?.token || !data?.user) {
      throw new Error("Invalid API response from server. Check VITE_API_BASE_URL / Render API URL.");
    }
    localStorage.setItem("ecosort_token", data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await authApi.register(payload);
    if (!data?.token || !data?.user) {
      throw new Error("Invalid API response from server. Check VITE_API_BASE_URL / Render API URL.");
    }
    localStorage.setItem("ecosort_token", data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // ignore token errors on logout
    }
    localStorage.removeItem("ecosort_token");
    setUser(null);
  };

  const isAdmin = user?.role === "admin" || user?.role === "env_admin";

  return (
    <AuthContext.Provider value={{ user, loading, isAdmin, login, register, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
