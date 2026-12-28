import { apiRequest } from "../../services/api.js";
export const authService = {
  login: (payload) =>
    apiRequest("/auth/login", { method: "POST", body: payload }),
  register: (payload) =>
    apiRequest("/auth/register", { method: "POST", body: payload }),
  forgotPassword: (email) =>
    apiRequest("/auth/forgot-password", { method: "POST", body: { email } }),
};
