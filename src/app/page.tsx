"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ClipboardList, Clock, Mail, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { dashboardApi } from "@/lib/api";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";

function waitingFor(date: string): string {
  const hours = Math.floor((Date.now() - new Date(date).getTime()) / 3_600_000);
  if (hours < 1) return "Just now";
  if (hours < 24) return `${hours} h`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "1 day" : `${days} days`;
}

function loadErrorText(error: unknown): string {
  // No answer at all, or the host's own page while the server starts
  if (!(error instanceof ApiError) || [502, 503, 504].includes(error.status)) {
    return "The server did not respond. It may be starting up, which can take up to a minute. Your data is not affected.";
  }
  if (error.status === 401) {
    return `The server did not accept your sign-in. It answered: "${error.message}". If signing out and in again does not help, check the sign-in settings on the server.`;
  }
  if (error.status === 403) {
    return "Your account does not have administrator access on the server.";
  }
  return `The server reported a problem (error ${error.status}). Your data is not affected.`;
}

function Panel({
  title,
  href,
  linkText,
  children,
}: {
  title: string;
  href: string;
  linkText: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
        <h3 className="font-semibold">{title}</h3>
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary hover:underline"
        >
          {linkText}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      {children}
    </section>
  );
}

const EMPTY = "px-5 py-10 text-center text-sm text-muted";
const ROW =
  "flex items-center justify-between gap-3 px-5 py-3 text-sm hover:bg-background";

export default function DashboardPage() {
  const { data, error, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => dashboardApi.stats(),
    refetchInterval: 60_000,
  });

  if (isError && !data) {
    return (
      <div
        role="alert"
        className="mx-auto max-w-lg rounded-xl border border-border bg-white p-8 text-center"
      >
        <h2 className="text-lg font-semibold">The dashboard could not load</h2>
        <p className="mt-2 text-sm text-muted">
          {loadErrorText(error)}
        </p>
        <Button
          className="mt-5"
          disabled={isFetching}
          onClick={() => void refetch()}
        >
          {isFetching ? "Trying again…" : "Try again"}
        </Button>
      </div>
    );
  }

  const cards = [
    {
      label: "Waiting for a reply",
      value: data?.enquiries.waiting,
      href: "/orders?view=all&status=waiting",
      icon: Clock,
      urgent: true,
    },
    {
      label: "New enquiries, last 7 days",
      value: data?.enquiries.new,
      href: "/orders?view=all",
      icon: ClipboardList,
    },
    {
      label: "Unread messages",
      value: data?.unreadMessages,
      href: "/messages",
      icon: Mail,
    },
    {
      label: "Seller products to review",
      value: data?.enquiries.listingsToReview,
      href: "/orders?view=seller&status=waiting",
      icon: Store,
    },
  ];

  const catalogue = [
    { label: "Products", value: data?.counts.products, href: "/products" },
    {
      label: "Hidden products",
      value: data?.catalogue.hidden,
      href: "/products?status=hidden",
    },
    {
      label: "On the storefront without a photo",
      value: data?.catalogue.withoutPhoto,
      href: "/products?status=visible&photo=missing",
    },
    { label: "Categories", value: data?.counts.categories, href: "/categories" },
    { label: "Customers", value: data?.counts.customers, href: "/customers" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const highlight = card.urgent && Boolean(card.value);
          return (
            <Link
              key={card.label}
              href={card.href}
              className={cn(
                "rounded-xl border bg-white p-5 shadow-sm transition-colors hover:border-primary",
                highlight ? "border-amber-400" : "border-border",
              )}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-muted">{card.label}</p>
                <card.icon
                  className={cn(
                    "h-5 w-5 shrink-0",
                    highlight ? "text-amber-600" : "text-muted",
                  )}
                />
              </div>
              <p className="mt-2 text-3xl font-bold">{card.value ?? "—"}</p>
            </Link>
          );
        })}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel
          title="Waiting longest"
          href="/orders?view=all&status=waiting"
          linkText="See all"
        >
          {isLoading ? (
            <p className={EMPTY}>Loading…</p>
          ) : !data?.waitingEnquiries.length ? (
            <p className={EMPTY}>Every enquiry has been answered.</p>
          ) : (
            <ul className="divide-y divide-border">
              {data.waitingEnquiries.map((enquiry) => (
                <li key={enquiry.id}>
                  <Link href={`/orders?view=all&status=waiting&id=${enquiry.id}`} className={ROW}>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">
                        {enquiry.userName}
                      </span>
                      <span className="block truncate text-xs text-muted">
                        {enquiry.orderNumber} ·{" "}
                        {enquiry.channel === "WHATSAPP" ? "WhatsApp" : "Website"} ·{" "}
                        {enquiry._count.items}{" "}
                        {enquiry._count.items === 1 ? "product" : "products"}
                      </span>
                    </span>
                    <span className="shrink-0 text-muted">
                      {waitingFor(enquiry.createdAt)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Most enquired, last 90 days" href="/products" linkText="All products">
          {isLoading ? (
            <p className={EMPTY}>Loading…</p>
          ) : !data?.mostEnquired.length ? (
            <p className={EMPTY}>
              Products appear here once buyers start sending enquiries.
            </p>
          ) : (
            <ol className="divide-y divide-border">
              {data.mostEnquired.map((product) => (
                <li key={product.id}>
                  <Link href={`/products/${product.id}/view`} className={ROW}>
                    <span className="min-w-0 truncate font-medium">
                      {product.name}
                      {(!product.isActive || product.soldOut) && (
                        <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                          {product.isActive ? "Sold out" : "Hidden"}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 text-muted">
                      {product.enquiries}{" "}
                      {product.enquiries === 1 ? "enquiry" : "enquiries"}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>

      <section className="rounded-xl border border-border bg-white shadow-sm">
        <h3 className="border-b border-border px-5 py-4 font-semibold">Catalogue</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5">
          {catalogue.map((item) => (
            <Link key={item.label} href={item.href} className="px-5 py-4 hover:bg-background">
              <p className="text-xl font-bold">{item.value ?? "—"}</p>
              <p className="text-sm text-muted">{item.label}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
