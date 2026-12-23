"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { dashboardApi } from "@/lib/api";
import { cn } from "@/lib/utils";

export type InboxView = "whatsapp" | "website" | "all" | "seller" | "messages";

const TABS: { view: InboxView; label: string; href: string }[] = [
  { view: "whatsapp", label: "WhatsApp", href: "/orders" },
  { view: "website", label: "Website", href: "/orders?view=website" },
  { view: "all", label: "All enquiries", href: "/orders?view=all" },
  { view: "seller", label: "Seller products", href: "/orders?view=seller" },
  { view: "messages", label: "Messages", href: "/messages" },
];

/** One inbox: enquiries, seller submissions and form messages side by side. */
export function InboxTabs({ active }: { active: InboxView | null }) {
  const { data } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => dashboardApi.stats(),
  });
  const counts: Partial<Record<InboxView, number>> = {
    all: data?.enquiries.waiting,
    seller: data?.enquiries.listingsToReview,
    messages: data?.unreadMessages,
  };

  return (
    <nav aria-label="Inbox" className="relative overflow-x-auto border-b border-border">
      <ul className="flex min-w-max gap-1">
        {TABS.map((tab) => (
          <li key={tab.view}>
            <Link
              href={tab.href}
              aria-current={active === tab.view ? "page" : undefined}
              className={cn(
                "-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors",
                active === tab.view
                  ? "border-primary text-primary"
                  : "border-transparent text-muted hover:text-foreground",
              )}
            >
              {tab.label}
              {counts[tab.view] ? (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                  {counts[tab.view]}
                  <span className="sr-only"> waiting</span>
                </span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
