import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("pms_user") || "null"));
  useEffect(() => {
    if (localStorage.getItem("pms_token")) api.get("/api/auth/me").then(r => { setUser(r.data.data); localStorage.setItem("pms_user", JSON.stringify(r.data.data)); }).catch(() => {});
  }, []);
  const login = async (username, password) => {
    const r = await api.post("/api/auth/login", { username, password });
    localStorage.setItem("pms_token", r.data.data.token);
    localStorage.setItem("pms_user", JSON.stringify(r.data.data.user));
    setUser(r.data.data.user);
    return r.data.data;
  };
  const logout = () => { api.post("/api/auth/logout").catch(() => {}); localStorage.clear(); setUser(null); };
  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
