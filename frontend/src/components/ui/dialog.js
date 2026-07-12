import * as React from "react";
import * as ReactDOM from "react-dom";
import { X } from "lucide-react";
import { cn } from "../../lib/utils";

// ─── Context ──────────────────────────────────────────────────────────────────
const DialogContext = React.createContext(null);

function useDialogCtx() {
  const ctx = React.useContext(DialogContext);
  if (!ctx) throw new Error("Dialog components must be used within <Dialog>");
  return ctx;
}

// ─── Root Component ───────────────────────────────────────────────────────────
export function Dialog({ open, onOpenChange, children }) {
  const [internalOpen, setInternalOpen] = React.useState(false);
  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : internalOpen;

  const setOpen = React.useCallback((val) => {
    if (!isControlled) setInternalOpen(val);
    onOpenChange?.(val);
  }, [isControlled, onOpenChange]);

  return (
    <DialogContext.Provider value={{ isOpen, setOpen }}>
      {children}
    </DialogContext.Provider>
  );
}

// ─── Dialog Trigger ───────────────────────────────────────────────────────────
export const DialogTrigger = React.forwardRef(({ asChild, children, ...props }, ref) => {
  const { setOpen } = useDialogCtx();

  const handleClick = (e) => {
    setOpen(true);
    if (children.props?.onClick) {
      children.props.onClick(e);
    }
  };

  if (asChild) {
    return React.cloneElement(children, {
      ...props,
      ref,
      onClick: handleClick,
    });
  }

  return (
    <button
      ref={ref}
      type="button"
      onClick={() => setOpen(true)}
      {...props}
    >
      {children}
    </button>
  );
});
DialogTrigger.displayName = "DialogTrigger";

// ─── Dialog Portal ────────────────────────────────────────────────────────────
export function DialogPortal({ children }) {
  const { isOpen } = useDialogCtx();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !isOpen) return null;

  return ReactDOM.createPortal(children, document.body);
}

// ─── Dialog Overlay ───────────────────────────────────────────────────────────
export const DialogOverlay = React.forwardRef(({ className, ...props }, ref) => {
  const { setOpen } = useDialogCtx();
  return (
    <div
      ref={ref}
      onClick={() => setOpen(false)}
      className={cn(
        "fixed inset-0 z-50 bg-background/80 backdrop-blur-sm transition-all duration-200",
        "animate-in fade-in-0",
        className
      )}
      {...props}
    />
  );
});
DialogOverlay.displayName = "DialogOverlay";

// ─── Dialog Content ───────────────────────────────────────────────────────────
export const DialogContent = React.forwardRef(({ className, children, ...props }, ref) => {
  const { setOpen } = useDialogCtx();

  // Esc key closes dialog
  React.useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [setOpen]);

  return (
    <DialogPortal>
      <DialogOverlay />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        className={cn(
          "fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border border-border bg-card p-6 shadow-lg duration-200 rounded-xl",
          "animate-in fade-in-0 zoom-in-95 slide-in-from-left-1/2 slide-in-from-top-1/2",
          className
        )}
        {...props}
      >
        {children}
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none cursor-pointer"
        >
          <X className="h-4 w-4 text-muted-foreground" />
          <span className="sr-only">Close</span>
        </button>
      </div>
    </DialogPortal>
  );
});
DialogContent.displayName = "DialogContent";

// ─── Dialog Header ────────────────────────────────────────────────────────────
export function DialogHeader({ className, ...props }) {
  return (
    <div
      className={cn("flex flex-col space-y-1.5 text-left", className)}
      {...props}
    />
  );
}
DialogHeader.displayName = "DialogHeader";

// ─── Dialog Footer ────────────────────────────────────────────────────────────
export function DialogFooter({ className, ...props }) {
  return (
    <div
      className={cn("flex flex-row justify-end space-x-2 border-t border-border pt-4 mt-2", className)}
      {...props}
    />
  );
}
DialogFooter.displayName = "DialogFooter";

// ─── Dialog Title ─────────────────────────────────────────────────────────────
export const DialogTitle = React.forwardRef(({ className, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn("text-sm font-semibold leading-none tracking-tight text-foreground", className)}
    {...props}
  />
));
DialogTitle.displayName = "DialogTitle";

// ─── Dialog Description ───────────────────────────────────────────────────────
export const DialogDescription = React.forwardRef(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn("text-[11px] text-muted-foreground mt-0.5", className)}
    {...props}
  />
));
DialogDescription.displayName = "DialogDescription";

// ─── Dialog Close ─────────────────────────────────────────────────────────────
export const DialogClose = React.forwardRef(({ asChild, children, ...props }, ref) => {
  const { setOpen } = useDialogCtx();

  const handleClick = (e) => {
    setOpen(false);
    if (children.props?.onClick) {
      children.props.onClick(e);
    }
  };

  if (asChild) {
    return React.cloneElement(children, {
      ...props,
      ref,
      onClick: handleClick,
    });
  }

  return (
    <button
      ref={ref}
      type="button"
      onClick={() => setOpen(false)}
      {...props}
    >
      {children}
    </button>
  );
});
DialogClose.displayName = "DialogClose";
