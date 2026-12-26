"use client";

import { DEFAULT_PRICE_UNIT, PRICE_TERM } from "@/lib/price-basis";
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Search, X, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { InboxTabs, type InboxView } from "@/components/admin/inbox-tabs";
import {
  ordersApi,
  WAITING,
  type EnquiryStatus,
  type Order,
  type OrderListParams,
} from "@/lib/api";
import { storageUrl } from "@/lib/api/client";
import { cn, formatApiError, formatDate } from "@/lib/utils";
import { toast } from "sonner";

function statusClass(status: string) {
  switch (status) {
    case "OPENED":
    case "PLACED":
    case "NEW":
      return "bg-sky-100 text-sky-800";
    case "CONTACTED":
      return "bg-amber-100 text-amber-800";
    case "QUOTED":
      return "bg-violet-100 text-violet-800";
    case "CLOSED":
      return "bg-gray-100 text-gray-700";
    case "UNDER_VERIFICATION":
      return "bg-amber-100 text-amber-800";
    case "RECEIVED":
    case "VERIFIED":
      return "bg-emerald-100 text-emerald-800";
    case "REJECTED":
      return "bg-red-100 text-red-800";
    case "CANCELLED":
      return "bg-gray-100 text-gray-700";
    default:
      return "bg-gray-100 text-gray-700";
  }
}

function kindLabel(order: Order) {
  if (order.kind === "SELLER_LISTING") return "Seller listing";
  return order.channel === "WHATSAPP" ? "WhatsApp enquiry" : "Website enquiry";
}

