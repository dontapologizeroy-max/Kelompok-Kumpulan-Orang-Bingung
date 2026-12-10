import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ACTIVITY_LOGS,
  ApiError,
  CANCEL_SESSION,
  CORE_DATA,
  CREATE_COMPUTER,
  CREATE_COMPUTER_TYPE,
  CREATE_CUSTOMER,
  CREATE_PACKAGE,
  CREATE_PAYMENT,
  CREATE_USER,
  DELETE_COMPUTER,
  DELETE_COMPUTER_TYPE,
  DELETE_CUSTOMER,
  DELETE_PACKAGE,
  FINANCIAL_DATA,
  LOGIN,
  ME,
  SET_USER_STATUS,
  START_SESSION,
  STOP_SESSION,
  UPDATE_COMPUTER,
  UPDATE_COMPUTER_TYPE,
  UPDATE_CUSTOMER,
  UPDATE_PACKAGE,
  USERS_DATA,
  request,
} from "./api";
import BillingSessionsSection, {
  StartSessionModal,
} from "./components/BillingSessionsSection";
import ComputersAndTypesSection from "./components/ComputersAndTypesSection";
import CustomersSection from "./components/CustomersSection";
import FloorMapSection from "./components/FloorMapSection";
import {
  ActivityIcon,
  ClockIcon,
  LayoutGridIcon,
  LogOutIcon,
  MonitorIcon,
  PackageIcon,
  RefreshIcon,
  ShieldIcon,
  UsersIcon,
  WalletIcon,
} from "./components/Icons";
import PackagesSection from "./components/PackagesSection";
import TransactionsPaymentsSection, {
  PaymentModal,
} from "./components/TransactionsPaymentsSection";
import { Badge, ConfirmDialog, ToastBanner } from "./components/UiPrimitives";
import {
  ActivityLogsSection,
  UsersSection,
} from "./components/UsersAndLogsSection";
import { formatCurrency, hasRole } from "./utils/format";

const TOKEN_STORAGE_KEY = "xdy_billing_token";

