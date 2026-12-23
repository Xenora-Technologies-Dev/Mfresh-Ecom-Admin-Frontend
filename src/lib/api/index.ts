import { api, type ListParams, type PaginatedResponse, qs } from "./client";
import type { EnquiryChannel, OrderStatus } from "./orders";

export interface DashboardStats {
  counts: Record<string, number>;
  enquiries: { new: number; waiting: number; listingsToReview: number };
  unreadMessages: number;
  catalogue: { hidden: number; withoutPhoto: number };
  /** Longest wait first */
  waitingEnquiries: {
    id: string;
    orderNumber: string;
    channel: EnquiryChannel;
    status: OrderStatus;
    userName: string;
    createdAt: string;
    _count: { items: number };
  }[];
  mostEnquired: {
    id: string;
    name: string;
    isActive: boolean;
    soldOut: boolean;
    enquiries: number;
  }[];
}

/** One change for several products; only the fields given are changed. */
export interface ProductChange {
  isActive?: boolean;
  soldOut?: boolean;
  featured?: boolean;
  isNew?: boolean;
  categoryId?: string;
}

export const dashboardApi = {
  stats: () => api<DashboardStats>("/dashboard/stats"),
};

export const categoriesApi = {
  list: (p: ListParams) =>
    api<PaginatedResponse<Record<string, unknown>>>(`/categories${qs(p)}`),
  get: (id: string) => api<Record<string, unknown>>(`/categories/${id}`),
  create: (data: Record<string, unknown>) =>
    api("/categories", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Record<string, unknown>) =>
    api(`/categories/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  remove: (id: string) => api(`/categories/${id}`, { method: "DELETE" }),
  export: (p: ListParams) =>
    api<string>(`/categories/export${qs(p)}`),
};

export const productsApi = {
  list: (p: ListParams) =>
    api<PaginatedResponse<Record<string, unknown>>>(`/products${qs(p)}`),
  get: (id: string) => api<Record<string, unknown>>(`/products/${id}`),
  create: (data: Record<string, unknown>) =>
    api("/products", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Record<string, unknown>) =>
    api(`/products/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  bulkUpdate: (ids: string[], change: ProductChange) =>
    api<{ updated: number }>("/products/bulk", {
      method: "PATCH",
      body: JSON.stringify({ ids, ...change }),
    }),
  remove: (id: string) => api(`/products/${id}`, { method: "DELETE" }),
  export: (p: ListParams) => api<string>(`/products/export${qs(p)}`),
  checkName: (name: string, excludeId?: string) =>
    api<{ exists: boolean; productId?: string }>(
      `/products/check-name?name=${encodeURIComponent(name)}${excludeId ? `&excludeId=${excludeId}` : ""}`,
    ),
};

export const suppliersApi = {
  list: (p: ListParams) =>
    api<PaginatedResponse<Record<string, unknown>>>(`/suppliers${qs(p)}`),
  create: (data: Record<string, unknown>) =>
    api("/suppliers", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Record<string, unknown>) =>
    api(`/suppliers/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  remove: (id: string) => api(`/suppliers/${id}`, { method: "DELETE" }),
  export: (p: ListParams) => api<string>(`/suppliers/export${qs(p)}`),
};

export const customersApi = {
  list: (p: ListParams) =>
    api<PaginatedResponse<Record<string, unknown>>>(`/customers${qs(p)}`),
  create: (data: Record<string, unknown>) =>
    api("/customers", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Record<string, unknown>) =>
    api(`/customers/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  remove: (id: string) => api(`/customers/${id}`, { method: "DELETE" }),
  export: (p: ListParams) => api<string>(`/customers/export${qs(p)}`),
};

export const bannersApi = {
  list: (p: ListParams) =>
    api<PaginatedResponse<Record<string, unknown>>>(`/banners${qs(p)}`),
  create: (data: Record<string, unknown>) =>
    api("/banners", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Record<string, unknown>) =>
    api(`/banners/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  toggle: (id: string, isEnabled: boolean) =>
    api(`/banners/${id}/toggle`, {
      method: "PATCH",
      body: JSON.stringify({ isEnabled }),
    }),
  remove: (id: string) => api(`/banners/${id}`, { method: "DELETE" }),
  export: (p: ListParams) => api<string>(`/banners/export${qs(p)}`),
};

export const homepageSectionsApi = {
  list: (p: ListParams) =>
    api<PaginatedResponse<Record<string, unknown>>>(`/homepage-sections${qs(p)}`),
  create: (data: Record<string, unknown>) =>
    api("/homepage-sections", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Record<string, unknown>) =>
    api(`/homepage-sections/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  toggle: (id: string, isEnabled: boolean) =>
    api(`/homepage-sections/${id}/toggle`, {
      method: "PATCH",
      body: JSON.stringify({ isEnabled }),
    }),
  remove: (id: string) => api(`/homepage-sections/${id}`, { method: "DELETE" }),
  export: (p: ListParams) => api<string>(`/homepage-sections/export${qs(p)}`),
};

export const countriesApi = {
  list: (p: ListParams) =>
    api<PaginatedResponse<Record<string, unknown>>>(`/countries${qs(p)}`),
  create: (data: Record<string, unknown>) =>
    api("/countries", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Record<string, unknown>) =>
    api(`/countries/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  remove: (id: string) => api(`/countries/${id}`, { method: "DELETE" }),
  export: (p: ListParams) => api<string>(`/countries/export${qs(p)}`),
};

export const productImagesApi = {
  list: (p: ListParams) =>
    api<PaginatedResponse<Record<string, unknown>>>(`/product-images${qs(p)}`),
  export: (p: ListParams) => api<string>(`/product-images/export${qs(p)}`),
};

export const settingsApi = {
  list: () => api<Record<string, unknown>[]>("/settings"),
  upsert: (key: string, value: unknown) =>
    api(`/settings/${key}`, {
      method: "PUT",
      body: JSON.stringify({ value }),
    }),
  bulk: (settings: { key: string; value: unknown }[]) =>
    api("/settings/bulk", {
      method: "PUT",
      body: JSON.stringify({ settings }),
    }),
};

export const leadsApi = {
  list: (p: ListParams) =>
    api<PaginatedResponse<Record<string, unknown>>>(`/leads${qs(p)}`),
  get: (id: string) => api<Record<string, unknown>>(`/leads/${id}`),
  unreadCount: (since?: string) =>
    api<{ count: number }>(
      `/leads/unread-count${since ? qs({ since }) : ""}`,
    ),
  markRead: (id: string, isRead = true) =>
    api<Record<string, unknown>>(`/leads/${id}/read`, {
      method: "PATCH",
      body: JSON.stringify({ isRead }),
    }),
  markAllRead: () =>
    api<{ updated: number }>("/leads/read-all", { method: "PATCH" }),
  remove: (id: string) => api(`/leads/${id}`, { method: "DELETE" }),
  updateStatus: (
    id: string,
    data: { status: string; adminNotes?: string },
  ) =>
    api(`/leads/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
};

export { ordersApi, WAITING } from "./orders";
export type { EnquiryStatus, Order, OrderKind, OrderStatus, OrderItem, OrderListParams } from "./orders";

export const backupApi = {
  list: () => api<{ filename: string; createdAt: string }[]>("/backup"),
  create: () => api("/backup/create", { method: "POST" }),
  restore: (filename: string) =>
    api("/backup/restore", {
      method: "POST",
      body: JSON.stringify({ filename }),
    }),
};
