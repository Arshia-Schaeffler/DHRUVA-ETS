import React from "react";
import { InboxIcon } from "@heroicons/react/24/outline";

const EmptyState = ({ title = "Nothing here yet", description, action, icon: Icon = InboxIcon }) => (
  <div className="flex flex-col items-center justify-center text-center px-6 py-12">
    <span className="h-10 w-10 rounded-md bg-subtle text-faint flex items-center justify-center">
      <Icon className="h-5 w-5" />
    </span>
    <p className="mt-3 text-sm font-medium text-ink">{title}</p>
    {description && <p className="mt-1 text-sm text-mute max-w-sm">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export default EmptyState;
