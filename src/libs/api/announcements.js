import { api } from "../axios.js";

const A = (pid) => `/projects/${pid}/announcements`;

export const listAnnouncements = (pid, params) => api.get(A(pid), { params });
export const createAnnouncement = (pid, body) => api.post(A(pid), body);
export const deleteAnnouncement = (pid, id) => api.delete(`${A(pid)}/${id}`);
