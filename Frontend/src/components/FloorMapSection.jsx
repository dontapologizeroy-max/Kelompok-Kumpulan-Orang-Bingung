import { useMemo, useState } from "react";
import {
  COMPUTER_STATUS_STYLES,
  estimateSessionCost,
  formatCurrency,
  formatElapsedHMS,
  formatRemainingHMS,
  getTierStyle,
  hasRole,
  sortComputerTypes,
} from "../utils/format";
import {
  ClockIcon,
  MonitorIcon,
  PlayIcon,
  StopIcon,
  WalletIcon,
} from "./Icons";
import { Badge, StatCard, TierBadge } from "./UiPrimitives";

export default function FloorMapSection({
  user,
  computerTypes,
  computers,
  sessions,
  transactions,
  nowMs,
  onOpenStartSession,
  onStopSession,
  onCancelSession,
  onQuickComputerStatus,
  onOpenPaymentModal,
}) {
  const [tierFilter, setTierFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const canOperateBilling = hasRole(user, "ADMIN", "OWNER", "OPERATOR");
  const canUpdateStatus = hasRole(user, "ADMIN", "OWNER", "TEKNISI");
  const canSeeFinance = hasRole(user, "ADMIN", "OWNER", "OPERATOR");

  const sortedTypes = useMemo(() => sortComputerTypes(computerTypes), [computerTypes]);

  const activeSessionByComputerId = useMemo(() => {
    const map = new Map();
    for (const s of sessions) {
      if (s.status === "AKTIF" && s.computer?.id) {
        map.set(String(s.computer.id), s);
      }
    }
    return map;
  }, [sessions]);

  const availableCount = computers.filter((c) => c.status === "TERSEDIA").length;
  const activeSessions = sessions.filter((s) => s.status === "AKTIF");
  const unpaidTransactions = transactions.filter((t) => t.status === "BELUM_BAYAR");
  const unpaidTotal = unpaidTransactions.reduce(
    (sum, t) =>
      sum +
      Math.max(
        0,
        Number(t.totalPaid || 0) -
          (t.payments || []).reduce((pSum, p) => pSum + Number(p.amount || 0), 0)
      ),
    0
  );
  const paidRevenue = transactions
    .filter((t) => t.status === "LUNAS")
    .reduce((sum, t) => sum + Number(t.totalPaid || 0), 0);

  const tierSummary = useMemo(() => {
    return sortedTypes.map((t) => {
      const list = computers.filter((c) => String(c.type?.id) === String(t.id));
      const free = list.filter((c) => c.status === "TERSEDIA").length;
      const inUse = list.filter((c) => c.status === "DIGUNAKAN").length;
      return { ...t, total: list.length, free, inUse };
    });
  }, [sortedTypes, computers]);

  const filteredComputers = useMemo(() => {
    return computers.filter((c) => {
      const tierName = (c.type?.name || "").toUpperCase();
      if (tierFilter !== "ALL" && tierName !== tierFilter) return false;
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      return true;
    });
  }, [computers, tierFilter, statusFilter]);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Unit Komputer Tersedia"
          value={`${availableCount} / ${computers.length}`}
          subtitle={tierSummary
            .map((t) => `${t.name}: ${t.free}/${t.total}`)
            .join(" · ")}
          icon={<MonitorIcon className="h-5 w-5" />}
          accent="emerald"
        />
        <StatCard
          title="Sesi Aktif Berjalan"
          value={activeSessions.length}
          subtitle={
            activeSessions.length > 0
              ? `Estimasi berjalan ${formatCurrency(
                  activeSessions.reduce((s, item) => s + estimateSessionCost(item, nowMs), 0)
                )}`
              : "Belum ada PC sedang digunakan"
          }
          icon={<ClockIcon className="h-5 w-5" />}
          accent="cyan"
        />
        {canSeeFinance ? (
          <>
            <StatCard
              title="Tagihan Belum Lunas"
              value={unpaidTransactions.length}
              subtitle={`Outstanding ${formatCurrency(unpaidTotal)}`}
              icon={<WalletIcon className="h-5 w-5" />}
              accent="amber"
            />
            <StatCard
              title="Total Pendapatan Lunas"
              value={formatCurrency(paidRevenue)}
              subtitle={`${transactions.filter((t) => t.status === "LUNAS").length} transaksi selesai`}
              icon={<WalletIcon className="h-5 w-5" />}
              accent="violet"
            />
          </>
        ) : (
          <>
            <StatCard
              title="Unit Maintenance"
              value={computers.filter((c) => c.status === "MAINTENANCE").length}
              subtitle="Perlu pengecekan teknisi"
              icon={<MonitorIcon className="h-5 w-5" />}
              accent="amber"
            />
            <StatCard
              title="Unit Offline"
              value={computers.filter((c) => c.status === "OFFLINE").length}
              subtitle="Sedang tidak beroperasi"
              icon={<MonitorIcon className="h-5 w-5" />}
              accent="violet"
            />
          </>
        )}
      </div>

      {/* Zona Tier Summary Strip */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {tierSummary.map((tier) => {
          const style = getTierStyle(tier.name);
          const selected = tierFilter === tier.name.toUpperCase();
          return (
            <button
              key={tier.id}
              type="button"
              onClick={() =>
                setTierFilter((prev) =>
                  prev === tier.name.toUpperCase() ? "ALL" : tier.name.toUpperCase()
                )
              }
              className={`rounded-2xl border bg-gradient-to-br ${style.glow} bg-slate-900/75 p-4 text-left transition hover:border-white/25 ${
                selected ? "ring-2 ring-cyan-400/70 border-cyan-400/50" : style.border
              }`}
            >
              <div className="flex items-center justify-between">
                <TierBadge tierName={tier.name} />
                <span className="font-mono-num text-xs text-slate-400">
                  {tier.free} tersedia · {tier.inUse} aktif
                </span>
              </div>
              <p className="mt-2 line-clamp-1 text-xs text-slate-400">
                {tier.description || `Area komputer kelas ${tier.name}`}
              </p>
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 mr-1">
            Kelas PC:
          </span>
          {["ALL", ...sortedTypes.map((t) => t.name.toUpperCase())].map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => setTierFilter(tier)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                tierFilter === tier
                  ? "bg-cyan-500 text-slate-950"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              {tier === "ALL" ? "Semua Kelas" : tier}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 mr-1">
            Status:
          </span>
          {["ALL", "TERSEDIA", "DIGUNAKAN", "MAINTENANCE", "OFFLINE"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === st
                  ? "bg-slate-100 text-slate-950"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              {st === "ALL" ? "Semua" : st}
            </button>
          ))}
        </div>
      </div>

      {/* Computer Floor Grid */}
      {filteredComputers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-10 text-center text-sm text-slate-400">
          Tidak ada komputer yang cocok dengan filter saat ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredComputers.map((pc) => {
            const tierName = (pc.type?.name || "REGULER").toUpperCase();
            const tierStyle = getTierStyle(tierName);
            const activeSession = activeSessionByComputerId.get(String(pc.id));
            const remaining = activeSession
              ? formatRemainingHMS(
                  activeSession.startTime,
                  activeSession.packageDurationSnapshot,
                  nowMs
                )
              : null;

            return (
              <div
                key={pc.id}
                className={`flex flex-col justify-between rounded-2xl border bg-gradient-to-b ${tierStyle.glow} bg-slate-900/90 p-5 transition hover:border-slate-600 ${
                  pc.status === "DIGUNAKAN"
                    ? "border-cyan-500/40 shadow-lg shadow-cyan-950/30"
                    : tierStyle.border
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-mono-num text-lg font-bold text-white">
                          {pc.code}
                        </h3>
                        <TierBadge tierName={tierName} />
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                        {pc.specifications || "Spesifikasi belum diisi"}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${
                        COMPUTER_STATUS_STYLES[pc.status] || COMPUTER_STATUS_STYLES.OFFLINE
                      }`}
                    >
                      {pc.status}
                    </span>
                  </div>

                  {/* Active session info */}
                  {activeSession && (
                    <div className="mt-4 rounded-xl border border-cyan-500/25 bg-slate-950/75 p-3.5 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">Pelanggan</span>
                        <span className="font-semibold text-white">
                          {activeSession.customer?.name || "Tamu Walk-In"}
                          {activeSession.customer?.memberCode
                            ? ` (${activeSession.customer.memberCode})`
                            : ""}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">Tarif / Paket</span>
                        <span className="font-medium text-cyan-300">
                          {activeSession.package?.name ||
                            `${activeSession.tariffTypeSnapshot} (${formatCurrency(
                              activeSession.priceSnapshot
                            )}/jam)`}
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-t border-slate-800 pt-2">
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-slate-500">
                            {remaining ? "Sisa Paket" : "Durasi Berjalan"}
                          </p>
                          <p
                            className={`font-mono-num text-base font-bold ${
                              remaining?.overdue ? "text-rose-400" : "text-cyan-300"
                            }`}
                          >
                            {remaining
                              ? remaining.overdue
                                ? `Lewat ${remaining.text}`
                                : remaining.text
                              : formatElapsedHMS(activeSession.startTime, nowMs)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[11px] uppercase tracking-wider text-slate-500">
                            Estimasi Biaya
                          </p>
                          <p className="font-mono-num text-base font-bold text-emerald-300">
                            {formatCurrency(estimateSessionCost(activeSession, nowMs))}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-3">
                  {pc.status === "TERSEDIA" && canOperateBilling && (
                    <button
                      type="button"
                      onClick={() => onOpenStartSession(pc)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-cyan-500 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-cyan-400"
                    >
                      <PlayIcon className="h-3.5 w-3.5" />
                      Mulai Billing
                    </button>
                  )}

                  {pc.status === "DIGUNAKAN" && activeSession && canOperateBilling && (
                    <>
                      <button
                        type="button"
                        onClick={() => onStopSession(activeSession)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-rose-500"
                      >
                        <StopIcon className="h-3.5 w-3.5" />
                        Stop &amp; Tagih
                      </button>
                      <button
                        type="button"
                        onClick={() => onCancelSession(activeSession)}
                        className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-slate-700"
                      >
                        Batalkan
                      </button>
                    </>
                  )}

                  {pc.status !== "DIGUNAKAN" && canUpdateStatus && (
                    <select
                      aria-label={`Ubah status ${pc.code}`}
                      value={pc.status}
                      onChange={(e) => onQuickComputerStatus(pc, e.target.value)}
                      className="rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs font-medium text-slate-200 focus:border-cyan-500 focus:outline-none"
                    >
                      <option value="TERSEDIA">TERSEDIA</option>
                      <option value="MAINTENANCE">MAINTENANCE</option>
                      <option value="OFFLINE">OFFLINE</option>
                    </select>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pending Payments Quick Bar */}
      {canSeeFinance && unpaidTransactions.length > 0 && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-950/20 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-bold text-amber-200">
                Tagihan Menunggu Pembayaran ({unpaidTransactions.length})
              </h4>
              <p className="text-xs text-amber-300/80">
                Sesi yang sudah dihentikan dan siap dibayar di kasir.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {unpaidTransactions.slice(0, 4).map((trx) => (
                <button
                  key={trx.id}
                  type="button"
                  onClick={() => onOpenPaymentModal(trx)}
                  className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-slate-900/90 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
                >
                  <Badge variant="BELUM_BAYAR">
                    {trx.session?.computer?.code || trx.invoiceNumber}
                  </Badge>
                  <span className="font-mono-num">
                    {formatCurrency(trx.totalPaid)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
