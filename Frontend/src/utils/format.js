export function formatCurrency(amount) {
  const num = Number(amount || 0);
  if (!Number.isFinite(num)) return "Rp 0";
  const hasDecimals = Math.abs(num % 1) > 0.001;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  }).format(num);
}

export function formatDateTime(iso) {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatTime(iso) {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}

export function formatDurationMinutes(minutes) {
  const total = Math.max(0, Number(minutes || 0));
  const hrs = Math.floor(total / 60);
  const mins = total % 60;
  if (hrs === 0) return `${mins} mnt`;
  if (mins === 0) return `${hrs} jam`;
  return `${hrs}j ${mins}m`;
}

export function formatElapsedHMS(startIso, nowMs = Date.now()) {
  if (!startIso) return "00:00:00";
  const start = new Date(startIso).getTime();
  if (Number.isNaN(start)) return "00:00:00";
  const diffSec = Math.max(0, Math.floor((nowMs - start) / 1000));
  const hrs = String(Math.floor(diffSec / 3600)).padStart(2, "0");
  const mins = String(Math.floor((diffSec % 3600) / 60)).padStart(2, "0");
  const secs = String(diffSec % 60).padStart(2, "0");
  return `${hrs}:${mins}:${secs}`;
}

export function formatRemainingHMS(startIso, packageMinutes, nowMs = Date.now()) {
  if (!startIso || !packageMinutes) return null;
  const start = new Date(startIso).getTime();
  if (Number.isNaN(start)) return null;
  const target = start + packageMinutes * 60000;
  const diffSec = Math.floor((target - nowMs) / 1000);
  const overdue = diffSec < 0;
  const abs = Math.abs(diffSec);
  const hrs = String(Math.floor(abs / 3600)).padStart(2, "0");
  const mins = String(Math.floor((abs % 3600) / 60)).padStart(2, "0");
  const secs = String(abs % 60).padStart(2, "0");
  return { text: `${overdue ? "+" : ""}${hrs}:${mins}:${secs}`, overdue };
}

export function estimateSessionCost(session, nowMs = Date.now()) {
  if (!session) return 0;
  if (session.status !== "AKTIF") return Number(session.totalCost || 0);
  const price = Number(session.priceSnapshot || 0);
  const pkgMinutes = Number(session.packageDurationSnapshot || 0);
  if (pkgMinutes > 0) return price;
  const startMs = new Date(session.startTime).getTime();
  const elapsedMinutes = Math.max(1, Math.ceil((nowMs - startMs) / 60000));
  return Math.round(((price * elapsedMinutes) / 60) * 100) / 100;
}

export function hasRole(user, ...roles) {
  const roleName = user?.role?.name?.toUpperCase();
  return Boolean(roleName && roles.includes(roleName));
}

export const TIER_ORDER = { REGULER: 1, VIP: 2, VVIP: 3 };

export const TIER_STYLES = {
  REGULER: {
    badge: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    border: "border-sky-500/30",
    glow: "from-sky-500/10 to-transparent",
    dot: "bg-sky-400",
    defaultHourly: 6000,
    label: "REGULER",
  },
  VIP: {
    badge: "bg-violet-500/15 text-violet-300 border-violet-500/30",
    border: "border-violet-500/35",
    glow: "from-violet-500/10 to-transparent",
    dot: "bg-violet-400",
    defaultHourly: 10000,
    label: "VIP",
  },
  VVIP: {
    badge: "bg-amber-500/15 text-amber-300 border-amber-500/35",
    border: "border-amber-500/40",
    glow: "from-amber-500/15 to-transparent",
    dot: "bg-amber-400",
    defaultHourly: 18000,
    label: "VVIP",
  },
};

export function getTierStyle(tierName) {
  return TIER_STYLES[(tierName || "").toUpperCase()] || TIER_STYLES.REGULER;
}

export const COMPUTER_STATUS_STYLES = {
  TERSEDIA: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  DIGUNAKAN: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
  MAINTENANCE: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  OFFLINE: "bg-slate-700/60 text-slate-300 border-slate-600/60",
};

export const GENERIC_STATUS_STYLES = {
  AKTIF: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  NONAKTIF: "bg-slate-700/60 text-slate-300 border-slate-600/60",
  SELESAI: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  DIBATALKAN: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  BELUM_BAYAR: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  LUNAS: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  TUNAI: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  QRIS: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
  TRANSFER: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
  ADMIN: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  OWNER: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  OPERATOR: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
  TEKNISI: "bg-violet-500/15 text-violet-300 border-violet-500/30",
};

export function sortComputerTypes(types = []) {
  return [...types].sort(
    (a, b) => (TIER_ORDER[a.name?.toUpperCase()] || 99) - (TIER_ORDER[b.name?.toUpperCase()] || 99)
  );
}
