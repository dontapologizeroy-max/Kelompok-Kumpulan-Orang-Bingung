import { useMemo, useState } from "react";
import { formatDateTime } from "../utils/format";
import { PlusIcon, RefreshIcon } from "./Icons";
import { Badge, Modal } from "./UiPrimitives";

export function UsersSection({
  currentUser,
  roles,
  users,
  onCreateUser,
  onSetUserStatus,
  busy,
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    roleId: "",
    fullName: "",
    username: "",
    password: "",
  });
  const [formError, setFormError] = useState("");

  const openCreate = () => {
    setForm({
      roleId: roles.find((r) => r.name === "OPERATOR")?.id || roles[0]?.id || "",
      fullName: "",
      username: "",
      password: "",
    });
    setFormError("");
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    if (form.password.length < 8) {
      setFormError("Password minimal harus 8 karakter.");
      return;
    }
    try {
      await onCreateUser({
        roleId: form.roleId,
        fullName: form.fullName.trim(),
        username: form.username.trim(),
        password: form.password,
      });
      setModalOpen(false);
    } catch (err) {
      setFormError(err.message || "Gagal membuat akun staff.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Manajemen Staff &amp; Role</h2>
          <p className="text-xs text-slate-400">
            Kelola akun ADMIN, OPERATOR, TEKNISI, dan OWNER yang terhubung ke tabel roles.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-400"
        >
          <PlusIcon className="h-4 w-4" />
          Tambah Staff
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-950/70 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3.5">Nama Lengkap</th>
                <th className="px-4 py-3.5">Username</th>
                <th className="px-4 py-3.5">Role</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Dibuat</th>
                <th className="px-4 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {users.map((u) => {
                const isSelf = String(u.id) === String(currentUser?.id);
                const nextStatus = u.status === "AKTIF" ? "NONAKTIF" : "AKTIF";
                return (
                  <tr key={u.id} className="hover:bg-slate-800/30">
                    <td className="px-4 py-3.5 font-semibold text-white">
                      {u.fullName}
                      {isSelf && (
                        <span className="ml-2 text-xs font-normal text-cyan-400">(Anda)</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-mono-num text-xs text-slate-300">
                      @{u.username}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant={u.role?.name}>{u.role?.name}</Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant={u.status}>{u.status}</Badge>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-400">
                      {formatDateTime(u.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        disabled={busy || isSelf}
                        onClick={() => onSetUserStatus(u.id, nextStatus)}
                        className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 disabled:opacity-40"
                      >
                        {u.status === "AKTIF" ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Tambah Akun Staff Baru"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-3.5 py-2.5 text-xs text-rose-200">
              {formError}
            </div>
          )}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Role Staff
            </label>
            <select
              value={form.roleId}
              onChange={(e) => setForm({ ...form, roleId: e.target.value })}
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} — {r.description}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Nama Lengkap
            </label>
            <input
              type="text"
              maxLength={100}
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Username
            </label>
            <input
              type="text"
              maxLength={50}
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Password (min. 8 karakter)
            </label>
            <input
              type="password"
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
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
              {busy ? "Menyimpan..." : "Buat Akun"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function ActivityLogsSection({ logs, logLimit, onChangeLimit, onRefresh, loading }) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return logs;
    return logs.filter((log) =>
      [
        log.activity,
        log.referenceTable,
        log.referenceId,
        log.description,
        log.user?.fullName,
        log.user?.username,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [logs, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Log Aktivitas Sistem</h2>
          <p className="text-xs text-slate-400">
            Audit trail seluruh perubahan data oleh staff (tercatat di tabel activity_logs).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={logLimit}
            onChange={(e) => onChangeLimit(Number(e.target.value))}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200"
          >
            <option value={50}>50 Terbaru</option>
            <option value={100}>100 Terbaru</option>
            <option value={250}>250 Terbaru</option>
            <option value={500}>500 Terbaru</option>
          </select>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-50"
          >
            <RefreshIcon className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Muat Ulang
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter aktivitas, tabel referensi, deskripsi, atau nama staff..."
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-950/70 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3.5">Waktu</th>
                <th className="px-4 py-3.5">Staff</th>
                <th className="px-4 py-3.5">Aktivitas</th>
                <th className="px-4 py-3.5">Referensi</th>
                <th className="px-4 py-3.5">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                    Belum ada log aktivitas.
                  </td>
                </tr>
              ) : (
                filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/30">
                    <td className="px-4 py-3 text-xs text-slate-400 whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-white">{log.user?.fullName || "-"}</p>
                      <p className="font-mono-num text-[11px] text-slate-400">
                        @{log.user?.username || "-"}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono-num text-xs font-semibold text-cyan-300">
                        {log.activity}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono-num text-xs text-slate-300">
                      {log.referenceTable ? `${log.referenceTable}#${log.referenceId}` : "-"}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300">
                      {log.description || "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
