import React from "react";

const TONES = {
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
  info: "bg-info-soft text-info",
  neutral: "bg-subtle text-mute ring-1 ring-inset ring-line",
};

// Add your own status words here once; every table picks them up.
const STATUS_TONE = {
  active: "ok", approved: "ok", completed: "ok", present: "ok", paid: "ok",
  idle: "warn", pending: "warn", "in progress": "warn", "on hold": "warn",
  "on leave": "info", leave: "info", draft: "info",
  inactive: "bad", rejected: "bad", absent: "bad", cancelled: "bad", overdue: "bad",
};

const StatusBadge = ({ status, tone }) => {
  if (!status) return <span className="text-faint">—</span>;
  const key = tone || STATUS_TONE[String(status).toLowerCase()] || "neutral";
  return (
    <span className={`inline-flex items-center gap-1.5 h-6 px-2 rounded-md text-xs font-medium ${TONES[key]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
};

export default StatusBadge;
