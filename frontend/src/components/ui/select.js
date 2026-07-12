import * as React from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "../../lib/utils";

// ─── Context ──────────────────────────────────────────────────────────────────

const SelectContext = React.createContext(null);

function useSelectCtx() {
  const ctx = React.useContext(SelectContext);
  if (!ctx) throw new Error("Select compound components must be used within <Select>");
  return ctx;
}

// ─── Root ─────────────────────────────────────────────────────────────────────

function Select({ value, onValueChange, defaultValue, children, disabled }) {
  const [open, setOpen] = React.useState(false);
  const [internalVal, setInternalVal] = React.useState(defaultValue ?? "");
  const rootRef = React.useRef(null);

  const controlled = value !== undefined;
  const currentVal = controlled ? value : internalVal;

  const handleSelect = (val) => {
    if (!controlled) setInternalVal(val);
    onValueChange?.(val);
    setOpen(false);
  };

  // Close on outside click
  React.useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <SelectContext.Provider value={{ open, setOpen, currentVal, handleSelect, disabled }}>
      <div ref={rootRef} className="relative inline-block">
        {children}
      </div>
    </SelectContext.Provider>
  );
}

// ─── Trigger ─────────────────────────────────────────────────────────────────

const SelectTrigger = React.forwardRef(({ className, children, ...props }, ref) => {
  const { open, setOpen, disabled } = useSelectCtx();
  return (
    <button
      ref={ref}
      type="button"
      role="combobox"
      aria-expanded={open}
      disabled={disabled}
      onClick={() => setOpen((o) => !o)}
      className={cn(
        "flex h-8 w-full items-center justify-between gap-2 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-xs",
        "focus:outline-none focus:ring-2 focus:ring-ring focus:border-primary/30",
        "hover:bg-accent/30 transition-colors duration-150",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "whitespace-nowrap cursor-pointer",
        className
      )}
      {...props}
    >
      {children}
      <ChevronDown
        className={cn(
          "h-3.5 w-3.5 text-muted-foreground shrink-0 transition-transform duration-200",
          open && "rotate-180"
        )}
      />
    </button>
  );
});
SelectTrigger.displayName = "SelectTrigger";

// ─── Value ────────────────────────────────────────────────────────────────────

function SelectValue({ placeholder }) {
  const { currentVal } = useSelectCtx();
  return (
    <span className={cn("truncate", !currentVal && "text-muted-foreground")}>
      {currentVal || placeholder || "Select…"}
    </span>
  );
}

// ─── Content (dropdown panel) ─────────────────────────────────────────────────

const SelectContent = React.forwardRef(({ className, children, ...props }, ref) => {
  const { open } = useSelectCtx();
  if (!open) return null;
  return (
    <div
      ref={ref}
      className={cn(
        "absolute left-0 top-full z-50 mt-1 min-w-full overflow-hidden rounded-md border border-border bg-popover text-popover-foreground shadow-lg",
        "animate-in fade-in-0 zoom-in-95 duration-100",
        className
      )}
      {...props}
    >
      <div className="p-1 space-y-0.5">
        {children}
      </div>
    </div>
  );
});
SelectContent.displayName = "SelectContent";

// ─── Item ─────────────────────────────────────────────────────────────────────

const SelectItem = React.forwardRef(({ className, value, children, ...props }, ref) => {
  const { currentVal, handleSelect } = useSelectCtx();
  const selected = currentVal === value;
  return (
    <div
      ref={ref}
      role="option"
      aria-selected={selected}
      onClick={() => handleSelect(value)}
      className={cn(
        "relative flex cursor-pointer select-none items-center rounded-sm px-3 py-1.5 text-xs font-medium text-foreground outline-none transition-colors",
        "hover:bg-accent hover:text-accent-foreground",
        selected && "bg-accent text-accent-foreground",
        className
      )}
      {...props}
    >
      <span className="flex-1 truncate">{children}</span>
      {selected && <Check className="h-3.5 w-3.5 ml-2 shrink-0 text-primary" />}
    </div>
  );
});
SelectItem.displayName = "SelectItem";

// ─── Separator ────────────────────────────────────────────────────────────────

function SelectSeparator({ className }) {
  return <div className={cn("-mx-1 my-1 h-px bg-border", className)} />;
}

// ─── Label ────────────────────────────────────────────────────────────────────

function SelectLabel({ className, children }) {
  return (
    <div className={cn("px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground", className)}>
      {children}
    </div>
  );
}

export {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectLabel,
};
