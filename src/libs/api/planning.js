import { api } from "../axios.js";

const P = (pid) => `/projects/${pid}`;

export const listRisks = (pid, params) => api.get(`${P(pid)}/risks`, { params });
export const createRisk = (pid, body) => api.post(`${P(pid)}/risks`, body);
export const updateRisk = (pid, riskId, body) => api.patch(`${P(pid)}/risks/${riskId}`, body);
export const deleteRisk = (pid, riskId) => api.delete(`${P(pid)}/risks/${riskId}`);

export const budgetSummary = (pid) => api.get(`${P(pid)}/budget-lines/summary`);
export const createBudgetLine = (pid, body) => api.post(`${P(pid)}/budget-lines`, body);
export const updateBudgetLine = (pid, lineId, body) =>
  api.patch(`${P(pid)}/budget-lines/${lineId}`, body);
export const deleteBudgetLine = (pid, lineId) => api.delete(`${P(pid)}/budget-lines/${lineId}`);

export const listActuals = (pid, params) => api.get(`${P(pid)}/budget-actuals`, { params });
export const createActual = (pid, body) => api.post(`${P(pid)}/budget-actuals`, body);

export const listCatEntries = (pid, params) => api.get(`${P(pid)}/cat-entries`, { params });
export const createCatEntry = (pid, body) => api.post(`${P(pid)}/cat-entries`, body);
export const updateCatEntry = (pid, entryId, body) =>
  api.patch(`${P(pid)}/cat-entries/${entryId}`, body);
export const deleteCatEntry = (pid, entryId) => api.delete(`${P(pid)}/cat-entries/${entryId}`);

export const listGlossary = (pid, params) => api.get(`${P(pid)}/cat-glossary`, { params });
export const createTerm = (pid, body) => api.post(`${P(pid)}/cat-glossary`, body);
export const updateTerm = (pid, termId, body) => api.patch(`${P(pid)}/cat-glossary/${termId}`, body);
export const deleteTerm = (pid, termId) => api.delete(`${P(pid)}/cat-glossary/${termId}`);
