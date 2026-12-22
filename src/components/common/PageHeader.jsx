import React, { useState } from "react";

const PALETTE = [
  "bg-brand-soft text-brand",
  "bg-info-soft text-info",
  "bg-warn-soft text-warn",
  "bg-ok-soft text-ok",
  "bg-bad-soft text-bad",
];
const SIZES = { sm: "h-7 w-7 text-[11px]", md: "h-9 w-9 text-xs", lg: "h-11 w-11 text-sm" };

const initials = (name = "") =>
  name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";
const pick = (name = "") => PALETTE[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];

/** Photo if it loads, otherwise matte initials. */
export const Avatar = ({ src, name, size = "md" }) => {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setFailed(true)}
        className={`${SIZES[size]} rounded-full object-cover shrink-0`}
      />
    );
  }
  return (
    <span className={`${SIZES[size]} ${pick(name)} rounded-full shrink-0 flex items-center justify-center font-semibold`}>
      {initials(name)}
    </span>
  );
};

/** Avatar + name + optional second line. Use in any table column. */
const UserCell = ({ name, sub, src }) => (
  <div className="flex items-center gap-3 min-w-0">
    <Avatar src={src} name={name} />
    <div className="min-w-0 leading-tight">
      <p className="text-sm font-medium text-ink truncate">{name}</p>
      {sub && <p className="text-xs text-mute truncate">{sub}</p>}
    </div>
  </div>
);

export default UserCell;
