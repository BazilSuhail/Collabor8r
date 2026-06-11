import { api } from "../axios.js";

export const health = () => api.get("/health");

// body: { email, password, displayName? }
export const register = (body) => api.post("/auth/register", body);
// body: { email, password }
export const login = (body) => api.post("/auth/login", body);

// No body: the server reads and clears the refresh cookie.
export const logout = () => api.post("/auth/logout");
export const logoutAll = () => api.post("/auth/logout-all");
export const me = () => api.get("/auth/me");
// body: { currentPassword, newPassword }
export const changePassword = (body) => api.post("/auth/change-password", body);
