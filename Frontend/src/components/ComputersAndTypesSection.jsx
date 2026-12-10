import { useMemo, useState } from "react";
import {
  COMPUTER_STATUS_STYLES,
  hasRole,
  sortComputerTypes,
} from "../utils/format";
import { EditIcon, PlusIcon, TrashIcon } from "./Icons";
import { ConfirmDialog, Modal, TierBadge } from "./UiPrimitives";

export default function ComputersAndTypesSection({
  user,
  computerTypes,
  computers,
  onCreateType,
  onUpdateType,
  onDeleteType,
  onCreateComputer,
  onUpdateComputer,
  onDeleteComputer,
  busy,
}) {
  const canManageAll = hasRole(user, "ADMIN", "OWNER");
  const canEditComputer = hasRole(user, "ADMIN", "OWNER", "TEKNISI");
  const isTechnicianOnly = user?.role?.name === "TEKNISI";

  const sortedTypes = useMemo(() => sortComputerTypes(computerTypes), [computerTypes]);

  const [tierFilter, setTierFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  // Computer modal state
  const [pcModalOpen, setPcModalOpen] = useState(false);
  const [editingPc, setEditingPc] = useState(null);
  const [pcForm, setPcForm] = useState({
    typeId: "",
    code: "",
    specifications: "",
    status: "TERSEDIA",
  });
  const [pcError, setPcError] = useState("");

  // ComputerType modal state
  const [typeModalOpen, setTypeModalOpen] = useState(false);
  const [editingType, setEditingType] = useState(null);
  const [typeForm, setTypeForm] = useState({ name: "REGULER", description: "" });
  const [typeError, setTypeError] = useState("");

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filteredComputers = useMemo(() => {
    const term = search.trim().toLowerCase();
    return computers.filter((pc) => {
      const tierName = (pc.type?.name || "").toUpperCase();
      if (tierFilter !== "ALL" && tierName !== tierFilter) return false;
      if (term) {
        const hay = `${pc.code} ${pc.specifications || ""} ${tierName}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [computers, tierFilter, search]);

  const openCreatePc = () => {
    setEditingPc(null);
    setPcForm({
      typeId: sortedTypes[0]?.id ? String(sortedTypes[0].id) : "",
      code: "",
      specifications: "",
      status: "TERSEDIA",
    });
    setPcError("");
    setPcModalOpen(true);
  };

  const openEditPc = (pc) => {
    setEditingPc(pc);
    setPcForm({
      typeId: String(pc.type?.id || sortedTypes[0]?.id || ""),
      code: pc.code,
      specifications: pc.specifications || "",
      status: pc.status,
    });
    setPcError("");
    setPcModalOpen(true);
  };

  const submitPc = async (e) => {
    e.preventDefault();
    setPcError("");
    try {
      const payload = {
        typeId: pcForm.typeId,
        code: pcForm.code.trim().toUpperCase(),
        specifications: pcForm.specifications.trim() || null,
        status: pcForm.status,
      };
      if (editingPc) {
        await onUpdateComputer(editingPc.id, payload);
      } else {
        await onCreateComputer(payload);
      }
      setPcModalOpen(false);
    } catch (err) {
      setPcError(err.message || "Gagal menyimpan data komputer.");
    }
  };

  const openCreateType = () => {
    setEditingType(null);
    const existingNames = new Set(computerTypes.map((t) => t.name.toUpperCase()));
    const missing = ["REGULER", "VIP", "VVIP"].find((name) => !existingNames.has(name));
    setTypeForm({ name: missing || "REGULER", description: "" });
    setTypeError("");
    setTypeModalOpen(true);
  };

  const openEditType = (t) => {
    setEditingType(t);
    setTypeForm({ name: t.name.toUpperCase(), description: t.description || "" });
    setTypeError("");
    setTypeModalOpen(true);
  };

  const submitType = async (e) => {
    e.preventDefault();
    setTypeError("");
    try {
      const payload = {
        name: typeForm.name,
        description: typeForm.description.trim() || null,
      };
      if (editingType) {
        await onUpdateType(editingType.id, payload);
      } else {
        await onCreateType(payload);
      }
      setTypeModalOpen(false);
    } catch (err) {
      setTypeError(err.message || "Gagal menyimpan kelas komputer.");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.kind === "pc") {
      await onDeleteComputer(deleteTarget.item.id);
    } else {
      await onDeleteType(deleteTarget.item.id);
    }
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Computer Types (REGULER, VIP, VVIP) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-white">
              Kelas Area Komputer (REGULER · VIP · VVIP)
            </h2>
            <p className="text-xs text-slate-400">
              Setiap unit PC &amp; paket billing terhubung langsung ke tabel kelas komputer.
            </p>
          </div>
          {canManageAll && sortedTypes.length < 3 && (
            <button
              type="button"
              onClick={openCreateType}
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25"
            >
              <PlusIcon className="h-4 w-4" />
              Tambah Kelas PC
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {sortedTypes.map((t) => {
            const pcCount = computers.filter(
              (c) => String(c.type?.id) === String(t.id)
            ).length;
            return (
              <div
                key={t.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/80 p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <TierBadge tierName={t.name} />
                    <span className="font-mono-num text-xs text-slate-400">
                      {pcCount} unit PC
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                    {t.description || "Tidak ada deskripsi."}
                  </p>
                </div>
                {canManageAll && (
                  <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-800/70 pt-2.5">
                    <button
                      type="button"
                      onClick={() => openEditType(t)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
                    >
                      <EditIcon className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ kind: "type", item: t })}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-rose-400 hover:bg-rose-950/50"
                    >
                      <TrashIcon className="h-3.5 w-3.5" />
                      Hapus
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Computers Table */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-white">Daftar Unit Komputer</h3>
            <p className="text-xs text-slate-400">
              Kelola kode PC, kelas (REGULER / VIP / VVIP), spesifikasi, dan status unit.
            </p>
          </div>
          {canManageAll && (
            <button
              type="button"
              onClick={openCreatePc}
              disabled={sortedTypes.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
            >
              <PlusIcon className="h-4 w-4" />
              Tambah Unit PC
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode PC atau spesifikasi..."
            className="min-w-[200px] flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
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
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 bg-slate-950/70 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3.5">Kode PC</th>
                  <th className="px-4 py-3.5">Kelas</th>
                  <th className="px-4 py-3.5">Spesifikasi</th>
                  <th className="px-4 py-3.5">Status</th>
                  {canEditComputer && <th className="px-4 py-3.5 text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredComputers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                      Belum ada unit komputer.
                    </td>
                  </tr>
                ) : (
                  filteredComputers.map((pc) => (
                    <tr key={pc.id} className="hover:bg-slate-800/30">
                      <td className="px-4 py-3.5 font-mono-num font-bold text-white">
                        {pc.code}
                      </td>
                      <td className="px-4 py-3.5">
                        <TierBadge tierName={pc.type?.name} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-300">
                        {pc.specifications || "-"}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            COMPUTER_STATUS_STYLES[pc.status] || COMPUTER_STATUS_STYLES.OFFLINE
                          }`}
                        >
                          {pc.status}
                        </span>
                      </td>
                      {canEditComputer && (
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditPc(pc)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
                            >
                              <EditIcon className="h-3.5 w-3.5" />
                              Edit
                            </button>
                            {canManageAll && (
                              <button
                                type="button"
                                onClick={() => setDeleteTarget({ kind: "pc", item: pc })}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-950/40 px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-900/50"
                              >
                                <TrashIcon className="h-3.5 w-3.5" />
                                Hapus
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Add/Edit Computer Modal */}
      <Modal
        open={pcModalOpen}
        onClose={() => setPcModalOpen(false)}
        title={editingPc ? `Edit Komputer ${editingPc.code}` : "Tambah Unit Komputer"}
      >
        <form onSubmit={submitPc} className="space-y-4">
          {pcError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-3.5 py-2.5 text-xs text-rose-200">
              {pcError}
            </div>
          )}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Kelas Komputer
            </label>
            <select
              value={pcForm.typeId}
              disabled={isTechnicianOnly || editingPc?.status === "DIGUNAKAN"}
              onChange={(e) => setPcForm({ ...pcForm, typeId: e.target.value })}
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white disabled:opacity-50"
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
              Kode Komputer
            </label>
            <input
              type="text"
              maxLength={20}
              disabled={isTechnicianOnly}
              value={pcForm.code}
              onChange={(e) => setPcForm({ ...pcForm, code: e.target.value })}
              placeholder="Contoh: REG-05 / VIP-04 / VVIP-03"
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white disabled:opacity-50"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Spesifikasi
            </label>
            <textarea
              rows={3}
              value={pcForm.specifications}
              onChange={(e) => setPcForm({ ...pcForm, specifications: e.target.value })}
              placeholder="CPU, RAM, GPU, Monitor..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Status Unit
            </label>
            <select
              value={pcForm.status}
              disabled={editingPc?.status === "DIGUNAKAN"}
              onChange={(e) => setPcForm({ ...pcForm, status: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white disabled:opacity-50"
            >
              {editingPc?.status === "DIGUNAKAN" && (
                <option value="DIGUNAKAN">DIGUNAKAN</option>
              )}
              <option value="TERSEDIA">TERSEDIA</option>
              <option value="MAINTENANCE">MAINTENANCE</option>
              <option value="OFFLINE">OFFLINE</option>
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setPcModalOpen(false)}
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-200 hover:bg-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
            >
              {busy ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add/Edit ComputerType Modal */}
      <Modal
        open={typeModalOpen}
        onClose={() => setTypeModalOpen(false)}
        title={editingType ? `Edit Kelas ${editingType.name}` : "Tambah Kelas Komputer"}
      >
        <form onSubmit={submitType} className="space-y-4">
          {typeError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-3.5 py-2.5 text-xs text-rose-200">
              {typeError}
            </div>
          )}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Kelas Warnet
            </label>
            <select
              value={typeForm.name}
              onChange={(e) => setTypeForm({ ...typeForm, name: e.target.value })}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
            >
              <option value="REGULER">REGULER</option>
              <option value="VIP">VIP</option>
              <option value="VVIP">VVIP</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Deskripsi Kelas
            </label>
            <textarea
              rows={3}
              value={typeForm.description}
              onChange={(e) => setTypeForm({ ...typeForm, description: e.target.value })}
              placeholder="Fasilitas dan spesifikasi area ini..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setTypeModalOpen(false)}
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm text-slate-200 hover:bg-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
            >
              {busy ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Konfirmasi Hapus"
        message={
          deleteTarget?.kind === "pc"
            ? `Hapus unit komputer ${deleteTarget.item.code}? Unit dengan riwayat sesi tidak dapat dihapus.`
            : `Hapus kelas komputer ${deleteTarget?.item?.name}? Kelas yang masih digunakan komputer atau paket tidak dapat dihapus.`
        }
        confirmLabel="Hapus"
        danger
        busy={busy}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