function statusLabel(status: string) {
  if (status === "OPENED") return "Opened in WhatsApp";
  if (status === "RECEIVED") return "Received";
  if (status === "PLACED") return "New";
  const words = status.replaceAll("_", " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

type EnquiryView = Exclude<InboxView, "messages">;

const VIEWS: Record<EnquiryView, OrderListParams> = {
  whatsapp: { kind: "BUYER_ORDER", channel: "WHATSAPP" },
  website: { kind: "BUYER_ORDER", channel: "WEB" },
  all: { kind: "BUYER_ORDER" },
  seller: { kind: "SELLER_LISTING" },
};

type StatusFilter = { key: string; label: string; status?: string };

const BUYER_STATUSES: StatusFilter[] = [
  { key: "", label: "Any status" },
  { key: "waiting", label: "Waiting for a reply", status: WAITING },
  { key: "answered", label: "Contacted or quoted", status: "CONTACTED,QUOTED" },
  { key: "closed", label: "Closed", status: "CLOSED,CANCELLED" },
];

const SELLER_STATUSES: StatusFilter[] = [
  { key: "", label: "Any status" },
  { key: "waiting", label: "To review", status: "UNDER_VERIFICATION" },
  { key: "answered", label: "Published", status: "VERIFIED" },
  { key: "closed", label: "Rejected", status: "REJECTED" },
];

function OrderDetailModal({
  order,
  onClose,
}: {
  order: Order;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [remarks, setRemarks] = useState("");
  const [confirmAction, setConfirmAction] = useState<"VERIFIED" | "REJECTED" | null>(
    null,
  );

  const reviewMutation = useMutation({
    mutationFn: (status: "VERIFIED" | "REJECTED") =>
      ordersApi.review(order.id, { status, remarks: remarks.trim() || undefined }),
    onSuccess: (updated) => {
      toast.success(
        updated.status === "VERIFIED"
          ? "Listing verified and product published"
          : "Listing rejected",
      );
      void qc.invalidateQueries({ queryKey: ["orders"] });
      void qc.invalidateQueries({ queryKey: ["order"] });
      void qc.invalidateQueries({ queryKey: ["dashboard"] });
      setConfirmAction(null);
      onClose();
    },
    onError: (err) => toast.error(formatApiError(err)),
  });

  const [enquiryStatus, setEnquiryStatus] = useState(order.status);
  const [adminNotes, setAdminNotes] = useState(order.adminNotes ?? "");

  const statusMutation = useMutation({
    mutationFn: () =>
      ordersApi.updateStatus(order.id, {
        status: enquiryStatus as EnquiryStatus,
        adminNotes: adminNotes.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success("Enquiry updated");
      void qc.invalidateQueries({ queryKey: ["orders"] });
      void qc.invalidateQueries({ queryKey: ["order"] });
      void qc.invalidateQueries({ queryKey: ["dashboard"] });
      onClose();
    },
    onError: (err) => toast.error(formatApiError(err)),
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const isListing = order.kind === "SELLER_LISTING";
  const canReview =
    isListing && order.status === "UNDER_VERIFICATION" && !confirmAction;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/45"
        aria-label="Close"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal
        className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-6 py-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted">
              {kindLabel(order)}
            </p>
            <h2 className="text-xl font-bold text-foreground">{order.orderNumber}</h2>
            <span
              className={cn(
                "mt-2 inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold",
                statusClass(order.status),
              )}
            >
              {statusLabel(order.status)}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-muted hover:bg-light-gray"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <section>
            <h3 className="mb-2 text-sm font-semibold text-foreground">User details</h3>
            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted">Name</dt>
                <dd className="font-medium">{order.userName}</dd>
              </div>
              <div>
                <dt className="text-muted">Email</dt>
                <dd className="font-medium">{order.userEmail || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">Phone / WhatsApp</dt>
                <dd className="font-medium">{order.userPhone || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">Company</dt>
                <dd className="font-medium">{order.userCompany || "—"}</dd>
              </div>
              <div>
                <dt className="text-muted">Country</dt>
                <dd className="font-medium">{order.userCountry || "—"}</dd>
              </div>
              {order.channel === "WHATSAPP" && (
                <div>
                  <dt className="text-muted">Deliver to</dt>
                  <dd className="font-medium">{order.deliverTo || "—"}</dd>
                </div>
              )}
              <div>
                <dt className="text-muted">Placed</dt>
                <dd className="font-medium">{formatDate(order.createdAt)}</dd>
              </div>
            </dl>
          </section>

          {order.buyerNote && (
            <section>
              <h3 className="mb-1 text-sm font-semibold text-foreground">Buyer’s note</h3>
              <p className="whitespace-pre-wrap text-sm">{order.buyerNote}</p>
            </section>
          )}

          {!isListing && order.remarks && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
              <span className="font-medium">Check:</span> {order.remarks}
            </p>
          )}

          {!isListing && (
            <section className="rounded-xl border border-border bg-light-gray/30 p-4">
              <h3 className="mb-3 text-sm font-semibold text-foreground">
                Enquiry status
              </h3>
              {order.status === "OPENED" && (
                <p className="mb-3 text-sm text-muted">
                  The buyer opened WhatsApp with this enquiry. Look for{" "}
                  <span className="font-semibold text-foreground">{order.orderNumber}</span>{" "}
                  in your chats, then mark it as received.
                </p>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="enq-status">Status</Label>
                  <select
                    id="enq-status"
                    className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm"
                    value={enquiryStatus === "PLACED" ? "NEW" : enquiryStatus}
                    onChange={(e) => setEnquiryStatus(e.target.value as Order["status"])}
                  >
                    {order.channel === "WHATSAPP" ? (
                      <>
                        <option value="OPENED">Opened in WhatsApp</option>
                        <option value="RECEIVED">Received</option>
                      </>
                    ) : (
                      <option value="NEW">New</option>
                    )}
                    <option value="CONTACTED">Contacted</option>
                    <option value="QUOTED">Quoted</option>
                    <option value="CLOSED">Closed</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="enq-notes">Admin notes</Label>
                  <textarea
                    id="enq-notes"
                    className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm"
                    rows={3}
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                  />
                </div>
              </div>
              <Button
                className="mt-3"
                size="sm"
                disabled={statusMutation.isPending}
                onClick={() => statusMutation.mutate()}
              >
                {statusMutation.isPending ? "Saving…" : "Save enquiry status"}
              </Button>
            </section>
          )}

          {order.publishedProductId && (
            <p className="text-sm text-emerald-700">
              Published product id: {order.publishedProductId}
            </p>
          )}

          {isListing ? (

            <section>
              <h3 className="mb-3 text-sm font-semibold text-foreground">
                Product submission
              </h3>
              <div className="flex flex-col gap-4 sm:flex-row">
                <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-xl bg-light-gray sm:w-36">
                  {order.productImage ? (
                    <Image
                      src={storageUrl(order.productImage)}
                      alt={order.productName ?? "Product"}
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-muted">
                      No image
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1.5 text-sm">
                  <p className="text-lg font-semibold">{order.productName}</p>
                  {order.productDescription && (
                    <p className="text-muted">{order.productDescription}</p>
                  )}
                  <p>
                    <span className="text-muted">Origin:</span>{" "}
                    {order.productOrigin || "—"}
                  </p>
                  <p>
                    <span className="text-muted">MOQ:</span>{" "}
                    {order.productMoq ?? "—"} {order.productMoqUnit ?? ""}
                  </p>
                  <p>
                    <span className="text-muted">Price:</span>{" "}
                    {order.productPrice != null
                      ? `${PRICE_TERM} ${order.productCurrency ?? "USD"} ${order.productPrice} / ${DEFAULT_PRICE_UNIT}`
                      : "—"}
                  </p>
                </div>
              </div>
              {order.remarks && (
                <p className="mt-3 rounded-lg bg-light-gray px-3 py-2 text-sm">
                  <span className="font-medium">Remarks:</span> {order.remarks}
                </p>
              )}
            </section>
          ) : (
            <section>
              <h3 className="mb-3 text-sm font-semibold text-foreground">
                Products ({order.items.length})
              </h3>
              <ul className="space-y-3">
                {order.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex gap-3 rounded-xl border border-border p-3"
                  >
                    {item.productImage ? (
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-light-gray">
                        <Image
                          src={storageUrl(item.productImage)}
                          alt={item.productName}
                          fill
                          className="object-cover"
                          unoptimized
                        />
                      </div>
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{item.productName}</p>
                      <p className="text-sm text-muted">
                        Qty: {item.quantity} {item.moqUnit}
                      </p>
                      <p className="text-sm font-semibold">
                        {PRICE_TERM} {item.currency} {item.price} / {item.priceUnit ?? DEFAULT_PRICE_UNIT}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {(canReview || confirmAction) && (
            <section className="border-t border-border pt-4">
              <h3 className="mb-2 text-sm font-semibold">Verification</h3>
              {confirmAction ? (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="remarks">
                      Remarks{" "}
                      {confirmAction === "REJECTED" ? "(recommended)" : "(optional)"}
                    </Label>
                    <textarea
                      id="remarks"
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      rows={3}
                      className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/30"
                      placeholder="Add a note for the seller…"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant={confirmAction === "VERIFIED" ? "default" : "destructive"}
                      disabled={reviewMutation.isPending}
                      onClick={() => reviewMutation.mutate(confirmAction)}
                    >
                      {reviewMutation.isPending
                        ? "Saving…"
                        : confirmAction === "VERIFIED"
                          ? "Confirm verify"
                          : "Confirm reject"}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setConfirmAction(null);
                        setRemarks("");
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <Button
                    className="gap-1.5"
                    onClick={() => setConfirmAction("VERIFIED")}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Verify
                  </Button>
                  <Button
                    variant="destructive"
                    className="gap-1.5"
                    onClick={() => setConfirmAction("REJECTED")}
                  >
                    <XCircle className="h-4 w-4" />
                    Reject
                  </Button>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

export default function EnquiriesPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const viewParam = searchParams.get("view") ?? "";
  const view: EnquiryView =
    viewParam in VIEWS ? (viewParam as EnquiryView) : "whatsapp";
  const search = searchParams.get("q") ?? "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const selectedId = searchParams.get("id");
  const statuses = view === "seller" ? SELLER_STATUSES : BUYER_STATUSES;
  const status =
    statuses.find((s) => s.key === searchParams.get("status")) ?? statuses[0];

  const [searchInput, setSearchInput] = useState(search);

  const setParams = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const { data: selectedDetail } = useQuery({
    queryKey: ["order", selectedId],
    queryFn: () => ordersApi.get(selectedId!),
    enabled: Boolean(selectedId),
  });

  const selected = selectedDetail ?? null;

  // A reference can be typed in any tab, so a search looks everywhere
  const listParams = useMemo<OrderListParams>(
    () => ({
      page,
      limit: 20,
      sortBy: "createdAt",
      sortOrder: "desc",
      ...(search ? { search } : { ...VIEWS[view], status: status.status }),
    }),
    [page, search, view, status],
  );

  const { data, isLoading } = useQuery({
    queryKey: ["orders", listParams],
    queryFn: () => ordersApi.list(listParams),
  });

  const qc = useQueryClient();
  const receive = useMutation({
    mutationFn: (id: string) => ordersApi.updateStatus(id, { status: "RECEIVED" }),
    onSuccess: () => {
      toast.success("Marked as received");
      void qc.invalidateQueries({ queryKey: ["orders"] });
      void qc.invalidateQueries({ queryKey: ["order"] });
      void qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (err) => toast.error(formatApiError(err)),
  });

  const rows = data?.data ?? [];
  const meta = data?.meta;
  const totalPages = meta?.totalPages ?? 1;

  return (
    <div className="space-y-5">
      <InboxTabs active={search ? null : view} />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <form
          className="relative w-full lg:max-w-md"
          onSubmit={(e) => {
            e.preventDefault();
            setParams({ q: searchInput.trim(), page: null });
          }}
        >
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            type="search"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              if (!e.target.value && search) setParams({ q: null, page: null });
            }}
            aria-label="Search enquiries"
            placeholder="Reference from WhatsApp, name or company"
            className="pl-10"
          />
        </form>
        {search ? (
          <p className="text-sm text-muted">
            {meta?.total ?? 0} found for “{search}” in all enquiries and seller
            products.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Status">
            {statuses.map((opt) => (
              <button
                key={opt.key}
                type="button"
                aria-pressed={status.key === opt.key}
                onClick={() => setParams({ status: opt.key, page: null })}
                className={cn(
                  "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                  status.key === opt.key
                    ? "bg-primary text-white"
                    : "border border-border bg-white text-muted hover:text-foreground",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-border bg-light-gray/60 text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Reference</th>
                <th className="px-4 py-3 font-semibold">From</th>
                <th className="px-4 py-3 font-semibold">Products</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted">
                    Loading enquiries…
                  </td>
                </tr>
              )}
              {!isLoading && rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-muted">
                    {search || status.key
                      ? "Nothing matches. Try another status or search."
                      : "Nothing here yet."}
                  </td>
                </tr>
              )}
              {rows.map((order) => (
                <tr key={order.id} className="border-b border-border last:border-0">
                  <td className="whitespace-nowrap px-4 py-3">
                    <div className="font-semibold">{order.orderNumber}</div>
                    {(search || view === "all") && (
                      <div className="text-xs text-muted">{kindLabel(order)}</div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{order.userName}</div>
                    <div className="text-xs text-muted">{order.userEmail}</div>
                  </td>
                  <td className="px-4 py-3">
                    {order.kind === "BUYER_ORDER"
                      ? order.items.length
                      : order.productName
                        ? 1
                        : 0}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold",
                        statusClass(order.status),
                      )}
                    >
                      {statusLabel(order.status)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted">{formatDate(order.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2 whitespace-nowrap">
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1.5"
                        onClick={() => setParams({ id: order.id })}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </Button>
                      {order.status === "OPENED" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="gap-1.5"
                          disabled={receive.isPending}
                          onClick={() => receive.mutate(order.id)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark received
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-border px-4 py-3">
            <p className="text-xs text-muted">
              Page {page} of {totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setParams({ page: String(page - 1) })}
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => setParams({ page: String(page + 1) })}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      {selectedId && selected && (
        <OrderDetailModal order={selected} onClose={() => setParams({ id: null })} />
      )}
      {selectedId && !selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      )}
    </div>
  );
}
