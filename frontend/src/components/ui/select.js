import * as React from "react";
import { createPortal } from "react-dom";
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

function Select({ value, onValueChange, defaultValue, children, disabled, className }) {
  const [open, setOpen] = React.useState(false);
  const [internalVal, setInternalVal] = React.useState(defaultValue ?? "");
  const [labels, setLabels] = React.useState({});
  const rootRef = React.useRef(null);
  const triggerRef = React.useRef(null);
  const contentRef = React.useRef(null);

  const controlled = value !== undefined;
  const currentVal = controlled ? value : internalVal;

  const registerLabel = React.useCallback((val, label) => {
    setLabels((prev) => {
      if (prev[val] === label) return prev;
      return { ...prev, [val]: label };
    });
  }, []);

  const handleSelect = (val) => {
    if (!controlled) setInternalVal(val);
    onValueChange?.(val);
    setOpen(false);
  };

  React.useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      const t = e.target;
      if (triggerRef.current?.contains(t)) return;
      if (contentRef.current?.contains(t)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <SelectContext.Provider
      value={{
        open,
        setOpen,
        currentVal,
        handleSelect,
        disabled,
        labels,
        registerLabel,
        triggerRef,
        contentRef,
      }}
    >
      <div ref={rootRef} className={cn("relative inline-block", className)}>
        {children}
      </div>
    </SelectContext.Provider>
  );
}

// ─── Trigger ─────────────────────────────────────────────────────────────────

const SelectTrigger = React.forwardRef(({ className, children, ...props }, ref) => {
  const { open, setOpen, disabled, triggerRef } = useSelectCtx();

  const setRefs = React.useCallback(
    (node) => {
      triggerRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref, triggerRef]
  );

  return (
    <button
      ref={setRefs}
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
  const { currentVal, labels } = useSelectCtx();
  const display = currentVal ? (labels[currentVal] ?? currentVal) : null;
  return (
    <span className={cn("truncate text-left", !display && "text-muted-foreground")}>
      {display || placeholder || "Select…"}
    </span>
  );
}

// ─── Content (portaled so tables / overflow don't clip it) ────────────────────

const SelectContent = React.forwardRef(({ className, children, ...props }, ref) => {
  const { open, triggerRef, contentRef } = useSelectCtx();
  const [pos, setPos] = React.useState({ top: 0, left: 0, width: 0 });

  const setContentRefs = React.useCallback(
    (node) => {
      contentRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref, contentRef]
  );

  const updatePosition = React.useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const menuMaxH = 240;
    const spaceBelow = window.innerHeight - rect.bottom - 8;
    const openUp = spaceBelow < Math.min(menuMaxH, 160) && rect.top > spaceBelow;
    setPos({
      top: openUp ? undefined : rect.bottom + 4,
      bottom: openUp ? window.innerHeight - rect.top + 4 : undefined,
      left: Math.min(rect.left, window.innerWidth - Math.max(rect.width, 140) - 8),
      width: Math.max(rect.width, 140),
    });
  }, [triggerRef]);

  React.useLayoutEffect(() => {
    updatePosition();
  }, [open, updatePosition]);

  React.useEffect(() => {
    if (!open) return;
    const onScrollOrResize = () => updatePosition();
    window.addEventListener("resize", onScrollOrResize);
    // capture scroll from nested overflow containers (tables, pages)
    window.addEventListener("scroll", onScrollOrResize, true);
    return () => {
      window.removeEventListener("resize", onScrollOrResize);
      window.removeEventListener("scroll", onScrollOrResize, true);
    };
  }, [open, updatePosition]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={setContentRefs}
      hidden={!open}
      style={{
        position: "fixed",
        top: pos.top,
        bottom: pos.bottom,
        left: pos.left,
        width: pos.width,
        zIndex: 9999,
      }}
      className={cn(
        "overflow-hidden rounded-md border border-border bg-popover text-popover-foreground shadow-lg",
        "animate-in fade-in-0 zoom-in-95 duration-100",
        !open && "pointer-events-none",
        className
      )}
      {...props}
    >
      <div className="p-1 space-y-0.5 max-h-60 overflow-y-auto">{children}</div>
    </div>,
    document.body
  );
});
SelectContent.displayName = "SelectContent";

// ─── Item ─────────────────────────────────────────────────────────────────────

const SelectItem = React.forwardRef(({ className, value, children, disabled, ...props }, ref) => {
  const { currentVal, handleSelect, registerLabel } = useSelectCtx();
  const selected = currentVal === value;
  const label =
    typeof children === "string" || typeof children === "number"
      ? String(children)
      : React.Children.toArray(children)
          .map((c) => (typeof c === "string" || typeof c === "number" ? c : ""))
          .join("") || String(value);

  React.useEffect(() => {
    registerLabel(value, label.trim() || String(value));
  }, [value, label, registerLabel]);

  return (
    <div
      ref={ref}
      role="option"
      aria-selected={selected}
      aria-disabled={disabled || undefined}
      onClick={() => {
        if (disabled) return;
        handleSelect(value);
      }}
      className={cn(
        "relative flex cursor-pointer select-none items-center rounded-sm px-3 py-1.5 text-xs font-medium text-foreground outline-none transition-colors",
        "hover:bg-accent hover:text-accent-foreground",
        selected && "bg-accent text-accent-foreground",
        disabled && "opacity-50 pointer-events-none",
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

function SelectSeparator({ className }) {
  return <div className={cn("-mx-1 my-1 h-px bg-border", className)} />;
}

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
