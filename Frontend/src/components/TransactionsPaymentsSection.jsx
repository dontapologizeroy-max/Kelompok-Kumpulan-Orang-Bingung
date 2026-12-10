import { useMemo, useState } from "react";
import {
  formatCurrency,
  formatDateTime,
  formatDurationMinutes,
} from "../utils/format";
import { ReceiptIcon, WalletIcon } from "./Icons";
import { Badge, Modal, TierBadge } from "./UiPrimitives";

function PaymentForm({ onClose, transaction, remaining, paidAlready, onSubmit, busy }) {
  const [paymentMethod, setPaymentMethod] = useState("TUNAI");
  const [amount, setAmount] = useState(String(remaining));
  const [amountReceived, setAmountReceived] = useState(String(remaining));
  const [formError, setFormError] = useState("");

  const numericAmount = Number(amount || 0);
  const numericReceived =
    paymentMethod === "TUNAI" ? Number(amountReceived || 0) : numericAmount;
  const change =
    paymentMethod === "TUNAI"
      ? Math.max(0, Math.round((numericReceived - numericAmount) * 100) / 100)
      : 0;

  const handleMethodChange = (nextMethod) => {
    setPaymentMethod(nextMethod);
    if (nextMethod !== "TUNAI") {
      setAmountReceived(amount);
    }
  };

  const handleAmountChange = (val) => {
    setAmount(val);
    if (paymentMethod !== "TUNAI") {
      setAmountReceived(val);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setFormError("Jumlah pembayaran harus lebih besar dari 0.");
      return;
    }
    if (numericAmount > remaining + 0.001) {
      setFormError("Jumlah pembayaran melebihi sisa tagihan.");
      return;
    }
    if (paymentMethod === "TUNAI" && numericReceived < numericAmount) {
      setFormError("Uang tunai yang diterima tidak boleh kurang dari jumlah bayar.");
      return;
    }

    try {
      await onSubmit({
        transactionId: transaction.id,
        paymentMethod,
        amount: numericAmount,
        amountReceived: paymentMethod === "TUNAI" ? numericReceived : numericAmount,
      });
      onClose();
    } catch (err) {
      setFormError(err.message || "Gagal memproses pembayaran.");
    }
  };

  return (
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-3.5 py-2.5 text-xs text-rose-200">
            {formError}
          </div>
        )}

        <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-400">Komputer</span>
            <span className="font-semibold text-white">
              {transaction.session?.computer?.code}{" "}
              {transaction.session?.computer?.type?.name
                ? `(${transaction.session.computer.type.name})`
                : ""}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Pelanggan</span>
            <span className="text-slate-200">
              {transaction.session?.customer?.name || "Tamu Walk-In"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Total Tagihan</span>
            <span className="font-mono-num font-bold text-white">
              {formatCurrency(transaction.totalPaid)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Sudah Dibayar</span>
            <span className="font-mono-num text-emerald-300">
              {formatCurrency(paidAlready)}
            </span>
          </div>
          <div className="flex justify-between border-t border-slate-800 pt-2 text-sm">
            <span className="font-semibold text-amber-300">Sisa Tagihan</span>
            <span className="font-mono-num font-bold text-amber-300">
              {formatCurrency(remaining)}
            </span>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
            Metode Pembayaran
          </label>
          <div className="grid grid-cols-3 gap-2">
            {["TUNAI", "QRIS", "TRANSFER"].map((method) => (
              <button
                key={method}
                type="button"
                onClick={() => handleMethodChange(method)}
                className={`rounded-xl border py-2.5 text-xs font-bold transition ${
                  paymentMethod === method
                    ? "border-cyan-500 bg-cyan-500/20 text-cyan-200"
                    : "border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800"
                }`}
              >
                {method}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Jumlah Dibayar (Rp)
            </label>
            <button
              type="button"
              onClick={() => handleAmountChange(String(remaining))}
              className="text-xs font-semibold text-cyan-400 hover:text-cyan-300"
            >
              Bayar Penuh ({formatCurrency(remaining)})
            </button>
          </div>
          <input
            type="number"
            min="1"
            step="any"
            value={amount}
            onChange={(e) => handleAmountChange(e.target.value)}
            required
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono-num text-sm text-white focus:border-cyan-500 focus:outline-none"
          />
        </div>

        {paymentMethod === "TUNAI" && (
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Uang Diterima (Rp)
            </label>
            <input
              type="number"
              min="0"
              step="any"
              value={amountReceived}
              onChange={(e) => setAmountReceived(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono-num text-sm text-white focus:border-cyan-500 focus:outline-none"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {[remaining, 10000, 20000, 50000, 100000].map((preset, idx) => (
                <button
                  key={`${preset}-${idx}`}
                  type="button"
                  onClick={() => setAmountReceived(String(preset))}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
                >
                  {idx === 0 ? "Uang Pas" : formatCurrency(preset)}
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-950/25 px-3.5 py-2.5 text-sm">
              <span className="text-emerald-200">Kembalian</span>
              <span className="font-mono-num font-bold text-emerald-300">
                {formatCurrency(change)}
              </span>
            </div>
          </div>
        )}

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
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
          >
            <WalletIcon className="h-4 w-4" />
            {busy ? "Menyimpan..." : "Konfirmasi Bayar"}
          </button>
        </div>
      </form>
  );
}

export function PaymentModal({ open, onClose, transaction, onSubmit, busy }) {
  const paidAlready = useMemo(
    () =>
      (transaction?.payments || []).reduce(
        (sum, p) => sum + Number(p.amount || 0),
        0
      ),
    [transaction]
  );

  const remaining = useMemo(
    () =>
      Math.max(
        0,
        Math.round((Number(transaction?.totalPaid || 0) - paidAlready) * 100) / 100
      ),
    [transaction, paidAlready]
  );

  if (!transaction) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Proses Pembayaran Kasir"
      subtitle={`Invoice ${transaction.invoiceNumber}`}
    >
      {open && (
        <PaymentForm
          key={`${transaction.id}-${remaining}`}
          onClose={onClose}
          transaction={transaction}
          remaining={remaining}
          paidAlready={paidAlready}
          onSubmit={onSubmit}
          busy={busy}
        />
      )}
    </Modal>
  );
}

export function ReceiptModal({ open, onClose, transaction }) {
  if (!transaction) return null;
  const paidSum = (transaction.payments || []).reduce(
    (sum, p) => sum + Number(p.amount || 0),
    0
  );
  const remaining = Math.max(0, Number(transaction.totalPaid || 0) - paidSum);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Struk Transaksi Warnet"
      subtitle={transaction.invoiceNumber}
      maxWidth="max-w-md"
    >
      <div className="space-y-4 text-sm">
        <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 font-mono-num text-xs space-y-2.5">
          <div className="text-center border-b border-dashed border-slate-700 pb-3">
            <p className="text-sm font-bold text-white">XDY WARNET &amp; BILLING</p>
            <p className="text-slate-400">{transaction.invoiceNumber}</p>
            <p className="text-slate-500">{formatDateTime(transaction.transactionDate)}</p>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Komputer</span>
            <span className="text-white">
              {transaction.session?.computer?.code} ({transaction.session?.computer?.type?.name || "REGULER"})
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Pelanggan</span>
            <span className="text-white">
              {transaction.session?.customer?.name || "Tamu Walk-In"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Durasi</span>
            <span className="text-white">
              {formatDurationMinutes(transaction.session?.durationMinutes)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Operator</span>
            <span className="text-white">{transaction.operator?.fullName || "-"}</span>
          </div>
          <div className="border-t border-dashed border-slate-700 pt-2.5 space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-400">Subtotal</span>
              <span className="text-white">{formatCurrency(transaction.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Diskon</span>
              <span className="text-white">{formatCurrency(transaction.discount)}</span>
            </div>
            <div className="flex justify-between text-sm font-bold">
              <span className="text-cyan-300">Total Tagihan</span>
              <span className="text-cyan-300">{formatCurrency(transaction.totalPaid)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Terbayar</span>
              <span className="text-emerald-300">{formatCurrency(paidSum)}</span>
            </div>
            {remaining > 0 && (
              <div className="flex justify-between">
                <span className="text-amber-300">Sisa</span>
                <span className="text-amber-300">{formatCurrency(remaining)}</span>
              </div>
            )}
          </div>
          {transaction.payments?.length > 0 && (
            <div className="border-t border-dashed border-slate-700 pt-2.5 space-y-1">
              <p className="text-slate-400 font-semibold">Rincian Pembayaran:</p>
              {transaction.payments.map((p) => (
                <div key={p.id} className="flex justify-between text-slate-300">
                  <span>{p.paymentMethod}</span>
                  <span>
                    {formatCurrency(p.amount)}
                    {p.changeAmount > 0 ? ` (Kembali ${formatCurrency(p.changeAmount)})` : ""}
                  </span>
                </div>
              ))}
            </div>
          )}
          <div className="border-t border-dashed border-slate-700 pt-3 text-center">
            <Badge variant={transaction.status}>{transaction.status}</Badge>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            Cetak
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400"
          >
            Tutup
          </button>
        </div>
      </div>
    </Modal>
  );
}

export default function TransactionsPaymentsSection({
  transactions,
  payments,
  onOpenPaymentModal,
}) {
  const [subTab, setSubTab] = useState("TRANSACTIONS");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [receiptTarget, setReceiptTarget] = useState(null);

  const filteredTransactions = useMemo(() => {
    const term = search.trim().toLowerCase();
    return transactions.filter((t) => {
      if (statusFilter !== "ALL" && t.status !== statusFilter) return false;
      if (term) {
        const hay = [
          t.invoiceNumber,
          t.session?.computer?.code,
          t.session?.customer?.name,
          t.operator?.fullName,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [transactions, statusFilter, search]);

  const filteredPayments = useMemo(() => {
    const term = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (!term) return true;
      const hay = [
        p.transaction?.invoiceNumber,
        p.paymentMethod,
        p.operator?.fullName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(term);
    });
  }, [payments, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Transaksi &amp; Pembayaran Kasir</h2>
          <p className="text-xs text-slate-400">
            Kelola invoice sesi selesai, pembayaran tunai/QRIS/transfer, dan riwayat pembayaran.
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-slate-800 bg-slate-900 p-1">
          <button
            type="button"
            onClick={() => setSubTab("TRANSACTIONS")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              subTab === "TRANSACTIONS"
                ? "bg-cyan-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            Invoice ({transactions.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("PAYMENTS")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              subTab === "PAYMENTS"
                ? "bg-cyan-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
          >
            Riwayat Pembayaran ({payments.length})
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nomor invoice, kode PC, pelanggan, atau kasir..."
          className="min-w-[220px] flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
        />
        {subTab === "TRANSACTIONS" && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-200 focus:border-cyan-500 focus:outline-none"
          >
            <option value="ALL">Semua Status</option>
            <option value="BELUM_BAYAR">BELUM_BAYAR</option>
            <option value="LUNAS">LUNAS</option>
            <option value="DIBATALKAN">DIBATALKAN</option>
          </select>
        )}
      </div>

      {subTab === "TRANSACTIONS" ? (
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 bg-slate-950/70 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3.5">Invoice</th>
                  <th className="px-4 py-3.5">PC &amp; Pelanggan</th>
                  <th className="px-4 py-3.5">Durasi</th>
                  <th className="px-4 py-3.5">Total / Terbayar</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                      Belum ada transaksi.
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((trx) => {
                    const paidSum = (trx.payments || []).reduce(
                      (sum, p) => sum + Number(p.amount || 0),
                      0
                    );
                    const remaining = Math.max(0, Number(trx.totalPaid || 0) - paidSum);
                    return (
                      <tr key={trx.id} className="hover:bg-slate-800/30">
                        <td className="px-4 py-3.5">
                          <p className="font-mono-num font-bold text-white">
                            {trx.invoiceNumber}
                          </p>
                          <p className="text-xs text-slate-400">
                            {formatDateTime(trx.transactionDate)}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-num font-semibold text-slate-100">
                              {trx.session?.computer?.code || "-"}
                            </span>
                            {trx.session?.computer?.type?.name && (
                              <TierBadge tierName={trx.session.computer.type.name} />
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {trx.session?.customer?.name || "Tamu Walk-In"}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-300">
                          {formatDurationMinutes(trx.session?.durationMinutes)}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-mono-num font-bold text-white">
                            {formatCurrency(trx.totalPaid)}
                          </p>
                          <p className="font-mono-num text-xs text-slate-400">
                            Bayar: {formatCurrency(paidSum)}
                            {remaining > 0 ? ` · Sisa: ${formatCurrency(remaining)}` : ""}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge variant={trx.status}>{trx.status}</Badge>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setReceiptTarget(trx)}
                              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                            >
                              <ReceiptIcon className="h-3.5 w-3.5" />
                              Struk
                            </button>
                            {trx.status === "BELUM_BAYAR" && (
                              <button
                                type="button"
                                onClick={() => onOpenPaymentModal(trx)}
                                className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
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
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 bg-slate-950/70 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3.5">Tanggal Bayar</th>
                  <th className="px-4 py-3.5">Invoice</th>
                  <th className="px-4 py-3.5">Metode</th>
                  <th className="px-4 py-3.5">Jumlah</th>
                  <th className="px-4 py-3.5">Diterima / Kembali</th>
                  <th className="px-4 py-3.5">Kasir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredPayments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                      Belum ada riwayat pembayaran.
                    </td>
                  </tr>
                ) : (
                  filteredPayments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-800/30">
                      <td className="px-4 py-3.5 text-xs text-slate-300">
                        {formatDateTime(p.paymentDate)}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-mono-num font-bold text-white">
                          {p.transaction?.invoiceNumber || "-"}
                        </p>
                        {p.transaction?.status && (
                          <Badge variant={p.transaction.status} className="mt-1">
                            {p.transaction.status}
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant={p.paymentMethod}>{p.paymentMethod}</Badge>
                      </td>
                      <td className="px-4 py-3.5 font-mono-num font-bold text-emerald-300">
                        {formatCurrency(p.amount)}
                      </td>
                      <td className="px-4 py-3.5 font-mono-num text-xs text-slate-300">
                        Terima: {formatCurrency(p.amountReceived)} · Kembali:{" "}
                        {formatCurrency(p.changeAmount)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-300">
                        {p.operator?.fullName || "-"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ReceiptModal
        open={Boolean(receiptTarget)}
        onClose={() => setReceiptTarget(null)}
        transaction={receiptTarget}
      />
    </div>
  );
}
