"use client";

import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
  ArrowUpDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface DataTableProps<T> {
  columns: ColumnDef<T, unknown>[];
  data: T[];
  total: number;
  page: number;
  limit: number;
  search: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  onPageChange: (page: number) => void;
  onSearchChange: (search: string) => void;
  onSortChange?: (sortBy: string, sortOrder: "asc" | "desc") => void;
  onExport?: () => void;
  isLoading?: boolean;
  title?: string;
  actions?: React.ReactNode;
  /** Shown next to the search box */
  filters?: React.ReactNode;
  searchPlaceholder?: string;
  /** Lets staff choose how many rows to see */
  onLimitChange?: (limit: number) => void;
  /** Adds a tick box to every row; rows need an id */
  selection?: {
    ids: ReadonlySet<string>;
    onChange: (ids: Set<string>) => void;
    /** Shown above the table while something is ticked */
    actions: React.ReactNode;
  };
}

const PAGE_SIZES = [10, 25, 50, 100];

const rowId = (row: unknown) => String((row as { id?: unknown }).id);

function SelectBox({
  label,
  checked,
  mixed = false,
  onChange,
}: {
  label: string;
  checked: boolean;
  mixed?: boolean;
  onChange: () => void;
}) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      ref={(el) => {
        if (el) el.indeterminate = mixed;
      }}
      onChange={onChange}
      className="h-4 w-4 cursor-pointer rounded border-border accent-primary"
    />
  );
}

export function DataTable<T>({
  columns,
  data,
  total,
  page,
  limit,
  search,
  sortBy,
  sortOrder,
  onPageChange,
  onSearchChange,
  onSortChange,
  onExport,
  isLoading,
  title,
  actions,
  filters,
  searchPlaceholder = "Search...",
  onLimitChange,
  selection,
}: DataTableProps<T>) {
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: Math.ceil(total / limit) || 1,
  });

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const pageIds = data.map(rowId);
  const ticked = pageIds.filter((id) => selection?.ids.has(id)).length;
  const columnCount = columns.length + (selection ? 1 : 0);
  const from = total === 0 ? 0 : (page - 1) * limit + 1;

  const toggle = (ids: string[], on: boolean) => {
    const next = new Set(selection?.ids);
    ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
    selection?.onChange(next);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          {title && <h2 className="text-xl font-bold text-foreground">{title}</h2>}
          <p className="text-sm text-muted">{total} total records</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {actions}
          {onExport && (
            <Button variant="outline" size="sm" onClick={onExport}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9"
          />
        </div>
        {filters}
      </div>

      {selection && ticked > 0 && (
        <div className="sticky top-16 z-10 flex flex-wrap items-center gap-2 rounded-xl border border-primary/20 bg-blue-50 px-4 py-3">
          <p className="mr-2 text-sm font-semibold" aria-live="polite">
            {ticked} selected
          </p>
          {selection.actions}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => selection.onChange(new Set())}
          >
            Clear
          </Button>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-border bg-white shadow-sm">
        <div className="relative overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id} className="border-b border-border bg-background/50">
                  {selection && (
                    <th className="w-10 px-4 py-3 text-left">
                      <SelectBox
                        label="Select all on this page"
                        checked={data.length > 0 && ticked === data.length}
                        mixed={ticked > 0 && ticked < data.length}
                        onChange={() => toggle(pageIds, ticked < data.length)}
                      />
                    </th>
                  )}
                  {hg.headers.map((header) => {
                    const colId = header.column.id;
                    const sortable =
                      colId !== "actions" &&
                      header.column.columnDef.enableSorting !== false &&
                      onSortChange;
                    return (
                      <th
                        key={header.id}
                        className="px-4 py-3 text-left font-semibold text-foreground"
                      >
                        {sortable ? (
                          <button
                            type="button"
                            className="inline-flex items-center gap-1 hover:text-primary"
                            onClick={() =>
                              onSortChange!(
                                colId,
                                sortBy === colId && sortOrder === "asc"
                                  ? "desc"
                                  : "asc",
                              )
                            }
                          >
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                            <ArrowUpDown className="h-3 w-3" />
                          </button>
                        ) : (
                          flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )
                        )}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    colSpan={columnCount}
                    className="px-4 py-12 text-center text-muted"
                  >
                    Loading...
                  </td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td
                    colSpan={columnCount}
                    className="px-4 py-12 text-center text-muted"
                  >
                    No records found
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-border last:border-0 hover:bg-background/50"
                  >
                    {selection && (
                      <td className="px-4 py-3">
                        <SelectBox
                          label={`Select ${String((row.original as { name?: unknown }).name ?? "row")}`}
                          checked={selection.ids.has(rowId(row.original))}
                          onChange={() =>
                            toggle(
                              [rowId(row.original)],
                              !selection.ids.has(rowId(row.original)),
                            )
                          }
                        />
                      </td>
                    )}
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3">
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {from}–{Math.min(page * limit, total)} of {total}
        </p>
        <div className="flex items-center gap-2">
          {onLimitChange && (
            <label className="mr-2 flex items-center gap-2 text-sm text-muted">
              Rows
              <select
                value={limit}
                onChange={(e) => onLimitChange(Number(e.target.value))}
                className="h-8 rounded-lg border border-border bg-white px-2 text-sm text-foreground"
              >
                {PAGE_SIZES.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          )}
          <Button
            aria-label="Previous page"
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            aria-label="Next page"
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium",
        active ? "bg-primary/10 text-primary" : "bg-gray-100 text-gray-600",
      )}
    >
      {active ? "Active" : "Hidden"}
    </span>
  );
}
