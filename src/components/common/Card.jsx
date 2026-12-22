// import React from "react";

// export function Card({ children, className = "" }) {
//   return (
//     <div className={`rounded-2xl border bg-white shadow p-4 ${className}`}>
//       {children}
//     </div>
//   );
// }
import React from "react";

/** Flat matte container. Use it for every panel / chart / form block. */
const Card = ({ title, subtitle, actions, children, padded = true, className = "" }) => (
  <section className={`bg-surface border border-line rounded-lg ${className}`}>
    {(title || actions) && (
      <header className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-line">
        <div className="min-w-0">
          {title && <h2 className="text-sm font-semibold text-ink truncate">{title}</h2>}
          {subtitle && <p className="text-xs text-mute mt-0.5">{subtitle}</p>}
        </div>
        {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
      </header>
    )}
    <div className={padded ? "p-5" : ""}>{children}</div>
  </section>
);

export default Card;