function LoginScreen({ onLogin, loading }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await onLogin(username.trim(), password);
    } catch (err) {
      setError(err.message || "Gagal masuk. Periksa username dan password.");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-950/40 via-slate-950 to-slate-950 p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900/90 p-8 shadow-2xl backdrop-blur">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-500/30 bg-cyan-500/15 text-cyan-300">
            <MonitorIcon className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            XDY Warnet &amp; Billing
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Masuk dengan akun staff (Admin, Operator, Teknisi, Owner)
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-4 py-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="login-username"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
            >
              Username
            </label>
            <input
              id="login-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Masukkan username staff"
              required
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 pr-20 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 hover:text-cyan-300"
              >
                {showPassword ? "Sembunyi" : "Lihat"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full rounded-xl bg-cyan-500 py-3 text-sm font-bold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
          >
            {loading ? "Memverifikasi..." : "Masuk ke Sistem"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || "");
  const [user, setUser] = useState(null);
  const [bootLoading, setBootLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));
  const [loginLoading, setLoginLoading] = useState(false);

  const [activeTab, setActiveTab] = useState("dashboard");
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Core state from GraphQL
  const [roles, setRoles] = useState([]);
  const [computerTypes, setComputerTypes] = useState([]);
  const [computers, setComputers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [packages, setPackages] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [payments, setPayments] = useState([]);
  const [users, setUsers] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [logLimit, setLogLimit] = useState(100);

  const [refreshing, setRefreshing] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [toast, setToast] = useState(null);

  // Modals
  const [startSessionState, setStartSessionState] = useState({
    open: false,
    computer: null,
  });
  const [paymentModalTrx, setPaymentModalTrx] = useState(null);
  const [stopConfirmSession, setStopConfirmSession] = useState(null);
  const [cancelConfirmSession, setCancelConfirmSession] = useState(null);
  const [cancelReason, setCancelReason] = useState("");

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  // 1-second timer tick for live session clocks
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const logout = useCallback((message) => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken("");
    setUser(null);
    setBootLoading(false);
    setRoles([]);
    setComputerTypes([]);
    setComputers([]);
    setCustomers([]);
    setPackages([]);
    setSessions([]);
    setTransactions([]);
    setPayments([]);
    setUsers([]);
    setActivityLogs([]);
    setActiveTab("dashboard");
    if (message) {
      showToast(message, "error");
    }
  }, [showToast]);

  const loadAllData = useCallback(
    async (activeToken, activeUser, customLogLimit = logLimit) => {
      if (!activeToken || !activeUser) return;
      setRefreshing(true);
      try {
        const corePromise = request(CORE_DATA, {}, activeToken);
        const financePromise = hasRole(activeUser, "ADMIN", "OWNER", "OPERATOR")
          ? request(FINANCIAL_DATA, {}, activeToken)
          : Promise.resolve({ transactions: [], payments: [] });
        const adminPromise = hasRole(activeUser, "ADMIN", "OWNER")
          ? Promise.all([
              request(USERS_DATA, {}, activeToken),
              request(ACTIVITY_LOGS, { limit: customLogLimit }, activeToken),
            ])
          : Promise.resolve([{ users: [] }, { activityLogs: [] }]);

        const [core, finance, [usersRes, logsRes]] = await Promise.all([
          corePromise,
          financePromise,
          adminPromise,
        ]);

        setRoles(core.roles || []);
        setComputerTypes(core.computerTypes || []);
        setComputers(core.computers || []);
        setCustomers(core.customers || []);
        setPackages(core.packages || []);
        setSessions(core.sessions || []);
        setTransactions(finance.transactions || []);
        setPayments(finance.payments || []);
        setUsers(usersRes.users || []);
        setActivityLogs(logsRes.activityLogs || []);
      } catch (err) {
        if (err instanceof ApiError && err.code === "UNAUTHENTICATED") {
          logout("Sesi login Anda berakhir. Silakan login kembali.");
        } else {
          showToast(err.message || "Gagal memuat data dari backend.", "error");
        }
      } finally {
        setRefreshing(false);
      }
    },
    [logLimit, logout, showToast]
  );

  // Restore session on mount when a stored token exists
  useEffect(() => {
    if (!token || user) {
      return undefined;
    }
    let cancelled = false;
    (async () => {
      try {
        const data = await request(ME, {}, token);
        if (cancelled) return;
        if (!data.me) {
          logout();
        } else {
          setUser(data.me);
          await loadAllData(token, data.me);
        }
      } catch (err) {
        if (!cancelled) {
          logout(err.message);
        }
      } finally {
        if (!cancelled) setBootLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, user, logout, loadAllData]);

  const handleLogin = async (username, password) => {
    setLoginLoading(true);
    try {
      const data = await request(LOGIN, { username, password });
      const { token: newToken, user: loggedUser } = data.loginStaff;
      localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
      setToken(newToken);
      setUser(loggedUser);
      await loadAllData(newToken, loggedUser);
      showToast(`Selamat datang, ${loggedUser.fullName}!`);
    } finally {
      setLoginLoading(false);
    }
  };

  const runMutation = async (query, variables, successMessage) => {
    setActionBusy(true);
    try {
      const result = await request(query, variables, token);
      await loadAllData(token, user);
      if (successMessage) showToast(successMessage);
      return result;
    } catch (err) {
      if (err instanceof ApiError && err.code === "UNAUTHENTICATED") {
        logout("Sesi login Anda berakhir. Silakan login kembali.");
      } else {
        showToast(err.message || "Terjadi kesalahan saat memproses permintaan.", "error");
      }
      throw err;
    } finally {
      setActionBusy(false);
    }
  };

  // Mutation handlers
  const handleStartSession = (input) =>
    runMutation(START_SESSION, { input }, "Sesi komputer berhasil dimulai.");

  const handleConfirmStopSession = async () => {
    if (!stopConfirmSession) return;
    const res = await runMutation(
      STOP_SESSION,
      { id: stopConfirmSession.id },
      "Sesi dihentikan dan invoice berhasil dibuat."
    );
    setStopConfirmSession(null);
    const createdTrxId = res?.stopSession?.transaction?.id;
    if (createdTrxId) {
      const financeData = await request(FINANCIAL_DATA, {}, token);
      const found = (financeData.transactions || []).find(
        (t) => String(t.id) === String(createdTrxId)
      );
      if (found && found.status === "BELUM_BAYAR") {
        setPaymentModalTrx(found);
      }
    }
  };

  const handleConfirmCancelSession = async () => {
    if (!cancelConfirmSession) return;
    await runMutation(
      CANCEL_SESSION,
      { id: cancelConfirmSession.id, reason: cancelReason.trim() || null },
      "Sesi aktif dibatalkan dan PC kembali tersedia."
    );
    setCancelConfirmSession(null);
    setCancelReason("");
  };

  const handleCreatePayment = (input) =>
    runMutation(CREATE_PAYMENT, { input }, "Pembayaran berhasil dicatat.");

  const handleQuickComputerStatus = (pc, nextStatus) =>
    runMutation(
      UPDATE_COMPUTER,
      {
        id: pc.id,
        input: {
          typeId: pc.type.id,
          code: pc.code,
          specifications: pc.specifications,
          status: nextStatus,
        },
      },
      `Status ${pc.code} diubah menjadi ${nextStatus}.`
    );

  const navItems = useMemo(() => {
    if (!user) return [];
    const activeCount = sessions.filter((s) => s.status === "AKTIF").length;
    const unpaidCount = transactions.filter((t) => t.status === "BELUM_BAYAR").length;
    const items = [
      { id: "dashboard", label: "Floor & Monitoring", icon: LayoutGridIcon },
      { id: "sessions", label: "Sesi Billing", icon: ClockIcon, badge: activeCount || null },
    ];
    if (hasRole(user, "ADMIN", "OWNER", "OPERATOR")) {
      items.push({
        id: "transactions",
        label: "Kasir & Invoice",
        icon: WalletIcon,
        badge: unpaidCount || null,
        badgeTone: "amber",
      });
    }
    items.push(
      { id: "computers", label: "Komputer & Kelas", icon: MonitorIcon },
      { id: "packages", label: "Paket & Tarif", icon: PackageIcon },
      { id: "customers", label: "Pelanggan & Member", icon: UsersIcon }
    );
    if (hasRole(user, "ADMIN", "OWNER")) {
      items.push(
        { id: "users", label: "Manajemen Staff", icon: ShieldIcon },
        { id: "logs", label: "Log Aktivitas", icon: ActivityIcon }
      );
    }
    return items;
  }, [user, sessions, transactions]);

  if (bootLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">
        <div className="text-center space-y-2">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-cyan-500 border-t-transparent" />
          <p className="text-sm">Memuat sistem billing warnet...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LoginScreen onLogin={handleLogin} loading={loginLoading} />
        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100 lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full shrink-0 border-b border-slate-800 bg-slate-900/75 lg:w-68 lg:border-b-0 lg:border-r">
        <div className="flex h-full flex-col justify-between p-4">
          <div className="space-y-6">
            <div className="flex items-center gap-3 px-2 pt-1">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/15 text-cyan-300">
                <MonitorIcon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-extrabold tracking-tight text-white">
                  XDY BILLING
                </p>
                <p className="text-[11px] text-slate-400">REGULER · VIP · VVIP</p>
              </div>
            </div>

            <nav className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                      active
                        ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30"
                        : "text-slate-300 border border-transparent hover:bg-slate-800/70 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge != null && (
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono-num text-[11px] font-bold ${
                          item.badgeTone === "amber"
                            ? "bg-amber-500/20 text-amber-300"
                            : "bg-cyan-500/20 text-cyan-300"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Staff Profile Card */}
          <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-950/80 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-white">{user.fullName}</p>
                <p className="truncate font-mono-num text-xs text-slate-400">
                  @{user.username}
                </p>
              </div>
              <Badge variant={user.role?.name}>{user.role?.name}</Badge>
            </div>
            <button
              type="button"
              onClick={() => logout()}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900 py-2 text-xs font-semibold text-slate-300 transition hover:border-rose-500/40 hover:bg-rose-950/40 hover:text-rose-200"
            >
              <LogOutIcon className="h-3.5 w-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-950/85 px-6 py-4 backdrop-blur">
          <div>
            <h1 className="text-lg font-bold text-white">
              {navItems.find((n) => n.id === activeTab)?.label || "Dashboard"}
            </h1>
            <p className="text-xs text-slate-400">
              Sistem Informasi Manajemen &amp; Billing Warnet
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => loadAllData(token, user)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 disabled:opacity-50"
            >
              <RefreshIcon className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              Sinkronkan
            </button>
          </div>
        </header>

        <main className="flex-1 p-6">
          {activeTab === "dashboard" && (
            <FloorMapSection
              user={user}
              computerTypes={computerTypes}
              computers={computers}
              sessions={sessions}
              transactions={transactions}
              nowMs={nowMs}
              onOpenStartSession={(pc) => setStartSessionState({ open: true, computer: pc })}
              onStopSession={(session) => setStopConfirmSession(session)}
              onCancelSession={(session) => {
                setCancelReason("");
                setCancelConfirmSession(session);
              }}
              onQuickComputerStatus={handleQuickComputerStatus}
              onOpenPaymentModal={(trx) => setPaymentModalTrx(trx)}
            />
          )}

          {activeTab === "sessions" && (
            <BillingSessionsSection
              user={user}
              sessions={sessions}
              transactions={transactions}
              nowMs={nowMs}
              onOpenStartSession={(pc) => setStartSessionState({ open: true, computer: pc })}
              onStopSession={(session) => setStopConfirmSession(session)}
              onCancelSession={(session) => {
                setCancelReason("");
                setCancelConfirmSession(session);
              }}
              onOpenPaymentModal={(trx) => setPaymentModalTrx(trx)}
            />
          )}

          {activeTab === "transactions" && hasRole(user, "ADMIN", "OWNER", "OPERATOR") && (
            <TransactionsPaymentsSection
              transactions={transactions}
              payments={payments}
              onOpenPaymentModal={(trx) => setPaymentModalTrx(trx)}
            />
          )}

          {activeTab === "computers" && (
            <ComputersAndTypesSection
              user={user}
              computerTypes={computerTypes}
              computers={computers}
              onCreateType={(input) =>
                runMutation(CREATE_COMPUTER_TYPE, { input }, "Kelas komputer berhasil ditambahkan.")
              }
              onUpdateType={(id, input) =>
                runMutation(UPDATE_COMPUTER_TYPE, { id, input }, "Kelas komputer berhasil diperbarui.")
              }
              onDeleteType={(id) =>
                runMutation(DELETE_COMPUTER_TYPE, { id }, "Kelas komputer berhasil dihapus.")
              }
              onCreateComputer={(input) =>
                runMutation(CREATE_COMPUTER, { input }, "Unit komputer berhasil ditambahkan.")
              }
              onUpdateComputer={(id, input) =>
                runMutation(UPDATE_COMPUTER, { id, input }, "Unit komputer berhasil diperbarui.")
              }
              onDeleteComputer={(id) =>
                runMutation(DELETE_COMPUTER, { id }, "Unit komputer berhasil dihapus.")
              }
              busy={actionBusy}
            />
          )}

          {activeTab === "packages" && (
            <PackagesSection
              user={user}
              computerTypes={computerTypes}
              packages={packages}
              onCreatePackage={(input) =>
                runMutation(CREATE_PACKAGE, { input }, "Paket billing berhasil ditambahkan.")
              }
              onUpdatePackage={(id, input) =>
                runMutation(UPDATE_PACKAGE, { id, input }, "Paket billing berhasil diperbarui.")
              }
              onDeletePackage={(id) =>
                runMutation(DELETE_PACKAGE, { id }, "Paket billing berhasil dihapus.")
              }
              busy={actionBusy}
            />
          )}

          {activeTab === "customers" && (
            <CustomersSection
              user={user}
              customers={customers}
              onCreateCustomer={(input) =>
                runMutation(CREATE_CUSTOMER, { input }, "Pelanggan berhasil ditambahkan.")
              }
              onUpdateCustomer={(id, input) =>
                runMutation(UPDATE_CUSTOMER, { id, input }, "Data pelanggan berhasil diperbarui.")
              }
              onDeleteCustomer={(id) =>
                runMutation(DELETE_CUSTOMER, { id }, "Pelanggan berhasil dihapus.")
              }
              busy={actionBusy}
            />
          )}

          {activeTab === "users" && hasRole(user, "ADMIN", "OWNER") && (
            <UsersSection
              currentUser={user}
              roles={roles}
              users={users}
              onCreateUser={(input) =>
                runMutation(CREATE_USER, { input }, "Akun staff baru berhasil dibuat.")
              }
              onSetUserStatus={(id, status) =>
                runMutation(SET_USER_STATUS, { id, status }, `Status staff diubah menjadi ${status}.`)
              }
              busy={actionBusy}
            />
          )}

          {activeTab === "logs" && hasRole(user, "ADMIN", "OWNER") && (
            <ActivityLogsSection
              logs={activityLogs}
              logLimit={logLimit}
              onChangeLimit={(nextLimit) => {
                setLogLimit(nextLimit);
                loadAllData(token, user, nextLimit);
              }}
              onRefresh={() => loadAllData(token, user, logLimit)}
              loading={refreshing}
            />
          )}
        </main>
      </div>

      {/* Start Session Modal */}
      <StartSessionModal
        open={startSessionState.open}
        onClose={() => setStartSessionState({ open: false, computer: null })}
        computers={computers}
        packages={packages}
        customers={customers}
        initialComputer={startSessionState.computer}
        onSubmit={handleStartSession}
        busy={actionBusy}
      />

      {/* Payment Modal */}
      <PaymentModal
        open={Boolean(paymentModalTrx)}
        onClose={() => setPaymentModalTrx(null)}
        transaction={paymentModalTrx}
        onSubmit={handleCreatePayment}
        busy={actionBusy}
      />

      {/* Stop Session Confirmation */}
      <ConfirmDialog
        open={Boolean(stopConfirmSession)}
        title="Hentikan Sesi & Buat Invoice"
        message={
          stopConfirmSession
            ? `Hentikan sesi pada ${stopConfirmSession.computer?.code} (${
                stopConfirmSession.customer?.name || "Tamu Walk-In"
              })? Sistem akan menghitung tagihan akhir dan membebaskan PC.`
            : ""
        }
        confirmLabel="Stop & Buat Tagihan"
        danger
        busy={actionBusy}
        onConfirm={handleConfirmStopSession}
        onCancel={() => setStopConfirmSession(null)}
      >
        {stopConfirmSession && (
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-400">Tarif Snapshot</span>
              <span className="font-mono-num text-white">
                {formatCurrency(stopConfirmSession.priceSnapshot)}
                {stopConfirmSession.packageDurationSnapshot > 0 ? " (Paket)" : "/jam"}
              </span>
            </div>
          </div>
        )}
      </ConfirmDialog>

      {/* Cancel Session Confirmation */}
      <ConfirmDialog
        open={Boolean(cancelConfirmSession)}
        title="Batalkan Sesi Aktif"
        message={
          cancelConfirmSession
            ? `Batalkan sesi pada ${cancelConfirmSession.computer?.code}? Sesi tidak akan menghasilkan invoice dan komputer kembali TERSEDIA.`
            : ""
        }
        confirmLabel="Ya, Batalkan Sesi"
        danger
        busy={actionBusy}
        onConfirm={handleConfirmCancelSession}
        onCancel={() => {
          setCancelConfirmSession(null);
          setCancelReason("");
        }}
      >
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">
            Alasan Pembatalan (Opsional)
          </label>
          <input
            type="text"
            maxLength={200}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Contoh: Salah pilih unit PC"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
          />
        </div>
      </ConfirmDialog>

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
