import * as React from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "../../lib/utils";

const SelectContext = React.createContext(null);

function useSelectCtx() {
  const ctx = React.useContext(SelectContext);
  if (!ctx) throw new Error("Select components must be used within <Select>");
  return ctx;
}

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
        "flex h-8 w-full items-center justify-between gap-2 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-xs hover:bg-accent/30 transition-colors cursor-pointer",
        className
      )}
      {...props}
    >
      {children}
      <ChevronDown className={cn("h-3.5 w-3.5 text-muted-foreground shrink-0 transition-transform duration-200", open && "rotate-180")} />
    </button>
  );
});
SelectTrigger.displayName = "SelectTrigger";

function SelectValue({ placeholder }) {
  const { currentVal } = useSelectCtx();
  return (
    <span className={cn("truncate", !currentVal && "text-muted-foreground")}>
      {currentVal || placeholder || "Select…"}
    </span>
  );
}

const SelectContent = React.forwardRef(({ className, children, ...props }, ref) => {
  const { open } = useSelectCtx();
  if (!open) return null;
  return (
    <div
      ref={ref}
      className={cn(
        "absolute left-0 top-full z-50 mt-1 min-w-full overflow-hidden rounded-md border border-border bg-popover text-popover-foreground shadow-lg animate-in fade-in-0 zoom-in-95 duration-100",
        className
      )}
      {...props}
    >
      <div className="p-1 space-y-0.5 max-h-60 overflow-y-auto">
        {children}
      </div>
    </div>
  );
});
SelectContent.displayName = "SelectContent";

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
        "relative flex cursor-pointer select-none items-center rounded-sm px-3 py-1.5 text-xs font-medium text-foreground outline-none hover:bg-accent hover:text-accent-foreground transition-colors",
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

export {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
};
