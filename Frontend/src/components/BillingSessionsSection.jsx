import { useMemo, useState } from "react";
import {
  estimateSessionCost,
  formatCurrency,
  formatDateTime,
  formatDurationMinutes,
  formatElapsedHMS,
  formatRemainingHMS,
  getTierStyle,
  hasRole,
} from "../utils/format";
import { PlayIcon, PlusIcon, StopIcon, WalletIcon } from "./Icons";
import { Badge, Modal, TierBadge } from "./UiPrimitives";

function StartSessionForm({
  onClose,
  availableComputers,
  packages,
  customers,
  initialComputer,
  onSubmit,
  busy,
}) {
  const initialChosen =
    initialComputer && initialComputer.status === "TERSEDIA"
      ? initialComputer
      : availableComputers[0] || null;
  const initialTierName = (initialChosen?.type?.name || "REGULER").toUpperCase();
  const initialMatchingPkgs = packages.filter(
    (p) => p.status === "AKTIF" && String(p.type?.id) === String(initialChosen?.type?.id)
  );

  const [computerId, setComputerId] = useState(
    initialChosen ? String(initialChosen.id) : ""
  );
  const [billingMode, setBillingMode] = useState(
    initialMatchingPkgs.length > 0 ? "PAKET" : "OPEN"
  );
  const [packageId, setPackageId] = useState(
    initialMatchingPkgs[0] ? String(initialMatchingPkgs[0].id) : ""
  );
  const [tariffTypeSnapshot, setTariffTypeSnapshot] = useState("PER_JAM");
  const [priceSnapshot, setPriceSnapshot] = useState(
    String(getTierStyle(initialTierName).defaultHourly)
  );
  const [customerId, setCustomerId] = useState("");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState("");

  const selectedComputer = useMemo(
    () => availableComputers.find((c) => String(c.id) === String(computerId)) || null,
    [availableComputers, computerId]
  );

  const matchingPackages = useMemo(() => {
    if (!selectedComputer) return [];
    return packages.filter(
      (p) =>
        p.status === "AKTIF" &&
        String(p.type?.id) === String(selectedComputer.type?.id)
    );
  }, [packages, selectedComputer]);

  const handleComputerChange = (nextId) => {
    setComputerId(nextId);
    const pc = availableComputers.find((c) => String(c.id) === String(nextId));
    const tierName = (pc?.type?.name || "REGULER").toUpperCase();
    setPriceSnapshot(String(getTierStyle(tierName).defaultHourly));
    const pkgs = packages.filter(
      (p) => p.status === "AKTIF" && String(p.type?.id) === String(pc?.type?.id)
    );
    setPackageId(pkgs[0] ? String(pkgs[0].id) : "");
    if (pkgs.length === 0 && billingMode === "PAKET") {
      setBillingMode("OPEN");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!computerId) {
      setFormError("Pilih unit komputer yang tersedia.");
      return;
    }

    const input = {
      computerId,
      customerId: customerId || null,
      notes: notes.trim() || null,
    };

    if (billingMode === "PAKET") {
      if (!packageId) {
        setFormError("Pilih paket billing aktif untuk kelas komputer ini.");
        return;
      }
      input.packageId = packageId;
    } else {
      const parsedPrice = Number(priceSnapshot);
      if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
        setFormError("Tarif per jam harus lebih besar dari 0.");
        return;
      }
      if (!tariffTypeSnapshot.trim()) {
        setFormError("Jenis tarif harus diisi.");
        return;
      }
      input.tariffTypeSnapshot = tariffTypeSnapshot.trim().toUpperCase();
      input.priceSnapshot = parsedPrice;
    }

    try {
      await onSubmit(input);
      onClose();
    } catch (err) {
      setFormError(err.message || "Gagal memulai sesi.");
    }
  };

  return (
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-3.5 py-2.5 text-xs text-rose-200">
            {formError}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
            Unit Komputer Tersedia
          </label>
          <select
            value={computerId}
            onChange={(e) => handleComputerChange(e.target.value)}
            required
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
          >
            {availableComputers.length === 0 ? (
              <option value="">Tidak ada PC tersedia</option>
            ) : (
              availableComputers.map((pc) => (
                <option key={pc.id} value={pc.id}>
                  [{pc.type?.name || "REGULER"}] {pc.code} — {pc.specifications || "Standar"}
                </option>
              ))
            )}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
            Mode Billing
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setBillingMode("PAKET")}
              disabled={matchingPackages.length === 0}
              className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                billingMode === "PAKET"
                  ? "border-cyan-500 bg-cyan-500/20 text-cyan-200"
                  : "border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800 disabled:opacity-40"
              }`}
            >
              Paket Waktu ({matchingPackages.length})
            </button>
            <button
              type="button"
              onClick={() => setBillingMode("OPEN")}
              className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                billingMode === "OPEN"
                  ? "border-cyan-500 bg-cyan-500/20 text-cyan-200"
                  : "border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800"
              }`}
            >
              Open Billing (Per Jam)
            </button>
          </div>
        </div>

        {billingMode === "PAKET" ? (
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Pilih Paket ({selectedComputer?.type?.name || "-"})
            </label>
            <select
              value={packageId}
              onChange={(e) => setPackageId(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
            >
              {matchingPackages.map((pkg) => (
                <option key={pkg.id} value={pkg.id}>
                  {pkg.name} — {formatDurationMinutes(pkg.durationMinutes)} ({formatCurrency(pkg.price)})
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Jenis Tarif
              </label>
              <input
                type="text"
                maxLength={20}
                value={tariffTypeSnapshot}
                onChange={(e) => setTariffTypeSnapshot(e.target.value)}
                placeholder="PER_JAM"
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Tarif per Jam (Rp)
              </label>
              <input
                type="number"
                min="100"
                step="100"
                value={priceSnapshot}
                onChange={(e) => setPriceSnapshot(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
            Pelanggan / Member (Opsional)
          </label>
          <select
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
          >
            <option value="">-- Tamu Walk-In (Tanpa Akun) --</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} {c.memberCode ? `(${c.memberCode})` : c.isMember ? "(Member)" : "(Non-Member)"}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
            Catatan Sesi (Opsional)
          </label>
          <input
            type="text"
            maxLength={255}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contoh: Headset tambahan / bayar di akhir"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={busy || availableComputers.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
          >
            <PlayIcon className="h-4 w-4" />
            {busy ? "Memulai..." : "Mulai Sesi"}
          </button>
        </div>
      </form>
  );
}

export function StartSessionModal({
  open,
  onClose,
  computers,
  packages,
  customers,
  initialComputer,
  onSubmit,
  busy,
}) {
  const availableComputers = useMemo(
    () => computers.filter((c) => c.status === "TERSEDIA"),
    [computers]
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Mulai Sesi Billing PC"
      subtitle="Pilih komputer (REGULER / VIP / VVIP), paket atau open billing, dan pelanggan."
    >
      {open && (
        <StartSessionForm
          key={initialComputer?.id || "default"}
          onClose={onClose}
          availableComputers={availableComputers}
          packages={packages}
          customers={customers}
          initialComputer={initialComputer}
          onSubmit={onSubmit}
          busy={busy}
        />
      )}
    </Modal>
  );
}

export default function BillingSessionsSection({
  user,
  sessions,
  transactions,
  nowMs,
  onOpenStartSession,
  onStopSession,
  onCancelSession,
  onOpenPaymentModal,
}) {
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [tierFilter, setTierFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const canOperate = hasRole(user, "ADMIN", "OWNER", "OPERATOR");

  const transactionMap = useMemo(() => {
    const map = new Map();
    for (const t of transactions) {
      map.set(String(t.id), t);
    }
    return map;
  }, [transactions]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return sessions.filter((s) => {
      if (statusFilter !== "ALL" && s.status !== statusFilter) return false;
      const tierName = (s.computer?.type?.name || "").toUpperCase();
      if (tierFilter !== "ALL" && tierName !== tierFilter) return false;
      if (term) {
        const hay = [
          s.computer?.code,
          s.customer?.name,
          s.customer?.memberCode,
          s.package?.name,
          s.operator?.fullName,
          s.transaction?.invoiceNumber,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [sessions, statusFilter, tierFilter, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Sesi Billing Komputer</h2>
          <p className="text-xs text-slate-400">
            Pantau timer berjalan, hentikan sesi untuk membuat invoice, atau kelola riwayat sesi.
          </p>
        </div>
        {canOperate && (
          <button
            type="button"
            onClick={() => onOpenStartSession(null)}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-400"
          >
            <PlusIcon className="h-4 w-4" />
            Mulai Sesi Baru
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari kode PC, pelanggan, paket, invoice..."
          className="min-w-[220px] flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
        />
        <select
          value={tierFilter}
          onChange={(e) => setTierFilter(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 focus:border-cyan-500 focus:outline-none"
        >
          <option value="ALL">Semua Kelas</option>
          <option value="REGULER">REGULER</option>
          <option value="VIP">VIP</option>
          <option value="VVIP">VVIP</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 focus:border-cyan-500 focus:outline-none"
        >
          <option value="ALL">Semua Status</option>
          <option value="AKTIF">AKTIF</option>
          <option value="SELESAI">SELESAI</option>
          <option value="DIBATALKAN">DIBATALKAN</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-950/70 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3.5">Unit PC</th>
                <th className="px-4 py-3.5">Pelanggan</th>
                <th className="px-4 py-3.5">Tarif / Paket</th>
                <th className="px-4 py-3.5">Waktu &amp; Durasi</th>
                <th className="px-4 py-3.5">Biaya</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    Belum ada data sesi billing.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => {
                  const isActive = s.status === "AKTIF";
                  const remaining = isActive
                    ? formatRemainingHMS(s.startTime, s.packageDurationSnapshot, nowMs)
                    : null;
                  const fullTrx = s.transaction?.id
                    ? transactionMap.get(String(s.transaction.id)) || s.transaction
                    : null;
                  const cost = estimateSessionCost(s, nowMs);

                  return (
                    <tr key={s.id} className="hover:bg-slate-800/30">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num font-bold text-white">
                            {s.computer?.code}
                          </span>
                          <TierBadge tierName={s.computer?.type?.name} />
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Op: {s.operator?.fullName || "-"}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-slate-200">
                          {s.customer?.name || "Tamu Walk-In"}
                        </p>
                        {s.customer?.memberCode && (
                          <p className="font-mono-num text-xs text-cyan-400">
                            {s.customer.memberCode}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-slate-200">
                          {s.package?.name || s.tariffTypeSnapshot}
                        </p>
                        <p className="text-xs text-slate-400">
                          {s.packageDurationSnapshot > 0
                            ? `Paket ${formatDurationMinutes(s.packageDurationSnapshot)} · ${formatCurrency(s.priceSnapshot)}`
                            : `Open Billing · ${formatCurrency(s.priceSnapshot)}/jam`}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-xs text-slate-400">
                          Mulai: {formatDateTime(s.startTime)}
                        </p>
                        {isActive ? (
                          <p
                            className={`mt-0.5 font-mono-num text-xs font-bold ${
                              remaining?.overdue ? "text-rose-400" : "text-cyan-300"
                            }`}
                          >
                            {remaining
                              ? remaining.overdue
                                ? `Lewat ${remaining.text}`
                                : `Sisa ${remaining.text}`
                              : `Berjalan ${formatElapsedHMS(s.startTime, nowMs)}`}
                          </p>
                        ) : (
                          <p className="mt-0.5 text-xs text-slate-300">
                            Durasi: {formatDurationMinutes(s.durationMinutes)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-mono-num font-bold text-white">
                          {formatCurrency(cost)}
                        </p>
                        {fullTrx && (
                          <p className="font-mono-num text-[11px] text-slate-400">
                            {fullTrx.invoiceNumber}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col items-start gap-1">
                          <Badge variant={s.status}>{s.status}</Badge>
                          {fullTrx && <Badge variant={fullTrx.status}>{fullTrx.status}</Badge>}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {isActive && canOperate && (
                            <>
                              <button
                                type="button"
                                onClick={() => onStopSession(s)}
                                className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-500"
                              >
                                <StopIcon className="h-3.5 w-3.5" />
                                Stop
                              </button>
                              <button
                                type="button"
                                onClick={() => onCancelSession(s)}
                                className="rounded-xl border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-700"
                              >
                                Batal
                              </button>
                            </>
                          )}
                          {!isActive && fullTrx && fullTrx.status === "BELUM_BAYAR" && canOperate && (
                            <button
                              type="button"
                              onClick={() => onOpenPaymentModal(fullTrx)}
                              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                            >
                              <WalletIcon className="h-3.5 w-3.5" />
                              Bayar
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
