import { useMemo, useState } from "react";
import {
  formatCurrency,
  formatDurationMinutes,
  hasRole,
  sortComputerTypes,
} from "../utils/format";
import { EditIcon, PlusIcon, TrashIcon } from "./Icons";
import { Badge, ConfirmDialog, Modal, TierBadge } from "./UiPrimitives";

export default function PackagesSection({
  user,
  computerTypes,
  packages,
  onCreatePackage,
  onUpdatePackage,
  onDeletePackage,
  busy,
}) {
  const canManage = hasRole(user, "ADMIN", "OWNER");
  const sortedTypes = useMemo(() => sortComputerTypes(computerTypes), [computerTypes]);

  const [tierFilter, setTierFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    typeId: "",
    name: "",
    tariffType: "PAKET",
    durationMinutes: "60",
    price: "",
    status: "AKTIF",
    description: "",
  });
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filtered = useMemo(() => {
    return packages.filter((pkg) => {
      const tierName = (pkg.type?.name || "").toUpperCase();
      if (tierFilter !== "ALL" && tierName !== tierFilter) return false;
      if (statusFilter !== "ALL" && pkg.status !== statusFilter) return false;
      return true;
    });
  }, [packages, tierFilter, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      typeId: sortedTypes[0]?.id ? String(sortedTypes[0].id) : "",
      name: "",
      tariffType: "PAKET",
      durationMinutes: "60",
      price: "10000",
      status: "AKTIF",
      description: "",
    });
    setFormError("");
    setModalOpen(true);
  };

  const openEdit = (pkg) => {
    setEditing(pkg);
    setForm({
      typeId: String(pkg.type?.id || sortedTypes[0]?.id || ""),
      name: pkg.name,
      tariffType: pkg.tariffType,
      durationMinutes: String(pkg.durationMinutes),
      price: String(pkg.price),
      status: pkg.status,
      description: pkg.description || "",
    });
    setFormError("");
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    const durationMinutes = Number.parseInt(form.durationMinutes, 10);
    const price = Number(form.price);
    if (!Number.isInteger(durationMinutes) || durationMinutes < 0) {
      setFormError("Durasi menit harus berupa bilangan bulat >= 0.");
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setFormError("Harga paket harus lebih besar dari 0.");
      return;
    }
    try {
      const payload = {
        typeId: form.typeId,
        name: form.name.trim(),
        tariffType: form.tariffType.trim().toUpperCase(),
        durationMinutes,
        price,
        status: form.status,
        description: form.description.trim() || null,
      };
      if (editing) {
        await onUpdatePackage(editing.id, payload);
      } else {
        await onCreatePackage(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err.message || "Gagal menyimpan paket billing.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Paket &amp; Tarif Billing</h2>
          <p className="text-xs text-slate-400">
            Atur paket waktu bermain khusus kelas REGULER, VIP, dan VVIP.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            disabled={sortedTypes.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
          >
            <PlusIcon className="h-4 w-4" />
            Tambah Paket
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex flex-wrap items-center gap-2">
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
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 focus:border-cyan-500 focus:outline-none"
        >
          <option value="ALL">Semua Status</option>
          <option value="AKTIF">AKTIF</option>
          <option value="NONAKTIF">NONAKTIF</option>
        </select>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-10 text-center text-sm text-slate-400">
          Belum ada paket billing untuk filter ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((pkg) => (
            <div
              key={pkg.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-5 transition hover:border-slate-700"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <TierBadge tierName={pkg.type?.name} />
                    <Badge variant={pkg.status}>{pkg.status}</Badge>
                  </div>
                  <span className="rounded-lg bg-slate-800 px-2 py-0.5 font-mono-num text-[11px] font-semibold text-slate-300">
                    {pkg.tariffType}
                  </span>
                </div>
                <h3 className="mt-3 text-lg font-bold text-white">{pkg.name}</h3>
                <p className="mt-1 text-xs text-slate-400">
                  {pkg.description || "Tanpa keterangan tambahan."}
                </p>
                <div className="mt-4 flex items-baseline justify-between border-t border-slate-800 pt-3">
                  <span className="font-mono-num text-xl font-bold text-emerald-300">
                    {formatCurrency(pkg.price)}
                  </span>
                  <span className="font-mono-num text-xs font-semibold text-cyan-300">
                    {pkg.durationMinutes > 0
                      ? formatDurationMinutes(pkg.durationMinutes)
                      : "Per Jam"}
                  </span>
                </div>
              </div>

              {canManage && (
                <div className="mt-4 flex justify-end gap-2 border-t border-slate-800/70 pt-3">
                  <button
                    type="button"
                    onClick={() => openEdit(pkg)}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
                  >
                    <EditIcon className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(pkg)}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-950/40 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-900/50"
                  >
                    <TrashIcon className="h-3.5 w-3.5" />
                    Hapus
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Paket: ${editing.name}` : "Tambah Paket Billing"}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-3.5 py-2.5 text-xs text-rose-200">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Kelas Komputer
              </label>
              <select
                value={form.typeId}
                onChange={(e) => setForm({ ...form, typeId: e.target.value })}
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
              >
                {sortedTypes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
              >
                <option value="AKTIF">AKTIF</option>
                <option value="NONAKTIF">NONAKTIF</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Nama Paket
            </label>
            <input
              type="text"
              maxLength={60}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Contoh: VIP 3 Jam Hemat"
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Jenis Tarif
              </label>
              <input
                type="text"
                maxLength={20}
                value={form.tariffType}
                onChange={(e) => setForm({ ...form, tariffType: e.target.value })}
                placeholder="PAKET / PAKET_MALAM"
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Durasi (Menit)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={form.durationMinutes}
                onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Harga (Rp)
              </label>
              <input
                type="number"
                min="100"
                step="100"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Deskripsi (Opsional)
            </label>
            <input
              type="text"
              maxLength={255}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Keterangan paket..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-200 hover:bg-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
            >
              {busy ? "Menyimpan..." : "Simpan Paket"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Paket Billing"
        message={`Hapus paket "${deleteTarget?.name}"? Sesi yang sudah pernah berjalan tetap aman karena menyimpan snapshot tarif.`}
        confirmLabel="Hapus"
        danger
        busy={busy}
        onConfirm={async () => {
          await onDeletePackage(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
