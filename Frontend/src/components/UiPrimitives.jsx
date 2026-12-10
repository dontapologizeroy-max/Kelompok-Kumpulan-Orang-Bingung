import { useEffect } from "react";
import { GENERIC_STATUS_STYLES, getTierStyle } from "../utils/format";
import { XIcon } from "./Icons";

export function Badge({ children, variant = "default", className = "" }) {
  const style =
    GENERIC_STATUS_STYLES[variant] ||
    "bg-slate-800 text-slate-200 border-slate-700";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${style} ${className}`}
    >
      {children}
    </span>
  );
}

export function TierBadge({ tierName, className = "" }) {
  const tier = getTierStyle(tierName);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold tracking-wider ${tier.badge} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${tier.dot}`} />
      {tierName || "REGULER"}
    </span>
  );
}

export function StatCard({ title, value, subtitle, icon, accent = "cyan" }) {
  const accentMap = {
    cyan: "from-cyan-500/20 to-sky-500/5 border-cyan-500/25 text-cyan-300",
    emerald: "from-emerald-500/20 to-teal-500/5 border-emerald-500/25 text-emerald-300",
    amber: "from-amber-500/20 to-orange-500/5 border-amber-500/25 text-amber-300",
    violet: "from-violet-500/20 to-fuchsia-500/5 border-violet-500/25 text-violet-300",
  };
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border bg-gradient-to-br bg-slate-900/80 p-5 ${accentMap[accent] || accentMap.cyan}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            {title}
          </p>
          <p className="mt-2 font-mono-num text-2xl font-bold text-white">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
          )}
        </div>
        {icon && (
          <div className="rounded-xl border border-white/10 bg-slate-950/60 p-2.5">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, children, maxWidth = "max-w-lg" }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-800 bg-slate-900/95 px-6 py-4 backdrop-blur">
          <div>
            <h3 className="text-lg font-bold text-white">{title}</h3>
            {subtitle && (
              <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            aria-label="Tutup modal"
          >
            <XIcon className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Ya, Lanjutkan",
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
  children,
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title} maxWidth="max-w-md">
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-slate-300">{message}</p>
        {children}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-700 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`rounded-xl px-4 py-2 text-sm font-semibold text-white transition disabled:opacity-50 ${
              danger
                ? "bg-rose-600 hover:bg-rose-500"
                : "bg-cyan-600 hover:bg-cyan-500"
            }`}
          >
            {busy ? "Memproses..." : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function ToastBanner({ toast, onDismiss }) {
  if (!toast) return null;
  const isError = toast.type === "error";
  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-md animate-[fadeIn_.2s_ease-out]">
      <div
        className={`flex items-start gap-3 rounded-2xl border px-4 py-3 shadow-2xl backdrop-blur ${
          isError
            ? "border-rose-500/40 bg-rose-950/90 text-rose-100"
            : "border-emerald-500/40 bg-emerald-950/90 text-emerald-100"
        }`}
      >
        <div className="flex-1 text-sm whitespace-pre-line">{toast.message}</div>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg p-1 opacity-70 transition hover:opacity-100"
          aria-label="Tutup notifikasi"
        >
          <XIcon className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
