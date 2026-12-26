import React, { useEffect, useMemo, useState } from 'react';
import {
  ShoppingBag,
  BarChart3,
  Boxes,
  Building2,
  Cloud,
  CloudOff,
  LogOut,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import {
  getCloudConfig,
  loadAuthConfig,
  loadLocalState,
  loadSession,
  pullAuthConfigFromCloud,
  pullFromCloud,
  pushAllToCloud,
  saveAuthConfig,
  saveCloudConfig,
  saveLocalState,
  saveSession,
  syncAuthConfigToCloud,
  syncBranchToCloud,
  deleteBranchFromCloud,
  syncProductToCloud,
  deleteProductFromCloud,
  syncTransactionToCloud,
  clearAllTransactionsInCloud,
  loadCustomCategories,
  saveCustomCategories,
  syncCustomCategoriesToCloud,
  pullCustomCategoriesFromCloud,
  loadExpenses,
  saveExpenses,
  syncExpensesToCloud,
  pullExpensesFromCloud,
} from './services/storageService';
import PosView from './components/PosView';
import ReportsView from './components/ReportsView';
import ProductsStockView from './components/ProductsStockView';
import ReceiptModal from './components/ReceiptModal';
import BranchesCloudModal from './components/BranchesCloudModal';
import LoginScreen from './components/LoginScreen';
import { getParentCategory } from './data/initialProducts';

export default function App() {
  const [activeTab, setActiveTab] = useState('pos'); // 'pos' | 'reports' | 'stock'
  const [state, setState] = useState(() => loadLocalState());
  const [session, setSession] = useState(() => loadSession());
  const [authConfig, setAuthConfig] = useState(() => loadAuthConfig());
  const [customCategories, setCustomCategories] = useState(() => loadCustomCategories());
  const [expenses, setExpenses] = useState(() => loadExpenses());
  const [cloudConfig, setCloudConfig] = useState(() => getCloudConfig());
  const [activeReceipt, setActiveReceipt] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cloudNotice, setCloudNotice] = useState('');

  const isCloudConnected = Boolean(cloudConfig?.url && cloudConfig?.anonKey);

  useEffect(() => {
    saveLocalState(state);
  }, [state]);

  useEffect(() => {
    saveSession(session);
  }, [session]);

  const refreshFromCloud = async () => {
    if (!isCloudConnected) return;
    try {
      const [cloudData, cloudAuth, cloudCats, cloudExps] = await Promise.all([
        pullFromCloud(),
        pullAuthConfigFromCloud(),
        pullCustomCategoriesFromCloud(),
        pullExpensesFromCloud(),
      ]);
      setState(cloudData);
      if (cloudAuth) setAuthConfig(cloudAuth);
      if (cloudCats) setCustomCategories(cloudCats);
      if (cloudExps) setExpenses(cloudExps);
      setCloudNotice('');
    } catch (err) {
      const msg = err?.message || '';
      if (/failed to fetch/i.test(msg)) {
        setCloudNotice(
          'Gagal terhubung ke Cloud (periksa internet atau cek status project Supabase di supabase.com — mungkin ter-pause/terhapus). Data tetap aman di perangkat ini.'
        );
      } else {
        setCloudNotice(`Sinkron Cloud gagal: ${msg || 'Periksa koneksi / SQL schema'}`);
      }
    }
  };

  // Sinkron otomatis saat startup, pindah tab, window fokus, & tiap 15 detik
  useEffect(() => {
    if (!isCloudConnected) return;
    refreshFromCloud();
    const timer = setInterval(refreshFromCloud, 15000);
    const onFocus = () => refreshFromCloud();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [isCloudConnected]);

  useEffect(() => {
    if (isCloudConnected && (activeTab === 'reports' || activeTab === 'stock')) {
      refreshFromCloud();
    }
  }, [activeTab]);

  const activeBranch = useMemo(
    () => state.branches.find((b) => b.id === session.branchId) || state.branches[0],
    [state.branches, session.branchId]
  );

  const handleLogin = ({ role, branchId, userName }) => {
    setSession({
      isAuthenticated: true,
      role,
      branchId,
      userName,
    });
    setActiveTab('pos');
  };

  const handleLogout = () => {
    setSession((prev) => ({
      ...prev,
      isAuthenticated: false,
    }));
  };

  const handleSaveAuthConfig = (newCfg) => {
    const saved = saveAuthConfig(newCfg);
    setAuthConfig(saved);
    setSession((prev) => ({
      ...prev,
      userName: prev.role === 'owner' ? saved.ownerName : saved.cashierName,
    }));
    syncAuthConfigToCloud(saved);
  };

  const handleCompleteTransaction = (tx, options = {}) => {
    const updatedStocks = { ...state.stocks };
    const changedStockEntries = {};

    tx.items.forEach((item) => {
      const key = `${tx.branchId}_${item.productId}`;
      const current = updatedStocks[key] ?? 0;
      const next = tx.type === 'purchase' ? current + item.qty : Math.max(0, current - item.qty);
      updatedStocks[key] = next;
      changedStockEntries[key] = next;
    });

    let updatedProducts = state.products;
    if (options.updateMasterModal && tx.type === 'purchase') {
      updatedProducts = state.products.map((p) => {
        const bought = tx.items.find((i) => i.productId === p.id);
        return bought ? { ...p, priceModal: bought.unitPrice } : p;
      });
    }

    const updatedTransactions = [tx, ...state.transactions];
    setState((prev) => ({
      ...prev,
      products: updatedProducts,
      stocks: updatedStocks,
      transactions: updatedTransactions,
    }));

    setActiveReceipt(tx);
    syncTransactionToCloud(tx, changedStockEntries, {
      branches: state.branches,
      products: updatedProducts,
    }).then((res) => {
      if (res && !res.ok && !res.skipped) {
        setCloudNotice(`Transaksi tersimpan lokal, tapi gagal kirim ke Cloud: ${res.error}`);
      } else {
        setCloudNotice('');
      }
    });
  };

  const handleVoidTransaction = (txId, voidReason) => {
    const target = state.transactions.find((t) => t.id === txId);
    if (!target || target.status === 'voided') return;

    const updatedStocks = { ...state.stocks };
    const changedStockEntries = {};

    (target.items || []).forEach((item) => {
      const key = `${target.branchId}_${item.productId}`;
      const current = updatedStocks[key] ?? 0;
      const next =
        target.type === 'purchase'
          ? Math.max(0, current - item.qty)
          : current + item.qty;
      updatedStocks[key] = next;
      changedStockEntries[key] = next;
    });

    const voidedTx = {
      ...target,
      status: 'voided',
      voidReason,
      voidedAt: new Date().toISOString(),
      voidedBy: session.userName,
    };

    const updatedTransactions = state.transactions.map((t) =>
      t.id === txId ? voidedTx : t
    );

    setState((prev) => ({
      ...prev,
      stocks: updatedStocks,
      transactions: updatedTransactions,
    }));

    setActiveReceipt(voidedTx);
    syncTransactionToCloud(voidedTx, changedStockEntries, {
      branches: state.branches,
      products: state.products,
    }).then((res) => {
      if (res && !res.ok && !res.skipped) {
        setCloudNotice(`Void tersimpan lokal, tapi gagal kirim ke Cloud: ${res.error}`);
      }
    });
  };

  const handleSaveProduct = (prodInput) => {
    const isNew = !prodInput.id;
    const nextId = isNew
      ? state.products.reduce((m, p) => Math.max(m, Number(p.id) || 0), 0) + 1
      : prodInput.id;

    const savedProduct = {
      id: nextId,
      barcode: prodInput.barcode,
      name: prodInput.name,
      category: prodInput.category,
      parentCategory: getParentCategory(prodInput.category, customCategories),
      image: prodInput.image || '/images/mapan-05-original.jpg',
      description: (prodInput.description || '').trim(),
      unit: prodInput.unit || 'Pcs',
      priceModal: Number(prodInput.priceModal) || 0,
      priceRetail: Number(prodInput.priceRetail) || 0,
      priceWholesale: Number(prodInput.priceWholesale) || 0,
      minStock: Number(prodInput.minStock) || 5,
    };

    const nextProducts = isNew
      ? [savedProduct, ...state.products]
      : state.products.map((p) => (p.id === nextId ? savedProduct : p));

    const nextStocks = { ...state.stocks };
    const touchedEntries = [];
    if (isNew) {
      state.branches.forEach((b) => {
        const key = `${b.id}_${nextId}`;
        const val = b.id === activeBranch.id ? Number(prodInput.stock) || 0 : 0;
        nextStocks[key] = val;
        touchedEntries.push([key, val]);
      });
    } else {
      const key = `${activeBranch.id}_${nextId}`;
      const val = Number(prodInput.stock) || 0;
      nextStocks[key] = val;
      touchedEntries.push([key, val]);
    }

    setState((prev) => ({
      ...prev,
      products: nextProducts,
      stocks: nextStocks,
    }));
    syncProductToCloud(savedProduct, touchedEntries, activeBranch).then((res) => {
      if (res && !res.ok && !res.skipped) {
        setCloudNotice(`Produk tersimpan lokal, tapi gagal kirim ke Cloud: ${res.error}`);
      }
    });
  };

  const handleDeleteProduct = (productId) => {
    const nextProducts = state.products.filter((p) => p.id !== productId);
    const nextStocks = { ...state.stocks };
    Object.keys(nextStocks).forEach((key) => {
      if (key.endsWith(`_${productId}`)) {
        delete nextStocks[key];
      }
    });
    setState((prev) => ({
      ...prev,
      products: nextProducts,
      stocks: nextStocks,
    }));
    deleteProductFromCloud(productId).then((res) => {
      if (res && !res.ok && !res.skipped) {
        setCloudNotice(`Produk terhapus lokal, tapi gagal hapus di Cloud: ${res.error}`);
      }
    });
  };

  const handleAdjustStock = (productId, newStockVal) => {
    const key = `${activeBranch.id}_${productId}`;
    const val = Math.max(0, Number(newStockVal) || 0);
    setState((prev) => ({
      ...prev,
      stocks: { ...prev.stocks, [key]: val },
    }));
    const prod = state.products.find((p) => p.id === productId);
    if (prod) syncProductToCloud(prod, [[key, val]], activeBranch);
  };

  const handleAddBranch = ({ name, address, phone }) => {
    const id = `cabang-${Date.now().toString().slice(-6)}`;
    const newBranch = { id, name, address, phone };
    const nextStocks = { ...state.stocks };
    state.products.forEach((p) => {
      nextStocks[`${id}_${p.id}`] = 0;
    });

    setState((prev) => ({
      ...prev,
      branches: [...prev.branches, newBranch],
      stocks: nextStocks,
    }));
    setSession((prev) => ({ ...prev, branchId: id }));
    syncBranchToCloud(newBranch);
  };

  const handleDeleteBranch = async (branchId) => {
    if (state.branches.length <= 1) {
      return { ok: false, error: 'Minimal harus ada 1 cabang aktif.' };
    }
    const remaining = state.branches.filter((b) => b.id !== branchId);
    if (!remaining.length) {
      return { ok: false, error: 'Minimal harus ada 1 cabang aktif.' };
    }

    const cloudRes = await deleteBranchFromCloud(branchId);
    if (!cloudRes.ok && !cloudRes.skipped) {
      return cloudRes;
    }

    const nextStocks = { ...state.stocks };
    const prefix = `${branchId}_`;
    Object.keys(nextStocks).forEach((key) => {
      if (key.startsWith(prefix)) {
        delete nextStocks[key];
      }
    });

    setState((prev) => ({
      ...prev,
      branches: prev.branches.filter((b) => b.id !== branchId),
      stocks: nextStocks,
    }));

    if (session.branchId === branchId) {
      setSession((prev) => ({ ...prev, branchId: remaining[0].id }));
    }

    return { ok: true };
  };

  const handleUpdateBranch = ({ id, name, address, phone }) => {
    let updatedBranch = null;
    setState((prev) => {
      const nextBranches = prev.branches.map((b) => {
        if (b.id !== id) return b;
        updatedBranch = { ...b, name, address, phone };
        return updatedBranch;
      });
      return {
        ...prev,
        branches: nextBranches,
      };
    });
    if (updatedBranch) {
      syncBranchToCloud(updatedBranch);
    }
  };

  const handleAddCustomCategory = ({ label, emoji, parent }) => {
    const slug = label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    const id = `cat_${slug || Date.now()}_${Date.now().toString().slice(-4)}`;
    const next = saveCustomCategories([
      ...customCategories,
      { id, label, emoji: emoji || '🏷️', parent: parent || 'pertanian' },
    ]);
    setCustomCategories(next);
    syncCustomCategoriesToCloud(next);
  };

  const handleDeleteCustomCategory = (catId) => {
    const next = saveCustomCategories(customCategories.filter((c) => c.id !== catId));
    setCustomCategories(next);
    syncCustomCategoriesToCloud(next);
  };

  const handleAddExpense = (expInput) => {
    const newExp = {
      id: `exp-${Date.now()}`,
      branchId: expInput.branchId,
      branchName: expInput.branchName,
      category: expInput.category,
      description: expInput.description,
      amount: Number(expInput.amount) || 0,
      date: expInput.date || new Date().toISOString(),
      createdBy: session.userName,
      createdAt: new Date().toISOString(),
    };
    const next = saveExpenses([newExp, ...expenses]);
    setExpenses(next);
    syncExpensesToCloud(next).then((res) => {
      if (res && !res.ok && !res.skipped) {
        setCloudNotice(`Biaya tersimpan lokal, gagal kirim ke Cloud: ${res.error}`);
      }
    });
  };

  const handleDeleteExpense = (expId) => {
    const next = saveExpenses(expenses.filter((e) => e.id !== expId));
    setExpenses(next);
    syncExpensesToCloud(next);
  };

  // Jika belum login, tampilkan Layar Login Berpassword
  if (!session.isAuthenticated) {
    return (
      <LoginScreen
        branches={state.branches}
        defaultBranchId={session.branchId}
        authConfig={authConfig}
        onLogin={handleLogin}
      />
    );
  }

  return (
    <>
      <div id="sm-app-shell" className="min-h-screen flex flex-col bg-gray-50">
        {/* Top Navbar */}
        <header className="bg-agri-900 text-white sticky top-0 z-40 shadow-md border-b-2 border-amber-500">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
            {/* Brand + Official Logo */}
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/images/logo-subur-makmur.png"
                alt="Logo Subur Makmur"
                className="w-11 h-11 rounded-xl object-cover bg-[#f3ead8] border border-amber-400/70 shadow-sm shrink-0"
              />
              <div className="min-w-0">
                <h1 className="font-extrabold text-sm sm:text-base tracking-tight leading-none truncate">
                  SUBUR MAKMUR
                </h1>
                <p className="text-[11px] text-amber-300 font-semibold truncate mt-1">
                  {activeBranch?.name}
                </p>
              </div>
            </div>

            {/* Desktop & Tablet Navigation Tabs */}
            <nav className="hidden md:flex items-center bg-agri-950/60 p-1 rounded-xl gap-1">
              <button
                onClick={() => setActiveTab('pos')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                  activeTab === 'pos'
                    ? 'bg-amber-400 text-agri-950 shadow'
                    : 'text-agri-100 hover:bg-white/10'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                Kasir &amp; Nota
              </button>
              <button
                onClick={() => setActiveTab('reports')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                  activeTab === 'reports'
                    ? 'bg-amber-400 text-agri-950 shadow'
                    : 'text-agri-100 hover:bg-white/10'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                Rugi Laba &amp; History
              </button>
              <button
                onClick={() => setActiveTab('stock')}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                  activeTab === 'stock'
                    ? 'bg-amber-400 text-agri-950 shadow'
                    : 'text-agri-100 hover:bg-white/10'
                }`}
              >
                <Boxes className="w-4 h-4" />
                Produk, Barcode &amp; Stok
              </button>
            </nav>

            {/* Right Controls */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => setSettingsOpen(true)}
                className="px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-xs font-bold flex items-center gap-1.5 transition"
                title={
                  session.role === 'owner'
                    ? 'Pengaturan Cabang, Password & Cloud'
                    : 'Pilih Cabang'
                }
              >
                <Building2 className="w-4 h-4 text-amber-300" />
                <span className="hidden sm:inline">
                  {session.role === 'owner' ? 'Cabang & Cloud' : 'Cabang'}
                </span>
                {session.role === 'owner' &&
                  (isCloudConnected ? (
                    <Cloud className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <CloudOff className="w-4 h-4 text-gray-300" />
                  ))}
              </button>

              <button
                onClick={handleLogout}
                title="Keluar / Ganti Akun (Owner / Kasir)"
                className={`px-2.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition active:scale-95 ${
                  session.role === 'owner'
                    ? 'bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 border border-amber-400/40'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {session.role === 'owner' ? (
                  <ShieldCheck className="w-4 h-4 text-amber-300" />
                ) : (
                  <UserCheck className="w-4 h-4 text-emerald-300" />
                )}
                <span className="hidden sm:inline">
                  {session.role === 'owner' ? 'Owner' : 'Kasir'}
                </span>
                <LogOut className="w-3.5 h-3.5 opacity-80" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 pt-4 pb-28 md:pb-8">
          {cloudNotice && (
            <div className="mb-3 p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs font-bold flex items-center justify-between gap-2">
              <span>{cloudNotice}</span>
              <button
                onClick={() => setCloudNotice('')}
                className="px-2 py-1 bg-white rounded-lg border border-red-200 text-[11px]"
              >
                Tutup
              </button>
            </div>
          )}
          {activeTab === 'pos' && (
            <PosView
              products={state.products}
              stocks={state.stocks}
              activeBranch={activeBranch}
              session={session}
              customCategories={customCategories}
              onCompleteTransaction={handleCompleteTransaction}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView
              transactions={state.transactions}
              expenses={expenses}
              branches={state.branches}
              activeBranch={activeBranch}
              role={session.role}
              onSelectReceipt={(tx) => setActiveReceipt(tx)}
              onAddExpense={handleAddExpense}
              onDeleteExpense={handleDeleteExpense}
            />
          )}

          {activeTab === 'stock' && (
            <ProductsStockView
              products={state.products}
              stocks={state.stocks}
              activeBranch={activeBranch}
              role={session.role}
              customCategories={customCategories}
              onAddCustomCategory={handleAddCustomCategory}
              onDeleteCustomCategory={handleDeleteCustomCategory}
              onSaveProduct={handleSaveProduct}
              onDeleteProduct={handleDeleteProduct}
              onAdjustStock={handleAdjustStock}
            />
          )}
        </main>

        {/* Bottom Navigation Bar khusus HP & Tablet Kecil */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-200 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] grid grid-cols-3 px-2 py-1.5">
          {[
            { id: 'pos', label: 'Kasir', icon: ShoppingBag },
            { id: 'reports', label: 'Laporan', icon: BarChart3 },
            { id: 'stock', label: 'Stok & Barcode', icon: Boxes },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition ${
                  active ? 'bg-agri-50 text-agri-800' : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'text-agri-700' : 'text-gray-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Modals */}
        <ReceiptModal
          transaction={activeReceipt}
          branch={
            state.branches.find((b) => b.id === activeReceipt?.branchId) || activeBranch
          }
          onVoidTransaction={handleVoidTransaction}
          onClose={() => setActiveReceipt(null)}
        />

        <BranchesCloudModal
          isOpen={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          role={session.role}
          branches={state.branches}
          activeBranchId={activeBranch.id}
          onSelectBranch={(branchId) => setSession((prev) => ({ ...prev, branchId }))}
          onAddBranch={handleAddBranch}
          onUpdateBranch={handleUpdateBranch}
          onDeleteBranch={handleDeleteBranch}
          cloudConfig={cloudConfig}
          onSaveCloudConfig={async (cfg) => {
            const cleanCfg = saveCloudConfig(cfg);
            setCloudConfig(cleanCfg);
            if (cleanCfg.url && cleanCfg.anonKey) {
              const [cloudData, cloudAuth, cloudCats, cloudExps] = await Promise.all([
                pullFromCloud(),
                pullAuthConfigFromCloud(),
                pullCustomCategoriesFromCloud(),
                pullExpensesFromCloud(),
              ]);
              setState(cloudData);
              if (cloudAuth) setAuthConfig(cloudAuth);
              if (cloudCats) setCustomCategories(cloudCats);
              if (cloudExps) setExpenses(cloudExps);
              setCloudNotice('');
            }
          }}
          onPushCloud={async () => {
            await pushAllToCloud(state);
            await Promise.all([
              syncCustomCategoriesToCloud(customCategories),
              syncExpensesToCloud(expenses),
              syncAuthConfigToCloud(authConfig),
            ]);
          }}
          onPullCloud={async () => {
            const [data, cloudAuth, cloudCats, cloudExps] = await Promise.all([
              pullFromCloud(),
              pullAuthConfigFromCloud(),
              pullCustomCategoriesFromCloud(),
              pullExpensesFromCloud(),
            ]);
            setState(data);
            if (cloudAuth) setAuthConfig(cloudAuth);
            if (cloudCats) setCustomCategories(cloudCats);
            if (cloudExps) setExpenses(cloudExps);
            setCloudNotice('');
          }}
          syncStatus={isCloudConnected ? 'connected' : 'local'}
          authConfig={authConfig}
          onSaveAuthConfig={handleSaveAuthConfig}
          onResetReports={async () => {
            await clearAllTransactionsInCloud();
            setState((prev) => ({ ...prev, transactions: [] }));
            setExpenses([]);
          }}
        />
      </div>

      {/* Portal cetak terpisah di luar #sm-app-shell agar hanya 1 lembar nota yang dicetak */}
      <div id="sm-print-portal" />
    </>
  );
}
