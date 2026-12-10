import { useMemo, useState } from "react";
import { formatDateTime, hasRole } from "../utils/format";
import { EditIcon, PlusIcon, TrashIcon } from "./Icons";
import { Badge, ConfirmDialog, Modal } from "./UiPrimitives";

export default function CustomersSection({
  user,
  customers,
  onCreateCustomer,
  onUpdateCustomer,
  onDeleteCustomer,
  busy,
}) {
  const canEdit = hasRole(user, "ADMIN", "OWNER", "OPERATOR");
  const canDelete = hasRole(user, "ADMIN", "OWNER");

  const [search, setSearch] = useState("");
  const [memberFilter, setMemberFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    memberCode: "",
    isMember: true,
  });
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (memberFilter === "MEMBER" && !c.isMember) return false;
      if (memberFilter === "GUEST" && c.isMember) return false;
      if (term) {
        const hay = `${c.name} ${c.phone || ""} ${c.memberCode || ""}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [customers, search, memberFilter]);

  const openCreate = () => {
    setEditing(null);
    const nextNum = String(customers.filter((c) => c.memberCode).length + 1).padStart(3, "0");
    setForm({
      name: "",
      phone: "",
      memberCode: `MBR-${nextNum}`,
      isMember: true,
    });
    setFormError("");
    setModalOpen(true);
  };

  const openEdit = (customer) => {
    setEditing(customer);
    setForm({
      name: customer.name,
      phone: customer.phone || "",
      memberCode: customer.memberCode || "",
      isMember: Boolean(customer.isMember),
    });
    setFormError("");
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim() || null,
        memberCode: form.isMember ? form.memberCode.trim() || null : null,
        isMember: Boolean(form.isMember),
      };
      if (editing) {
        await onUpdateCustomer(editing.id, payload);
      } else {
        await onCreateCustomer(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err.message || "Gagal menyimpan data pelanggan.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Pelanggan &amp; Member Warnet</h2>
          <p className="text-xs text-slate-400">
            Kelola data member terdaftar maupun tamu reguler warnet.
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-400"
          >
            <PlusIcon className="h-4 w-4" />
            Tambah Pelanggan
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama, nomor telepon, atau kode member..."
          className="min-w-[220px] flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
        />
        <select
          value={memberFilter}
          onChange={(e) => setMemberFilter(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 focus:border-cyan-500 focus:outline-none"
        >
          <option value="ALL">Semua Pelanggan</option>
          <option value="MEMBER">Member</option>
          <option value="GUEST">Non-Member</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-950/70 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3.5">Nama Pelanggan</th>
                <th className="px-4 py-3.5">Kode Member</th>
                <th className="px-4 py-3.5">No. Telepon</th>
                <th className="px-4 py-3.5">Tipe</th>
                <th className="px-4 py-3.5">Terdaftar</th>
                {(canEdit || canDelete) && <th className="px-4 py-3.5 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                    Belum ada data pelanggan.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-800/30">
                    <td className="px-4 py-3.5 font-semibold text-white">{c.name}</td>
                    <td className="px-4 py-3.5 font-mono-num text-xs text-cyan-300">
                      {c.memberCode || "-"}
                    </td>
                    <td className="px-4 py-3.5 font-mono-num text-xs text-slate-300">
                      {c.phone || "-"}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant={c.isMember ? "AKTIF" : "NONAKTIF"}>
                        {c.isMember ? "MEMBER" : "NON-MEMBER"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-400">
                      {formatDateTime(c.createdAt)}
                    </td>
                    {(canEdit || canDelete) && (
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => openEdit(c)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
                            >
                              <EditIcon className="h-3.5 w-3.5" />
                              Edit
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(c)}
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Pelanggan: ${editing.name}` : "Tambah Pelanggan Baru"}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-3.5 py-2.5 text-xs text-rose-200">
              {formError}
            </div>
          )}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Nama Lengkap
            </label>
            <input
              type="text"
              maxLength={100}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              No. Telepon (Opsional)
            </label>
            <input
              type="text"
              maxLength={20}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="0812xxxxxxxx"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
            />
          </div>
          <label className="flex items-center gap-2.5 text-sm text-slate-200">
            <input
              type="checkbox"
              checked={form.isMember}
              onChange={(e) => setForm({ ...form, isMember: e.target.checked })}
              className="h-4 w-4 rounded border-slate-700 bg-slate-950 text-cyan-500"
            />
            Daftarkan sebagai Member
          </label>
          {form.isMember && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Kode Member
              </label>
              <input
                type="text"
                maxLength={30}
                value={form.memberCode}
                onChange={(e) => setForm({ ...form, memberCode: e.target.value })}
                placeholder="MBR-001"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
              />
            </div>
          )}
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
              {busy ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Pelanggan"
        message={`Hapus pelanggan "${deleteTarget?.name}"?`}
        confirmLabel="Hapus"
        danger
        busy={busy}
        onConfirm={async () => {
          await onDeleteCustomer(deleteTarget.id);
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
