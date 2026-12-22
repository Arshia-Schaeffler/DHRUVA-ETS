import React from "react";

const BASE =
  "h-9 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink placeholder:text-faint " +
  "focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition-colors";

const Label = ({ children }) =>
  children ? <span className="block mb-1 text-xs font-medium text-mute">{children}</span> : null;

/** `icon` takes a component. `className` styles the wrapper (e.g. max-w-xs). */
export const Input = ({ label, icon: Icon, className = "", ...rest }) => (
  <label className={`block ${className}`}>
    <Label>{label}</Label>
    <span className="relative block">
      {Icon && <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />}
      <input className={`${BASE} ${Icon ? "pl-9" : ""}`} {...rest} />
    </span>
  </label>
);

export const Select = ({ label, options = [], placeholder = "All", className = "", ...rest }) => (
  <label className={`block ${className}`}>
    <Label>{label}</Label>
    <select className={BASE} {...rest}>
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  </label>
);
