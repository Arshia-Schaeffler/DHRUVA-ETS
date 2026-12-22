import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { CheckIcon, ChevronDownIcon } from "@heroicons/react/24/outline";

/**
 * Custom dropdown (listbox) that replaces the native <select> in table filters.
 *
 * Props
 *  - label        field label shown above the control
 *  - options      ["Active", "Idle"]  or  [{ label, value }]
 *  - value        current value ("" = nothing selected / "All")
 *  - onChange(v)  called with the option value ("" for "All")
 *  - allLabel     text of the reset option (default "All")
 *  - counts       optional { [value]: number } → shows a count on the right
 *  - dotFor(v)    optional → returns a Tailwind bg class for a coloured dot (e.g. "bg-green-500")
 */
const FilterSelect = ({
  label,
  options = [],
  value = "",
  onChange,
  allLabel = "All",
  counts,
  dotFor,
  className = "",
}) => {
  const id = useId();
  const rootRef = useRef(null);
  const listRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const items = useMemo(
    () => [
      { label: allLabel, value: "" },
      ...options.map((o) => (typeof o === "object" ? o : { label: String(o), value: String(o) })),
    ],
    [options, allLabel]
  );

  const selectedIndex = Math.max(0, items.findIndex((i) => i.value === value));
  const selected = items[selectedIndex];

  const openList = () => { setActive(selectedIndex); setOpen(true); };
  const choose = (i) => { onChange?.(items[i].value); setOpen(false); };

  // close on outside click
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (!rootRef.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  // keep the highlighted option visible while using the keyboard
  useEffect(() => {
    if (open) listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const onKeyDown = (e) => {
    const last = items.length - 1;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        open ? setActive((a) => Math.min(a + 1, last)) : openList();
        break;
      case "ArrowUp":
        e.preventDefault();
        open ? setActive((a) => Math.max(a - 1, 0)) : openList();
        break;
      case "Home": if (open) { e.preventDefault(); setActive(0); } break;
      case "End":  if (open) { e.preventDefault(); setActive(last); } break;
      case "Enter":
      case " ":
        e.preventDefault();
        open ? choose(active) : openList();
        break;
      case "Escape": if (open) { e.preventDefault(); setOpen(false); } break;
      case "Tab": setOpen(false); break;
      default: {
        // type-ahead: press "i" to jump to "Idle"
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
          const n = items.findIndex((it, i) => i > 0 && it.label.toLowerCase().startsWith(e.key.toLowerCase()));
          if (n > -1) { if (!open) setOpen(true); setActive(n); }
        }
      }
    }
  };

  const dot = (v) => (v && dotFor ? dotFor(v) : null);

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      {label && (
        <div id={`${id}-label`} className="mb-1.5 text-sm font-medium text-ink">
          {label}
        </div>
      )}

      <button
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-labelledby={label ? `${id}-label` : undefined}
        aria-activedescendant={open ? `${id}-opt-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        className={`flex h-10 w-full items-center justify-between gap-2 rounded-lg border bg-surface px-3 text-left text-sm transition focus:outline-none ${
          open
            ? "border-brand ring-2 ring-brand/20"
            : "border-line hover:border-faint focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/20"
        }`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {dot(selected.value) && <span className={`h-2 w-2 shrink-0 rounded-full ${dot(selected.value)}`} />}
          <span className={`truncate ${value ? "text-ink" : "text-mute"}`}>{selected.label}</span>
        </span>
        <ChevronDownIcon className={`h-4 w-4 shrink-0 text-faint transition-transform duration-200 ${open ? "rotate-180 text-brand" : ""}`} />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={`${id}-list`}
          role="listbox"
          aria-labelledby={label ? `${id}-label` : undefined}
          style={{ zIndex: 50 }}
          className="absolute left-0 right-0 mt-1.5 max-h-64 overflow-auto rounded-lg border border-line bg-white p-1 shadow-xl ring-1 ring-black/5 dark:bg-gray-900"
        >
          {items.map((it, i) => {
            const isSelected = it.value === value;
            const isActive = i === active;
            const n = it.value && counts ? counts[it.value] ?? 0 : null;
            return (
              <li
                key={it.value || "__all"}
                id={`${id}-opt-${i}`}
                data-index={i}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(i)}
                className={`flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-sm ${
                  isActive ? "bg-subtle" : ""
                } ${isSelected ? "font-medium text-brand" : "text-ink"}`}
              >
                <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                  {isSelected && <CheckIcon className="h-4 w-4" strokeWidth={2.5} />}
                </span>
                {dot(it.value) && <span className={`h-2 w-2 shrink-0 rounded-full ${dot(it.value)}`} />}
                <span className="flex-1 truncate">{it.label}</span>
                {n !== null && <span className="text-xs tabular-nums text-mute">{n}</span>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default FilterSelect;
