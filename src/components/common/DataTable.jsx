import React, { Fragment, useMemo, useState } from "react";
import {
  ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, ChevronUpDownIcon,
  ChevronUpIcon, FunnelIcon, MagnifyingGlassIcon, PlusIcon, XMarkIcon,
} from "@heroicons/react/24/outline";
import Button from "./Button";
import { Input } from "./Field";
import FilterSelect from "./FilterSelect";
import EmptyState from "./EmptyState";

/* ---------- helpers ---------- */
const labelize = (k) =>
  k.replace(/([A-Z])/g, " $1").replace(/[_-]/g, " ").replace(/^./, (c) => c.toUpperCase());

const show = (v) =>
  Array.isArray(v) ? v.join(", ") || "—" : v === null || v === undefined || v === "" ? "—" : String(v);

// Full class strings (not built dynamically) so Tailwind keeps them.
const STATUS_STYLES = {
  active:   { pill: "bg-green-50 text-green-700 ring-green-600/20",  dot: "bg-green-500" },
  idle:     { pill: "bg-amber-50 text-amber-700 ring-amber-600/20",  dot: "bg-amber-500" },
  "on leave": { pill: "bg-red-50 text-red-700 ring-red-600/20",     dot: "bg-red-500" },
  inactive: { pill: "bg-slate-100 text-slate-600 ring-slate-500/20", dot: "bg-slate-400" },
};
const STATUS_FALLBACK = STATUS_STYLES.inactive;

export const StatusBadge = ({ value }) => {
  const s = STATUS_STYLES[String(value ?? "").toLowerCase()] || STATUS_FALLBACK;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${s.pill}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {show(value)}
    </span>
  );
};

const compare = (a, b) => {
  if (a == null && b == null) return 0;
  if (a == null) return 1;   // empty values always last
  if (b == null) return -1;
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
};

// 1 … 4 5 [6] 7 8 … 20
const pageList = (current, total) => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, current, current - 1, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out = [];
  sorted.forEach((p, i) => {
    if (i && p - sorted[i - 1] > 1) out.push("gap-" + p);
    out.push(p);
  });
  return out;
};

/**
 * Drop-in replacement – same props as before:
 * data, columns[{headerName, field, render(row, index), className}], keyField,
 * filterFields, filterMeta, collapsibleFields, onAddClick, addLabel, loading,
 * pageSizeOptions, searchPlaceholder, showIndex, emptyTitle, emptyText
 *
 * New (all optional):
 *  - column.sortable = false   → disable sorting on that column (sorting is on by default when `field` exists)
 *  - column.type = "status"    → renders a coloured status pill from row[field]
 *  - maxHeight                 → e.g. "28rem" gives a scrollable body with a sticky header
 *  - onRowClick(row)           → makes rows clickable (otherwise click toggles expand)
 */
