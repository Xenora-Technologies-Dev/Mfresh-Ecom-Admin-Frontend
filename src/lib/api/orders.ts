import { api, qs, type ListParams, type PaginatedResponse } from "./client";

export type OrderKind = "BUYER_ORDER" | "SELLER_LISTING";
export type OrderStatus =
  | "PLACED"
  | "OPENED"
  | "RECEIVED"
  | "NEW"
  | "CONTACTED"
  | "QUOTED"
  | "CLOSED"
  | "UNDER_VERIFICATION"
  | "VERIFIED"
  | "REJECTED"
  | "CANCELLED";

/** Buyer enquiries nobody has answered yet (same list as the server) */
export const WAITING = "OPENED,RECEIVED,NEW,PLACED";

export type EnquiryChannel = "WEB" | "WHATSAPP";

/** Statuses staff can set on a buyer enquiry */
export type EnquiryStatus =
  | "OPENED"
  | "RECEIVED"
  | "NEW"
  | "CONTACTED"
  | "QUOTED"
  | "CLOSED"
  | "CANCELLED";

export interface OrderItem {
  id: string;
  productId?: string | null;
  productSlug?: string | null;
  productName: string;
  productImage?: string | null;
  quantity: number;
  moqUnit: string;
  price: number;
  currency: string;
  priceUnit?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  kind: OrderKind;
  status: OrderStatus;
  channel: EnquiryChannel;
  clerkUserId: string | null;
  userName: string;
  userEmail: string | null;
  userPhone?: string | null;
  userCompany?: string | null;
  userCountry?: string | null;
  deliverTo?: string | null;
  buyerNote?: string | null;
  productName?: string | null;
  productDescription?: string | null;
  productOrigin?: string | null;
  productImage?: string | null;
  productMoq?: number | null;
  productMoqUnit?: string | null;
  productPrice?: number | null;
  productCurrency?: string | null;
  remarks?: string | null;
  adminNotes?: string | null;
  publishedProductId?: string | null;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface OrderListParams extends ListParams {
  kind?: OrderKind;
  channel?: EnquiryChannel;
  /** One status, or several with commas */
  status?: string;
  clerkUserId?: string;
}

export const ordersApi = {
  list: (p: OrderListParams = {}) =>
    api<PaginatedResponse<Order>>(`/orders${qs(p)}`),
  get: (id: string) => api<Order>(`/orders/${id}`),
  review: (id: string, data: { status: "VERIFIED" | "REJECTED"; remarks?: string }) =>
    api<Order>(`/orders/${id}/review`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  updateStatus: (
    id: string,
    data: {
      status: EnquiryStatus;
      adminNotes?: string;
    },
  ) =>
    api<Order>(`/orders/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
};
