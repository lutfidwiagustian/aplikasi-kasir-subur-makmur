import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  ShoppingBag,
  Download,
  Printer,
  Calendar,
  Building2,
  Receipt,
  PackagePlus,
  Ban,
  ShieldAlert,
  Plus,
  Trash2,
  ReceiptText,
  X,
} from 'lucide-react';
import { formatDateShort, formatDateTime, formatRupiah } from '../utils/formatters';

const EXPENSE_CATEGORIES = [
  'Listrik & Air',
  'Gaji Karyawan',
  'Bensin & Transport',
  'Sewa Tempat',
  'Plastik & Kemasan',
  'Lain-lain',
];

export default function ReportsView({
  transactions,
  expenses = [],
  branches,
  activeBranch,
  onSelectReceipt,
  onAddExpense,
  onDeleteExpense,
  role,
}) {
  const [period, setPeriod] = useState('monthly'); // 'daily' | 'weekly' | 'monthly' | 'all' | 'custom'
  const [branchFilter, setBranchFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'sale' | 'purchase' | 'voided'
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [expCategory, setExpCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [expDescription, setExpDescription] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [expBranchId, setExpBranchId] = useState(activeBranch?.id || branches[0]?.id || 'pusat');

  const matchesFilter = (itemBranchId, isoDate) => {
    if (branchFilter !== 'all' && itemBranchId !== branchFilter) return false;
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const sevenDaysAgo = new Date(startOfToday.getTime() - 6 * 86400 * 1000);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const d = new Date(isoDate);

    if (period === 'daily') return d >= startOfToday;
    if (period === 'weekly') return d >= sevenDaysAgo;
    if (period === 'monthly') return d >= startOfMonth;
    if (period === 'custom') {
      if (startDate && d < new Date(startDate)) return false;
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        if (d > end) return false;
      }
    }
    return true;
  };

  const periodFilteredTx = useMemo(
    () =>
      transactions
        .filter((t) => matchesFilter(t.branchId, t.createdAt))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [transactions, branchFilter, period, startDate, endDate]
  );

  const periodFilteredExpenses = useMemo(
    () =>
      expenses
        .filter((e) => matchesFilter(e.branchId, e.date || e.createdAt))
        .sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt)),
    [expenses, branchFilter, period, startDate, endDate]
  );

  const filteredTx = useMemo(() => {
    return periodFilteredTx.filter((t) => {
      if (typeFilter === 'voided') return t.status === 'voided';
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      return true;
    });
  }, [periodFilteredTx, typeFilter]);

  const voidedLogs = useMemo(
    () =>
      periodFilteredTx
        .filter((t) => t.status === 'voided')
        .sort((a, b) => new Date(b.voidedAt || b.createdAt) - new Date(a.voidedAt || a.createdAt)),
    [periodFilteredTx]
  );

  const summary = useMemo(() => {
    const activeTx = periodFilteredTx.filter((t) => t.status !== 'voided');
    const sales = activeTx.filter((t) => t.type === 'sale');
    const purchases = activeTx.filter((t) => t.type === 'purchase');

    const totalOmzet = sales.reduce((s, t) => s + t.total, 0);
    const totalHpp = sales.reduce((s, t) => s + (t.totalModal || 0), 0);
    const grossProfit = totalOmzet - totalHpp;
    const marginPct = totalOmzet > 0 ? Math.round((grossProfit / totalOmzet) * 1000) / 10 : 0;
    const totalOperational = periodFilteredExpenses.reduce(
      (s, e) => s + (Number(e.amount) || 0),
      0
    );
    const netProfit = grossProfit - totalOperational;
    const netMarginPct = totalOmzet > 0 ? Math.round((netProfit / totalOmzet) * 1000) / 10 : 0;
    const totalKulaan = purchases.reduce((s, t) => s + t.total, 0);
    const netCashflow = totalOmzet - totalKulaan - totalOperational;

    return {
      salesCount: sales.length,
      purchaseCount: purchases.length,
      voidedCount: voidedLogs.length,
      expenseCount: periodFilteredExpenses.length,
      totalOmzet,
      totalHpp,
      grossProfit,
      marginPct,
      totalOperational,
      netProfit,
      netMarginPct,
      totalKulaan,
      netCashflow,
    };
  }, [periodFilteredTx, periodFilteredExpenses, voidedLogs]);

  const handleAddExpenseSubmit = (e) => {
    e.preventDefault();
    const numericAmount = Number(expAmount) || 0;
    if (numericAmount <= 0) return;
    const branchObj = branches.find((b) => b.id === expBranchId) || branches[0];
    const dateIso = expDate
      ? new Date(`${expDate}T12:00:00`).toISOString()
      : new Date().toISOString();

    onAddExpense?.({
      branchId: branchObj?.id || 'pusat',
      branchName: branchObj?.name || 'Subur Makmur Pusat',
      category: expCategory,
      description: expDescription.trim() || expCategory,
      amount: numericAmount,
      date: dateIso,
    });
    setExpDescription('');
    setExpAmount('');
    setExpenseModalOpen(false);
  };

  // Top selling products (hanya nota aktif, tidak termasuk VOID)
  const topProducts = useMemo(() => {
    const map = {};
    periodFilteredTx
      .filter((t) => t.status !== 'voided' && t.type === 'sale')
      .forEach((t) => {
        (t.items || []).forEach((item) => {
          if (!map[item.name]) {
            map[item.name] = { name: item.name, qty: 0, revenue: 0 };
          }
          map[item.name].qty += item.qty;
          map[item.name].revenue += item.subtotal;
        });
      });
    return Object.values(map)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [periodFilteredTx]);

  // Daily trend (hanya nota aktif, tidak termasuk VOID)
  const dailyChart = useMemo(() => {
    const groups = {};
    periodFilteredTx
      .filter((t) => t.status !== 'voided' && t.type === 'sale')
      .forEach((t) => {
        const d = new Date(t.createdAt);
        const key = d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
        groups[key] = (groups[key] || 0) + t.total;
      });
    const entries = Object.entries(groups).slice(0, 7).reverse();
    const maxVal = Math.max(...entries.map(([, v]) => v), 1);
    return entries.map(([label, value]) => ({
      label,
      value,
      pct: Math.max(8, Math.round((value / maxVal) * 100)),
    }));
  }, [periodFilteredTx]);

  const handleExportCsv = () => {
    const isOwner = role === 'owner';
    const header = [
      'No Nota',
      'Tanggal',
      'Status',
      'Jenis Nota',
      'Cabang',
      'Kasir',
      'Pelanggan/Supplier',
      'Metode Bayar',
      'Total',
      ...(isOwner ? ['Modal/HPP', 'Laba Kotor'] : []),
      'Alasan Void',
      'Dibatalkan Oleh',
    ];
    const rows = filteredTx.map((t) => {
      const isVoided = t.status === 'voided';
      return [
        t.invoiceNumber,
        formatDateTime(t.createdAt),
        isVoided ? 'VOID / BATAL' : 'SELESAI',
        t.type === 'purchase' ? 'Nota Kulaan' : 'Pembelian Biasa',
        t.branchName,
        t.cashierName,
        t.counterpartyName,
        t.paymentMethod,
        t.total,
        ...(isOwner
          ? [isVoided ? 0 : t.totalModal || 0, !isVoided && t.type === 'sale' ? t.total - (t.totalModal || 0) : 0]
          : []),
        t.voidReason || '',
        t.voidedBy || '',
      ];
    });
    const expenseRows = isOwner
      ? periodFilteredExpenses.map((e) => [
          e.id,
          formatDateShort(e.date || e.createdAt),
          'SELESAI',
          `Biaya Operasional (${e.category})`,
          e.branchName,
          e.createdBy || 'Owner',
          e.description || '-',
          'Kas Toko',
          -Number(e.amount || 0),
          0,
          -Number(e.amount || 0),
          '',
          '',
        ])
      : [];
    const csv = [header, ...rows, ...expenseRows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-subur-makmur-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Filter Bar */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'daily', label: 'Harian (Hari Ini)' },
            { id: 'weekly', label: 'Mingguan (7 Hari)' },
            { id: 'monthly', label: 'Bulanan' },
            { id: 'all', label: 'Semua' },
            { id: 'custom', label: 'Pilih Tanggal' },
          ].map((opt) => (
            <button
              key={opt.id}
              onClick={() => setPeriod(opt.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                period === opt.id
                  ? 'bg-agri-700 text-white shadow-sm'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {period === 'custom' && (
            <div className="flex items-center gap-1.5 text-xs">
              <Calendar className="w-4 h-4 text-gray-400" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-2 py-1.5 border border-gray-200 rounded-lg"
              />
              <span>-</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-2 py-1.5 border border-gray-200 rounded-lg"
              />
            </div>
          )}

          <div className="flex items-center gap-1.5 text-xs">
            <Building2 className="w-4 h-4 text-gray-400" />
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="px-2.5 py-1.5 border border-gray-200 rounded-xl font-semibold bg-white outline-none"
            >
              <option value="all">Semua Cabang</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleExportCsv}
            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold rounded-xl text-xs flex items-center gap-1.5 transition"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Ringkasan Rugi Laba */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between text-xs text-gray-500 font-semibold">
            <span>Total Omzet Penjualan</span>
            <TrendingUp className="w-4 h-4 text-agri-600" />
          </div>
          <p className="text-xl font-extrabold text-gray-900 mt-1.5">
            {formatRupiah(summary.totalOmzet)}
          </p>
          <p className="text-[11px] text-gray-500 mt-1">{summary.salesCount} Nota Pembelian Biasa</p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between text-xs text-gray-500 font-semibold">
            <span>Laba Kotor (Omzet - HPP)</span>
            <Wallet className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xl font-extrabold text-emerald-700 mt-1.5">
            {role === 'owner' ? formatRupiah(summary.grossProfit) : 'Khusus Owner'}
          </p>
          <p className="text-[11px] text-gray-500 mt-1">
            {role === 'owner'
              ? `HPP Modal: ${formatRupiah(summary.totalHpp)} (Margin ${summary.marginPct}%)`
              : 'Login sebagai Owner untuk melihat detail laba'}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between text-xs text-gray-500 font-semibold">
            <span>Biaya Operasional</span>
            {role === 'owner' ? (
              <button
                onClick={() => {
                  setExpBranchId(activeBranch?.id || branches[0]?.id || 'pusat');
                  setExpenseModalOpen(true);
                }}
                className="px-2 py-0.5 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg font-extrabold text-[11px] inline-flex items-center gap-1 border border-red-200"
              >
                <Plus className="w-3 h-3" /> Catat
              </button>
            ) : (
              <ReceiptText className="w-4 h-4 text-red-500" />
            )}
          </div>
          <p className="text-xl font-extrabold text-red-600 mt-1.5">
            {role === 'owner' ? formatRupiah(summary.totalOperational) : 'Khusus Owner'}
          </p>
          <p className="text-[11px] text-gray-500 mt-1">
            {role === 'owner'
              ? `${summary.expenseCount} catatan (listrik, gaji, bensin, dll)`
              : 'Khusus Owner'}
          </p>
        </div>

        <div
          className={`rounded-2xl p-4 border shadow-sm ${
            role === 'owner' && summary.netProfit < 0
              ? 'bg-red-50/70 border-red-200'
              : 'bg-agri-50/70 border-agri-200'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-gray-700">
            <span>Laba Bersih Akhir</span>
            {summary.netProfit >= 0 ? (
              <TrendingUp className="w-4 h-4 text-agri-700" />
            ) : (
              <TrendingDown className="w-4 h-4 text-red-600" />
            )}
          </div>
          <p
            className={`text-xl font-black mt-1.5 ${
              role !== 'owner'
                ? 'text-gray-700'
                : summary.netProfit >= 0
                ? 'text-agri-800'
                : 'text-red-600'
            }`}
          >
            {role === 'owner' ? formatRupiah(summary.netProfit) : 'Khusus Owner'}
          </p>
          <p className="text-[11px] text-gray-600 mt-1">
            {role === 'owner'
              ? `Laba Kotor - Operasional (Margin ${summary.netMarginPct}%)`
              : 'Khusus Owner'}
          </p>
        </div>
      </div>

      {/* Ringkasan Belanja Kulaan & Arus Kas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-500 font-semibold">Total Belanja Kulaan</p>
            <p className="text-lg font-extrabold text-amber-700 mt-0.5">
              {formatRupiah(summary.totalKulaan)}
            </p>
            <p className="text-[11px] text-gray-500">{summary.purchaseCount} Nota Kulaan</p>
          </div>
          <ShoppingBag className="w-6 h-6 text-amber-500 opacity-80" />
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-500 font-semibold">
              Arus Kas Bersih (Omzet - Kulaan - Operasional)
            </p>
            <p
              className={`text-lg font-extrabold mt-0.5 ${
                role !== 'owner'
                  ? 'text-gray-700'
                  : summary.netCashflow >= 0
                  ? 'text-agri-800'
                  : 'text-red-600'
              }`}
            >
              {role === 'owner' ? formatRupiah(summary.netCashflow) : 'Khusus Owner'}
            </p>
            <p className="text-[11px] text-gray-500">Uang kas riil keluar &amp; masuk</p>
          </div>
          {summary.netCashflow >= 0 ? (
            <TrendingUp className="w-6 h-6 text-agri-600 opacity-80" />
          ) : (
            <TrendingDown className="w-6 h-6 text-red-600 opacity-80" />
          )}
        </div>
      </div>

      {/* Daftar & Input Biaya Operasional Toko (Khusus Owner) */}
      {role === 'owner' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-gray-800 flex items-center gap-2">
                <ReceiptText className="w-4 h-4 text-red-600" />
                Pengeluaran Operasional Toko
              </h3>
              <p className="text-[11px] text-gray-500">
                Listrik, air, bensin, gaji karyawan, sewa tempat, plastik kemasan, dll.
              </p>
            </div>
            <button
              onClick={() => {
                setExpBranchId(activeBranch?.id || branches[0]?.id || 'pusat');
                setExpenseModalOpen(true);
              }}
              className="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-xs inline-flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Catat Biaya Operasional
            </button>
          </div>

          {periodFilteredExpenses.length === 0 ? (
            <p className="p-5 text-center text-xs text-gray-400">
              Belum ada biaya operasional tercatat pada periode ini.
            </p>
          ) : (
            <div className="divide-y divide-gray-100">
              {periodFilteredExpenses.map((exp) => (
                <div
                  key={exp.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 text-xs hover:bg-gray-50"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-full bg-red-50 text-red-700 font-bold text-[10px] border border-red-200">
                        {exp.category}
                      </span>
                      <span className="font-bold text-gray-900">{exp.description}</span>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      {formatDateShort(exp.date || exp.createdAt)} • {exp.branchName} • Dicatat oleh{' '}
                      {exp.createdBy || 'Owner'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-extrabold text-red-600">
                      -{formatRupiah(exp.amount)}
                    </span>
                    <button
                      onClick={() => {
                        if (window.confirm(`Hapus catatan biaya "${exp.description}"?`)) {
                          onDeleteExpense?.(exp.id);
                        }
                      }}
                      className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg"
                      title="Hapus biaya"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Grafik & Produk Terlaris */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white rounded-2xl p-4 border border-gray-200 shadow-sm">
          <h3 className="text-sm font-extrabold text-gray-800 mb-3">
            Tren Pendapatan Penjualan
          </h3>
          {dailyChart.length === 0 ? (
            <p className="text-xs text-gray-400 py-10 text-center">
              Belum ada data penjualan pada periode ini.
            </p>
          ) : (
            <div className="space-y-2.5">
              {dailyChart.map((bar) => (
                <div key={bar.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-gray-600">{bar.label}</span>
                    <span className="font-bold text-agri-800">{formatRupiah(bar.value)}</span>
                  </div>
                  <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                    <div
                      className="bg-agri-600 h-full rounded-full transition-all"
                      style={{ width: `${bar.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl p-4 border border-gray-200 shadow-sm">
          <h3 className="text-sm font-extrabold text-gray-800 mb-3">
            Produk Terlaris (Periode Ini)
          </h3>
          {topProducts.length === 0 ? (
            <p className="text-xs text-gray-400 py-10 text-center">Belum ada data penjualan.</p>
          ) : (
            <div className="space-y-2.5">
              {topProducts.map((item, idx) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-2 p-2 rounded-xl bg-gray-50 border border-gray-100"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-agri-100 text-agri-800 text-xs font-extrabold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-gray-800 truncate">{item.name}</p>
                      <p className="text-[11px] text-gray-500">Terjual: {item.qty}</p>
                    </div>
                  </div>
                  <span className="text-xs font-extrabold text-agri-700 shrink-0">
                    {formatRupiah(item.revenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Tabel History Transaksi */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-extrabold text-gray-800">
            Riwayat Transaksi (Pembelian Biasa &amp; Nota Kulaan)
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'Semua Nota' },
              { id: 'sale', label: 'Pembelian Biasa' },
              { id: 'purchase', label: 'Nota Kulaan' },
              { id: 'voided', label: `VOID (${summary.voidedCount})` },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTypeFilter(t.id)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  typeFilter === t.id
                    ? t.id === 'voided'
                      ? 'bg-red-700 text-white'
                      : 'bg-gray-900 text-white'
                    : t.id === 'voided' && summary.voidedCount > 0
                    ? 'bg-red-50 text-red-700 hover:bg-red-100'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Card View (< md) */}
        <div className="md:hidden divide-y divide-gray-100">
          {filteredTx.length === 0 ? (
            <div className="px-4 py-10 text-center text-gray-400 text-xs">
              Tidak ada transaksi pada filter ini.
            </div>
          ) : (
            filteredTx.map((t) => {
              const isPurchase = t.type === 'purchase';
              const isVoided = t.status === 'voided';
              return (
                <div key={t.id} className={`p-3.5 space-y-2 ${isVoided ? 'bg-red-50/40' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold font-mono text-xs text-gray-900 flex items-center gap-1.5">
                        <span>{t.invoiceNumber}</span>
                        {isVoided && (
                          <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[9px] font-black">
                            VOID
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        {formatDateTime(t.createdAt)} • {t.branchName}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        isPurchase
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-agri-100 text-agri-800'
                      }`}
                    >
                      {isPurchase ? 'Nota Kulaan' : 'Pembelian'}
                    </span>
                  </div>

                  {isVoided && (
                    <p className="text-[11px] text-red-700 font-semibold bg-red-50 px-2 py-1 rounded-lg border border-red-200">
                      Dibatalkan oleh {t.voidedBy}: {t.voidReason}
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div>
                      <p className="text-xs text-gray-600">{t.counterpartyName || '-'}</p>
                      <p
                        className={`text-sm font-extrabold ${
                          isVoided ? 'line-through text-gray-400' : 'text-gray-900'
                        }`}
                      >
                        {formatRupiah(t.total)}
                        {role === 'owner' && !isPurchase && !isVoided && (
                          <span className="ml-2 text-[11px] font-bold text-emerald-700">
                            (Laba {formatRupiah(t.total - (t.totalModal || 0))})
                          </span>
                        )}
                      </p>
                    </div>
                    <button
                      onClick={() => onSelectReceipt(t)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-agri-50 hover:bg-agri-100 text-agri-800 rounded-xl font-bold text-xs transition"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Nota
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Tablet & Desktop Table (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-500 uppercase text-[11px] border-b border-gray-200">
              <tr>
                <th className="px-4 py-3">No. Nota</th>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Jenis</th>
                <th className="px-4 py-3">Cabang</th>
                <th className="px-4 py-3">Pelanggan / Supplier</th>
                <th className="px-4 py-3 text-right">Total</th>
                {role === 'owner' && <th className="px-4 py-3 text-right">Laba Kotor</th>}
                <th className="px-4 py-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredTx.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-gray-400">
                    Tidak ada transaksi pada filter ini.
                  </td>
                </tr>
              ) : (
                filteredTx.map((t) => {
                  const isPurchase = t.type === 'purchase';
                  const isVoided = t.status === 'voided';
                  return (
                    <tr key={t.id} className={isVoided ? 'bg-red-50/40 hover:bg-red-50/70' : 'hover:bg-gray-50'}>
                      <td className="px-4 py-3 font-bold font-mono text-gray-800">
                        <div className="flex items-center gap-1.5">
                          <span>{t.invoiceNumber}</span>
                          {isVoided && (
                            <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px] font-black">
                              VOID
                            </span>
                          )}
                        </div>
                        {isVoided && (
                          <p className="text-[10px] font-sans font-semibold text-red-700 mt-0.5">
                            {t.voidReason} ({t.voidedBy})
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{formatDateTime(t.createdAt)}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            isPurchase
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-agri-100 text-agri-800'
                          }`}
                        >
                          {isPurchase ? (
                            <PackagePlus className="w-3 h-3" />
                          ) : (
                            <Receipt className="w-3 h-3" />
                          )}
                          {isPurchase ? 'Nota Kulaan' : 'Pembelian Biasa'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-700">{t.branchName}</td>
                      <td className="px-4 py-3 text-gray-700">{t.counterpartyName || '-'}</td>
                      <td
                        className={`px-4 py-3 text-right font-extrabold ${
                          isVoided ? 'line-through text-gray-400' : 'text-gray-900'
                        }`}
                      >
                        {formatRupiah(t.total)}
                      </td>
                      {role === 'owner' && (
                        <td className="px-4 py-3 text-right font-bold text-emerald-700">
                          {isVoided || isPurchase
                            ? '-'
                            : formatRupiah(t.total - (t.totalModal || 0))}
                        </td>
                      )}
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => onSelectReceipt(t)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-100 hover:bg-agri-100 text-gray-700 hover:text-agri-800 rounded-lg font-semibold transition"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Nota
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Log Pembatalan (Anti-Pemalsuan) */}
      <div className="bg-white rounded-2xl border border-red-200 shadow-sm overflow-hidden">
        <div className="p-4 bg-red-50/70 border-b border-red-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-red-700" />
            <h3 className="text-sm font-extrabold text-red-900">
              Audit Log Pembatalan / VOID (Anti-Pemalsuan)
            </h3>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 text-xs font-extrabold">
            {voidedLogs.length} Catatan
          </span>
        </div>

        {voidedLogs.length === 0 ? (
          <p className="p-5 text-center text-xs text-gray-400">
            Tidak ada pembatalan transaksi (VOID) pada periode ini.
          </p>
        ) : (
          <div className="divide-y divide-gray-100">
            {voidedLogs.map((v) => (
              <div
                key={v.id}
                className="p-3.5 sm:px-4 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-black">
                      <Ban className="w-3 h-3" />
                      VOID
                    </span>
                    <span className="font-mono font-extrabold text-gray-900">
                      {v.invoiceNumber}
                    </span>
                    <span className="text-gray-500">
                      ({v.type === 'purchase' ? 'Nota Kulaan' : 'Pembelian Biasa'} • {v.branchName})
                    </span>
                  </div>
                  <p className="text-red-800 font-bold">Alasan: {v.voidReason || '-'}</p>
                  <p className="text-[11px] text-gray-500">
                    Dibatalkan oleh <strong>{v.voidedBy || '-'}</strong> pada{' '}
                    {formatDateTime(v.voidedAt || v.createdAt)} • Kasir awal: {v.cashierName}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-extrabold text-gray-500 line-through">
                    {formatRupiah(v.total)}
                  </span>
                  <button
                    onClick={() => onSelectReceipt(v)}
                    className="px-3 py-1.5 bg-gray-100 hover:bg-red-100 text-gray-700 hover:text-red-800 rounded-lg font-bold transition"
                  >
                    Lihat Nota
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal Catat Biaya Operasional */}
      {expenseModalOpen && role === 'owner' && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-red-700 text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <ReceiptText className="w-4 h-4" />
                <span>Catat Biaya Operasional</span>
              </div>
              <button
                onClick={() => setExpenseModalOpen(false)}
                className="p-1 hover:bg-white/10 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddExpenseSubmit} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Kategori Biaya</label>
                  <select
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white font-semibold"
                  >
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Tanggal</label>
                  <input
                    type="date"
                    required
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">Cabang</label>
                <select
                  value={expBranchId}
                  onChange={(e) => setExpBranchId(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white font-semibold"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">Keterangan</label>
                <input
                  type="text"
                  required
                  value={expDescription}
                  onChange={(e) => setExpDescription(e.target.value)}
                  placeholder="Contoh: Token listrik toko / Gaji kasir / Bensin"
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>

              <div>
                <label className="font-bold text-gray-700 block mb-1">Nominal Biaya (Rp)</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  placeholder="Contoh: 150000"
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm font-extrabold outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setExpenseModalOpen(false)}
                  className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white font-extrabold rounded-xl shadow"
                >
                  Simpan Biaya
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