const DataTable = ({
  data = [],
  columns = [],
  keyField = "id",
  filterFields = [],
  filterMeta = {},
  collapsibleFields = [],
  onAddClick,
  addLabel = "Add",
  loading = false,
  pageSizeOptions = [5, 10, 25],
  searchPlaceholder = "Search",
  showIndex = true,
  emptyTitle = "No records found",
  emptyText = "Try changing the search or filters.",
  emptyMessage,
  maxHeight,
  onRowClick,
}) => {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState({});
  const [showFilters, setShowFilters] = useState(false);
  const [sort, setSort] = useState({ field: null, dir: "asc" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(pageSizeOptions[0]);
  const [open, setOpen] = useState(() => new Set());

  const expandable = collapsibleFields.length > 0;
  const activeEntries = Object.entries(filters).filter(([, v]) => v);
  const activeFilters = activeEntries.length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data.filter((row) => {
      if (q) {
        const hit = Object.values(row).some(
          (v) => (typeof v === "string" || typeof v === "number") && String(v).toLowerCase().includes(q)
        );
        if (!hit) return false;
      }
      return filterFields.every((f) => {
        const wanted = filters[f];
        if (!wanted) return true;
        const cell = String(row[f] ?? "").toLowerCase();
        return filterMeta[f]?.type === "select" ? cell === wanted.toLowerCase() : cell.includes(wanted.toLowerCase());
      });
    });
    if (!sort.field) return list;
    const sign = sort.dir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => sign * compare(a[sort.field], b[sort.field]));
  }, [data, query, filters, filterFields, filterMeta, sort]);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, totalPages);
  const start = (current - 1) * pageSize;
  const rows = filtered.slice(start, start + pageSize);
  const colSpan = columns.length + (showIndex ? 1 : 0) + (expandable ? 1 : 0);
  const hasToolbarState = query || activeFilters > 0;

  const toggle = (id) =>
    setOpen((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const setFilter = (f, v) => { setFilters((p) => ({ ...p, [f]: v })); setPage(1); };
  const clearAll = () => { setFilters({}); setQuery(""); setPage(1); };

  // none → asc → desc → none
  const cycleSort = (field) =>
    setSort((s) =>
      s.field !== field ? { field, dir: "asc" } : s.dir === "asc" ? { field, dir: "desc" } : { field: null, dir: "asc" }
    );

  const handleRowClick = (e, row, id) => {
    if (e.target.closest("button, a, input, select, label")) return;
    if (onRowClick) onRowClick(row);
    else if (expandable) toggle(id);
  };

  // helpers for the dropdown filters (only used while the filter panel is open)
  const countsFor = (f) =>
    data.reduce((m, r) => {
      const k = String(r[f] ?? "");
      if (k) m[k] = (m[k] || 0) + 1;
      return m;
    }, {});
  const optionsFor = (f) =>
    [...new Set(data.map((r) => r[f]).filter(Boolean).map(String))].sort(compare);
  const statusDot = (v) => (STATUS_STYLES[String(v).toLowerCase()] || STATUS_FALLBACK).dot;

  const clickable = !!onRowClick || expandable;
  const filterLabel = (f) => filterMeta[f]?.label || labelize(f);

  return (
    <div className="bg-surface border border-line rounded-xl shadow-sm overflow-hidden">
      {/* ───────── Toolbar ───────── */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 border-b border-line">
        <div className="flex flex-1 items-center gap-2 min-w-[240px]">
          <div className="relative w-full max-w-xs">
            <Input
              className="w-full"
              icon={MagnifyingGlassIcon}
              placeholder={searchPlaceholder}
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(1); }}
              aria-label="Search"
            />
            {query && (
              <button
                type="button"
                onClick={() => { setQuery(""); setPage(1); }}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-faint hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
              >
                <XMarkIcon className="h-4 w-4" />
              </button>
            )}
          </div>

          {filterFields.length > 0 && (
            <Button
              variant="secondary"
              icon={FunnelIcon}
              onClick={() => setShowFilters((s) => !s)}
              aria-expanded={showFilters}
            >
              Filters
              {activeFilters > 0 && (
                <span className="ml-1 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand px-1.5 text-[11px] font-semibold leading-none text-white">
                  {activeFilters}
                </span>
              )}
            </Button>
          )}
        </div>

        <div className="flex items-center gap-3">
          {!loading && (
            <span className="hidden text-sm text-mute tabular-nums sm:inline">
              {total} {total === 1 ? "result" : "results"}
            </span>
          )}
          {onAddClick && (
            <Button icon={PlusIcon} onClick={onAddClick}>{addLabel}</Button>
          )}
        </div>
      </div>

      {/* ───────── Filter panel ───────── */}
      {showFilters && filterFields.length > 0 && (
        <div className="grid grid-cols-1 gap-3 border-b border-line bg-subtle px-4 py-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {filterFields.map((f) => {
            const meta = filterMeta[f] || {};
            const label = filterLabel(f);
            return meta.type === "select" ? (
              <FilterSelect
                key={f}
                label={label}
                options={meta.options || optionsFor(f)}
                counts={countsFor(f)}
                value={filters[f] || ""}
                onChange={(v) => setFilter(f, v)}
                dotFor={f === "status" ? statusDot : undefined}
              />
            ) : (
              <Input key={f} label={label} placeholder={meta.placeholder || `Search ${label.toLowerCase()}`} value={filters[f] || ""} onChange={(e) => setFilter(f, e.target.value)} />
            );
          })}
        </div>
      )}

      {/* ───────── Active filter chips ───────── */}
      {hasToolbarState && (
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5">
          <span className="text-xs text-mute">Showing results for</span>
          {query && (
            <Chip label={`“${query}”`} onRemove={() => { setQuery(""); setPage(1); }} />
          )}
          {activeEntries.map(([f, v]) => (
            <Chip key={f} label={`${filterLabel(f)}: ${v}`} onRemove={() => setFilter(f, "")} />
          ))}
          <button
            type="button"
            onClick={clearAll}
            className="ml-1 text-xs font-medium text-brand hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 rounded"
          >
            Clear all
          </button>
        </div>
      )}

      {/* ───────── Table ───────── */}
      <div className="overflow-auto" style={maxHeight ? { maxHeight } : undefined}>
        <table className="w-full text-left border-separate border-spacing-0">
          <thead>
            <tr>
              {expandable && <Th className="w-10" />}
              {showIndex && <Th className="w-14">#</Th>}
              {columns.map((c, i) => {
                const canSort = !!c.field && c.sortable !== false;
                const active = sort.field === c.field;
                return (
                  <Th
                    key={i}
                    className={c.className || ""}
                    ariaSort={active ? (sort.dir === "asc" ? "ascending" : "descending") : canSort ? "none" : undefined}
                  >
                    {canSort ? (
                      <button
                        type="button"
                        onClick={() => cycleSort(c.field)}
                        className={`group -mx-1 inline-flex items-center gap-1 rounded px-1 py-0.5 transition-colors hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ${active ? "text-ink" : ""}`}
                      >
                        {c.headerName}
                        {active ? (
                          sort.dir === "asc"
                            ? <ChevronUpIcon className="h-3.5 w-3.5 text-brand" />
                            : <ChevronDownIcon className="h-3.5 w-3.5 text-brand" />
                        ) : (
                          <ChevronUpDownIcon className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-60 group-focus-visible:opacity-60" />
                        )}
                      </button>
                    ) : (
                      c.headerName
                    )}
                  </Th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {loading &&
              [...Array(pageSize > 5 ? 5 : pageSize)].map((_, i) => (
                <tr key={`sk-${i}`}>
                  <td colSpan={colSpan} className="border-b border-line px-4 py-4">
                    <div className="h-4 w-full animate-pulse rounded bg-subtle" />
                  </td>
                </tr>
              ))}

            {!loading && rows.length === 0 && (
              <tr>
                <td colSpan={colSpan} className="py-6">
                  <EmptyState title={emptyTitle} description={emptyMessage || emptyText} />
                  {hasToolbarState && (
                    <div className="mt-2 flex justify-center">
                      <Button variant="secondary" icon={XMarkIcon} onClick={clearAll}>Clear search & filters</Button>
                    </div>
                  )}
                </td>
              </tr>
            )}

            {!loading &&
              rows.map((row, idx) => {
                const id = row[keyField] ?? start + idx;
                const isOpen = open.has(id);
                const cell = "border-b border-line px-4 py-3.5 align-middle";
                return (
                  <Fragment key={id}>
                    <tr
                      onClick={(e) => handleRowClick(e, row, id)}
                      className={`group transition-colors ${clickable ? "cursor-pointer" : ""} ${isOpen ? "bg-subtle/70" : "hover:bg-subtle/60"}`}
                    >
                      {expandable && (
                        <td className={`${cell} relative`}>
                          {isOpen && <span className="absolute inset-y-0 left-0 w-0.5 bg-brand" />}
                          <button
                            type="button"
                            onClick={() => toggle(id)}
                            aria-expanded={isOpen}
                            aria-label={isOpen ? "Hide details" : "Show details"}
                            className="rounded-md p-1 text-faint transition-colors hover:bg-line/60 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                          >
                            <ChevronDownIcon className={`h-4 w-4 transition-transform duration-200 ${isOpen ? "rotate-180 text-brand" : ""}`} />
                          </button>
                        </td>
                      )}
                      {showIndex && (
                        <td className={`${cell} text-sm text-mute tabular-nums`}>{start + idx + 1}</td>
                      )}
                      {columns.map((c, i) => (
                        <td key={i} className={`${cell} text-sm text-ink ${c.className || ""}`}>
                          {c.render
                            ? c.render(row, start + idx)
                            : c.type === "status"
                            ? <StatusBadge value={row[c.field]} />
                            : show(row[c.field])}
                        </td>
                      ))}
                    </tr>

                    {expandable && isOpen && (
                      <tr className="bg-subtle/70">
                        <td colSpan={colSpan} className="relative border-b border-line px-4 pb-5 pt-2">
                          <span className="absolute inset-y-0 left-0 w-0.5 bg-brand" />
                          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 rounded-lg border border-line bg-surface px-5 py-4 md:ml-10 md:grid-cols-4">
                            {collapsibleFields.map((f) => (
                              <div key={f} className="min-w-0">
                                <dt className="text-xs font-medium text-mute">{labelize(f)}</dt>
                                <dd className="mt-1 text-sm text-ink break-words">{show(row[f])}</dd>
                              </div>
                            ))}
                          </dl>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
          </tbody>
        </table>
      </div>

      {/* ───────── Footer ───────── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-subtle/40 px-4 py-3 text-sm text-mute">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2">
            Rows per page
            <select
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
              className="h-8 rounded-md border border-line bg-surface px-2 text-sm text-ink focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            >
              {pageSizeOptions.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <span className="tabular-nums">
            Showing <span className="font-medium text-ink">{total ? start + 1 : 0}–{Math.min(start + pageSize, total)}</span> of{" "}
            <span className="font-medium text-ink">{total}</span>
          </span>
        </div>

        <nav className="flex items-center gap-1" aria-label="Pagination">
          <Button size="sm" variant="secondary" icon={ChevronLeftIcon} disabled={current <= 1} onClick={() => setPage(current - 1)} aria-label="Previous page" />
          {pageList(current, totalPages).map((p) =>
            typeof p === "string" ? (
              <span key={p} className="px-1 text-faint select-none">…</span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                aria-current={p === current ? "page" : undefined}
                className={`h-8 min-w-[32px] rounded-md px-2 text-sm tabular-nums transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ${
                  p === current
                    ? "bg-brand font-medium text-white"
                    : "text-ink hover:bg-line/60"
                }`}
              >
                {p}
              </button>
            )
          )}
          <Button size="sm" variant="secondary" icon={ChevronRightIcon} disabled={current >= totalPages} onClick={() => setPage(current + 1)} aria-label="Next page" />
        </nav>
      </div>
    </div>
  );
};

/* ---------- small internal pieces ---------- */
const Th = ({ children, className = "", ariaSort }) => (
  <th
    scope="col"
    aria-sort={ariaSort}
    className={`sticky top-0 z-10 border-b border-line bg-subtle px-4 py-3 text-xs font-semibold text-mute whitespace-nowrap ${className}`}
  >
    {children}
  </th>
);

const Chip = ({ label, onRemove }) => (
  <span className="inline-flex items-center gap-1 rounded-full border border-line bg-subtle py-0.5 pl-2.5 pr-1 text-xs text-ink">
    {label}
    <button
      type="button"
      onClick={onRemove}
      aria-label={`Remove ${label}`}
      className="rounded-full p-0.5 text-faint hover:bg-line hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
    >
      <XMarkIcon className="h-3 w-3" />
    </button>
  </span>
);

export default DataTable;
