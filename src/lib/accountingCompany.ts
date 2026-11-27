import { api } from './api';
let selectedCompany = 1;
export const accountingCompany = () => selectedCompany;
export function selectAccountingCompany(id: number) { selectedCompany = id; }
api.interceptors.request.use(config => {
  if (config.url?.startsWith('/accounting/')) config.headers.set('X-Accounting-Company', String(selectedCompany));
  return config;
});
