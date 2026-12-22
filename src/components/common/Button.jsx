import React from "react";

const VARIANTS = {
  primary: "bg-brand text-white hover:bg-brand-hover",
  secondary: "bg-surface text-ink border border-line hover:bg-subtle",
  ghost: "text-mute hover:bg-subtle hover:text-ink",
  danger: "bg-bad text-white hover:opacity-90",
};

const SIZES = {
  sm: "h-8 px-3 text-xs",
  md: "h-9 px-3.5 text-sm",
};

/** `icon` takes a component (e.g. a heroicon), not an element. */
const Button = ({
  variant = "primary",
  size = "md",
  icon: Icon,
  children,
  className = "",
  type = "button",
  ...rest
}) => (
  <button
    type={type}
    className={`inline-flex items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap transition-colors
      focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 focus-visible:ring-offset-1
      disabled:opacity-50 disabled:pointer-events-none ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
    {...rest}
  >
    {Icon && <Icon className="h-4 w-4 shrink-0" />}
    {children}
  </button>
);

export default Button;
