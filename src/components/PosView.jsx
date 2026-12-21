import React, { useMemo, useRef, useState } from 'react';
import {
  ScanBarcode,
  Search,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  Printer,
  PackagePlus,
  Receipt,
  CheckCircle2,
  AlertCircle,
  X,
  ChevronUp,
} from 'lucide-react';
import {
  MAIN_CATEGORIES,
  buildCategoryCatalog,
  getParentCategory,
} from '../data/initialProducts';
import { formatRupiah, generateInvoiceNumber } from '../utils/formatters';
import BarcodeScannerModal from './BarcodeScannerModal';

export default function PosView({
  products,
  stocks,
  activeBranch,
  session,
  customCategories = [],
  onCompleteTransaction,
}) {
  const [txType, setTxType] = useState('sale'); // 'sale' (Pembelian Biasa) | 'purchase' (Nota Kulaan)
  const [search, setSearch] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [mainCategory, setMainCategory] = useState('all'); // 'all' | 'pertanian' | 'peternakan'
  const [subCategory, setSubCategory] = useState('all'); // 'all' | subcategoryId
  const [cart, setCart] = useState([]);
  const [defaultTier, setDefaultTier] = useState('retail'); // 'retail' | 'wholesale'
  const [counterpartyName, setCounterpartyName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Tunai');
  const [discount, setDiscount] = useState(0);
  const [paidInput, setPaidInput] = useState('');
  const [notes, setNotes] = useState('');
  const [updateMasterModal, setUpdateMasterModal] = useState(true);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const barcodeRef = useRef(null);

  const showToast = (msg, variant = 'success') => {
    setToast({ msg, variant });
    setTimeout(() => setToast(null), 2600);
  };

  const getStock = (productId) => {
    const key = `${activeBranch.id}_${productId}`;
    return stocks[key] ?? 0;
  };

  const cartQtyMap = useMemo(() => {
    const map = {};
    cart.forEach((c) => {
      map[c.productId] = c.qty;
    });
    return map;
  }, [cart]);

  const allCategories = useMemo(
    () => buildCategoryCatalog(customCategories),
    [customCategories]
  );

  const activeSubcategories = useMemo(() => {
    if (mainCategory === 'pertanian') {
      return [
        { id: 'all', label: 'Semua Pertanian', emoji: '🌾' },
        ...allCategories.filter((c) => c.parent === 'pertanian'),
      ];
    }
    if (mainCategory === 'peternakan') {
      return [
        { id: 'all', label: 'Semua Peternakan', emoji: '🐄' },
        ...allCategories.filter((c) => c.parent === 'peternakan'),
      ];
    }
    return [];
  }, [mainCategory, allCategories]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const parent = getParentCategory(p.category, customCategories);
      const matchMain = mainCategory === 'all' || parent === mainCategory;
      const matchSub =
        mainCategory === 'all' || subCategory === 'all' || p.category === subCategory;
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.barcode && p.barcode.toLowerCase().includes(q));
      return matchMain && matchSub && matchSearch;
    });
  }, [products, mainCategory, subCategory, search, customCategories]);

  const addToCart = (product, customTier = null) => {
    const currentStock = getStock(product.id);
    if (txType === 'sale' && currentStock <= 0) {
      showToast(`Stok "${product.name}" di ${activeBranch.name} habis!`, 'error');
      return;
    }

    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.id);
      if (idx >= 0) {
        const existing = prev[idx];
        if (txType === 'sale' && existing.qty + 1 > currentStock) {
          showToast(`Stok tersisa ${currentStock} ${product.unit}`, 'error');
          return prev;
        }
        return prev.map((item, i) =>
          i === idx ? { ...item, qty: item.qty + 1 } : item
        );
      }

      const tier = txType === 'purchase' ? 'modal' : customTier || defaultTier;
      const unitPrice =
        txType === 'purchase'
          ? product.priceModal
          : tier === 'wholesale'
          ? product.priceWholesale
          : product.priceRetail;

      return [
        ...prev,
        {
          productId: product.id,
          barcode: product.barcode,
          name: product.name,
          unit: product.unit,
          tier,
          unitPrice,
          unitModal: product.priceModal,
          priceRetail: product.priceRetail,
          priceWholesale: product.priceWholesale,
          qty: 1,
        },
      ];
    });
  };

  const handleBarcodeLookup = (code) => {
    const clean = code.trim();
    if (!clean) return;
    const found = products.find(
      (p) => p.barcode?.toLowerCase() === clean.toLowerCase()
    );
    if (found) {
      addToCart(found);
      showToast(`Scan berhasil: ${found.name} (+1)`);
    } else {
      showToast(`Barcode "${clean}" tidak ditemukan di daftar produk.`, 'error');
    }
  };

  const handleBarcodeKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleBarcodeLookup(barcodeInput);
      setBarcodeInput('');
    }
  };

  const handleModeSwitch = (mode) => {
    if (mode === txType) return;
    if (
      cart.length > 0 &&
      !window.confirm('Ganti jenis nota akan mengosongkan keranjang. Lanjutkan?')
    ) {
      return;
    }
    setTxType(mode);
    setCart([]);
    setDiscount(0);
    setPaidInput('');
    setCounterpartyName('');
  };

  const updateQty = (productId, delta) => {
    const stock = getStock(productId);
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId) return item;
          const nextQty = item.qty + delta;
          if (nextQty <= 0) return null;
          if (txType === 'sale' && nextQty > stock) {
            showToast(`Maksimal stok tersedia: ${stock}`, 'error');
            return item;
          }
          return { ...item, qty: nextQty };
        })
        .filter(Boolean)
    );
  };

  const setDirectQty = (productId, rawVal) => {
    const parsed = parseInt(rawVal, 10);
    if (Number.isNaN(parsed) || parsed < 1) return;
    const stock = getStock(productId);
    if (txType === 'sale' && parsed > stock) {
      showToast(`Maksimal stok tersedia: ${stock}`, 'error');
      setCart((prev) =>
        prev.map((item) =>
          item.productId === productId ? { ...item, qty: Math.max(1, stock) } : item
        )
      );
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.productId === productId ? { ...item, qty: parsed } : item))
    );
  };

  const updateItemTier = (productId, tier) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.productId !== productId) return item;
        const unitPrice = tier === 'wholesale' ? item.priceWholesale : item.priceRetail;
        return { ...item, tier, unitPrice };
      })
    );
  };

  const updateItemPrice = (productId, newPrice) => {
    const val = Math.max(0, Number(newPrice) || 0);
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, unitPrice: val } : item
      )
    );
  };

  const totalItemsCount = useMemo(
    () => cart.reduce((s, i) => s + i.qty, 0),
    [cart]
  );

  const subtotal = useMemo(
    () => cart.reduce((sum, i) => sum + i.unitPrice * i.qty, 0),
    [cart]
  );
  const total = Math.max(0, subtotal - (Number(discount) || 0));
  const paidAmount = paidInput === '' ? total : Number(paidInput) || 0;
  const changeAmount = Math.max(0, paidAmount - total);

  const handleCheckout = () => {
    if (cart.length === 0) {
      showToast('Keranjang masih kosong!', 'error');
      return;
    }
    if (txType === 'sale' && paymentMethod !== 'Tempo / Bon' && paidAmount < total) {
      showToast('Uang bayar kurang dari total tagihan!', 'error');
      return;
    }

    const items = cart.map((i) => ({
      productId: i.productId,
      barcode: i.barcode,
      name: i.name,
      qty: i.qty,
      tier: i.tier,
      unitPrice: i.unitPrice,
      unitModal: txType === 'purchase' ? i.unitPrice : i.unitModal,
      subtotal: i.unitPrice * i.qty,
      subtotalModal: (txType === 'purchase' ? i.unitPrice : i.unitModal) * i.qty,
    }));

    const totalModal = items.reduce((s, i) => s + i.subtotalModal, 0);
    const profit = txType === 'sale' ? total - totalModal : 0;

    const tx = {
      id: `tx-${Date.now()}`,
      invoiceNumber: generateInvoiceNumber(txType),
      type: txType,
      branchId: activeBranch.id,
      branchName: activeBranch.name,
      cashierName: session.userName,
      counterpartyName:
        counterpartyName.trim() || (txType === 'purchase' ? 'Supplier Umum' : 'Pelanggan Umum'),
      priceTier: txType === 'purchase' ? 'modal' : defaultTier,
      paymentMethod,
      subtotal,
      discount: Number(discount) || 0,
      total,
      totalModal,
      profit,
      paidAmount,
      changeAmount,
      notes: notes.trim(),
      items,
      status: 'completed',
      createdAt: new Date().toISOString(),
    };

    onCompleteTransaction(tx, {
      updateMasterModal: txType === 'purchase' && updateMasterModal,
    });
    setCart([]);
    setDiscount(0);
    setPaidInput('');
    setCounterpartyName('');
    setNotes('');
    setMobileCartOpen(false);
  };

  const renderCartPanel = (isSheet = false) => (
    <div
      className={`bg-white flex flex-col ${
        isSheet
          ? 'rounded-t-2xl max-h-[88vh] w-full shadow-2xl overflow-hidden'
          : 'rounded-2xl shadow-sm border border-gray-200 sticky top-20 overflow-hidden'
      }`}
    >
      <div
        className={`px-4 py-3 text-white flex items-center justify-between shrink-0 ${
          txType === 'purchase' ? 'bg-amber-600' : 'bg-agri-900'
        }`}
      >
        <div className="flex items-center gap-2 font-bold text-sm">
          <ShoppingCart className="w-4 h-4" />
          <span>
            {txType === 'purchase' ? 'Keranjang Nota Kulaan' : 'Keranjang Pembelian'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs bg-white/20 px-2.5 py-0.5 rounded-full font-bold">
            {totalItemsCount} Item
          </span>
          {isSheet && (
            <button
              onClick={() => setMobileCartOpen(false)}
              className="p-1 hover:bg-white/20 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      <div className="p-4 space-y-3 overflow-y-auto flex-1 custom-scrollbar">
        {/* Counterparty & Payment */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="text"
            value={counterpartyName}
            onChange={(e) => setCounterpartyName(e.target.value)}
            placeholder={
              txType === 'purchase' ? 'Nama Supplier...' : 'Nama Pelanggan (Opsional)'
            }
            className="px-3 py-2.5 border border-gray-200 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-agri-500 outline-none"
          />
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            className="px-3 py-2.5 border border-gray-200 rounded-xl text-xs sm:text-sm font-semibold bg-white outline-none"
          >
            <option value="Tunai">Tunai (Cash)</option>
            <option value="QRIS / Transfer">QRIS / Transfer</option>
            <option value="Tempo / Bon">Tempo / Bon</option>
          </select>
        </div>

        {/* Cart Items */}
        <div className={`${isSheet ? 'max-h-[34vh]' : 'max-h-[280px]'} overflow-y-auto space-y-2 pr-1 custom-scrollbar`}>
          {cart.length === 0 ? (
            <div className="py-10 text-center text-gray-400 text-xs">
              <ScanBarcode className="w-10 h-10 mx-auto mb-2 opacity-40" />
              Belum ada barang dipilih.
              <br />
              Scan barcode atau ketuk produk untuk menambahkan.
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.productId}
                className="p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-gray-800 leading-snug">
                      {item.name}
                    </p>
                    <p className="text-[11px] font-mono text-gray-400">{item.barcode}</p>
                  </div>
                  <button
                    onClick={() => updateQty(item.productId, -item.qty)}
                    className="text-gray-400 hover:text-red-600 p-1.5"
                    aria-label="Hapus item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  {txType === 'sale' ? (
                    <select
                      value={item.tier}
                      onChange={(e) => updateItemTier(item.productId, e.target.value)}
                      className="text-xs px-2.5 py-1.5 border border-gray-200 rounded-lg bg-white font-semibold"
                    >
                      <option value="retail">Harga Eceran ({formatRupiah(item.priceRetail)})</option>
                      <option value="wholesale">
                        Harga Tengkulak ({formatRupiah(item.priceWholesale)})
                      </option>
                    </select>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-gray-500">Harga Beli:</span>
                      <input
                        type="number"
                        value={item.unitPrice}
                        onChange={(e) => updateItemPrice(item.productId, e.target.value)}
                        className="w-28 px-2.5 py-1.5 text-xs border border-amber-300 rounded-lg bg-white font-bold"
                      />
                    </div>
                  )}

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => updateQty(item.productId, -1)}
                      className="w-8 h-8 rounded-lg bg-white border border-gray-300 flex items-center justify-center hover:bg-gray-100 active:scale-95"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      min="1"
                      value={item.qty}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => setDirectQty(item.productId, e.target.value)}
                      className="w-12 h-8 text-center text-sm font-extrabold bg-white border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-agri-500"
                      aria-label="Jumlah barang"
                    />
                    <button
                      onClick={() => updateQty(item.productId, 1)}
                      className="w-8 h-8 rounded-lg bg-white border border-gray-300 flex items-center justify-center hover:bg-gray-100 active:scale-95"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="text-right text-xs sm:text-sm font-extrabold text-agri-800">
                  {formatRupiah(item.unitPrice * item.qty)}
                </div>
              </div>
            ))
          )}
        </div>

        {txType === 'purchase' && (
          <label className="flex items-center gap-2 text-xs text-gray-700 bg-amber-50 p-2.5 rounded-xl border border-amber-200 cursor-pointer">
            <input
              type="checkbox"
              checked={updateMasterModal}
              onChange={(e) => setUpdateMasterModal(e.target.checked)}
              className="rounded text-amber-600 w-4 h-4"
            />
            <span>Perbarui harga modal master jika harga kulaan berubah</span>
          </label>
        )}

        {/* Ringkasan Pembayaran */}
        <div className="pt-3 border-t border-gray-200 space-y-2 text-xs sm:text-sm">
          <div className="flex justify-between items-center">
            <span className="text-gray-500">Subtotal</span>
            <span className="font-bold">{formatRupiah(subtotal)}</span>
          </div>
          {txType === 'sale' && (
            <div className="flex justify-between items-center gap-2">
              <span className="text-gray-500">Diskon (Rp)</span>
              <input
                type="number"
                min="0"
                value={discount || ''}
                onChange={(e) => setDiscount(e.target.value)}
                placeholder="0"
                className="w-32 text-right px-2.5 py-1.5 border border-gray-200 rounded-lg font-semibold"
              />
            </div>
          )}
          <div className="flex justify-between items-center text-base sm:text-lg font-extrabold text-gray-900 pt-1.5 border-t border-dashed border-gray-300">
            <span>TOTAL</span>
            <span className={txType === 'purchase' ? 'text-amber-700' : 'text-agri-700'}>
              {formatRupiah(total)}
            </span>
          </div>
          <div className="flex justify-between items-center gap-2">
            <span className="text-gray-500">Uang Dibayar</span>
            <input
              type="number"
              min="0"
              value={paidInput}
              onChange={(e) => setPaidInput(e.target.value)}
              placeholder={String(total)}
              className="w-36 text-right px-2.5 py-2 border border-gray-300 rounded-xl font-bold"
            />
          </div>
          {total > 0 && (
            <div className="flex flex-wrap justify-end gap-1.5">
              {[
                { label: 'Pas', val: total },
                { label: '50rb', val: 50000 },
                { label: '100rb', val: 100000 },
                { label: '200rb', val: 200000 },
                { label: '500rb', val: 500000 },
              ].map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  onClick={() => setPaidInput(String(btn.val))}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                    Number(paidInput) === btn.val
                      ? 'bg-agri-700 text-white border-agri-700'
                      : 'bg-gray-100 hover:bg-agri-50 text-gray-700 border-gray-200'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          )}
          <div className="flex justify-between items-center text-gray-600">
            <span>Kembalian</span>
            <span className="font-extrabold text-emerald-700">{formatRupiah(changeAmount)}</span>
          </div>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Catatan nota (opsional)..."
            className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs outline-none"
          />
        </div>
      </div>

      <div className="p-3.5 bg-gray-50 border-t border-gray-200 shrink-0">
        <button
          onClick={handleCheckout}
          disabled={cart.length === 0}
          className={`w-full py-3.5 rounded-xl font-extrabold text-sm text-white flex items-center justify-center gap-2 shadow-md transition active:scale-[0.99] ${
            cart.length === 0
              ? 'bg-gray-300 cursor-not-allowed'
              : txType === 'purchase'
              ? 'bg-amber-600 hover:bg-amber-700'
              : 'bg-agri-700 hover:bg-agri-800'
          }`}
        >
          <Printer className="w-4 h-4" />
          Simpan &amp; Cetak Nota
        </button>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Toast notification */}
      {toast && (
        <div
          className={`fixed top-20 right-4 left-4 sm:left-auto z-50 px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 text-xs sm:text-sm font-semibold text-white transition-all ${
            toast.variant === 'error' ? 'bg-red-600' : 'bg-agri-700'
          }`}
        >
          {toast.variant === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* KIRI: Katalog & Scan Barcode */}
      <div className="lg:col-span-7 xl:col-span-8 space-y-3.5">
        {/* Mode Switcher + Barcode Bar */}
        <div className="bg-white rounded-2xl p-3.5 sm:p-4 shadow-sm border border-gray-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto bg-gray-100 p-1 rounded-xl gap-1">
              <button
                onClick={() => handleModeSwitch('sale')}
                className={`px-3 sm:px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition ${
                  txType === 'sale'
                    ? 'bg-agri-700 text-white shadow'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Receipt className="w-4 h-4 shrink-0" />
                <span>Pembelian Biasa</span>
              </button>
              <button
                onClick={() => handleModeSwitch('purchase')}
                className={`px-3 sm:px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition ${
                  txType === 'purchase'
                    ? 'bg-amber-600 text-white shadow'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <PackagePlus className="w-4 h-4 shrink-0" />
                <span>Nota Kulaan</span>
              </button>
            </div>

            {txType === 'sale' && (
              <div className="flex items-center justify-between sm:justify-end gap-2 text-xs w-full sm:w-auto">
                <span className="font-semibold text-gray-500">Harga Default:</span>
                <select
                  value={defaultTier}
                  onChange={(e) => setDefaultTier(e.target.value)}
                  className="px-3 py-2 bg-agri-50 border border-agri-200 rounded-xl font-bold text-agri-800 outline-none"
                >
                  <option value="retail">Harga Eceran</option>
                  <option value="wholesale">Harga Tengkulak</option>
                </select>
              </div>
            )}
          </div>

          {/* Search & Barcode Scanner Input */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <div className="sm:col-span-5 relative">
              <ScanBarcode className="w-4 h-4 text-agri-700 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                ref={barcodeRef}
                type="text"
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                onKeyDown={handleBarcodeKeyDown}
                placeholder="Scan / ketik barcode + Enter..."
                className="w-full pl-9 pr-3 py-2.5 bg-agri-50/70 border border-agri-200 rounded-xl text-sm font-mono focus:ring-2 focus:ring-agri-500 outline-none"
              />
            </div>

            <div className="grid grid-cols-12 gap-2 sm:col-span-7">
              <button
                onClick={() => setScannerOpen(true)}
                className="col-span-5 py-2.5 px-3 bg-agri-900 hover:bg-agri-800 active:scale-[0.98] text-white font-bold rounded-xl text-xs sm:text-sm flex items-center justify-center gap-1.5 transition shadow-sm"
              >
                <ScanBarcode className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Scan Kamera</span>
              </button>

              <div className="col-span-7 relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari produk..."
                  className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-agri-500 outline-none"
                />
              </div>
            </div>
          </div>

          {/* Main Category Tabs (3 Pilihan: Semua Produk, Pertanian, Peternakan) */}
          <div className="grid grid-cols-3 gap-1.5 bg-gray-100 p-1 rounded-xl">
            {MAIN_CATEGORIES.map((m) => (
              <button
                key={m.id}
                onClick={() => {
                  setMainCategory(m.id);
                  setSubCategory('all');
                }}
                className={`py-2 px-2 rounded-lg text-xs font-extrabold transition text-center ${
                  mainCategory === m.id
                    ? m.id === 'peternakan'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'bg-agri-700 text-white shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {m.emoji} {m.label}
              </button>
            ))}
          </div>

          {/* Subcategory Chips (muncul saat Pertanian atau Peternakan dipilih) */}
          {activeSubcategories.length > 0 && (
            <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {activeSubcategories.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSubCategory(c.id)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition border ${
                    subCategory === c.id
                      ? mainCategory === 'peternakan'
                        ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                        : 'bg-agri-700 text-white border-agri-700 shadow-sm'
                      : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  {c.emoji} {c.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Grid — nyaman di HP (2 kolom), Tablet (3 kolom), Desktop (4 kolom) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-3">
          {filteredProducts.map((p) => {
            const stock = getStock(p.id);
            const inCartQty = cartQtyMap[p.id] || 0;
            const isOut = txType === 'sale' && stock <= 0;
            const displayPrice =
              txType === 'purchase'
                ? p.priceModal
                : defaultTier === 'wholesale'
                ? p.priceWholesale
                : p.priceRetail;

            return (
              <button
                key={p.id}
                onClick={() => addToCart(p)}
                disabled={isOut}
                className={`group text-left bg-white rounded-2xl border overflow-hidden transition flex flex-col justify-between ${
                  isOut
                    ? 'opacity-55 border-gray-200 cursor-not-allowed'
                    : inCartQty > 0
                    ? 'border-agri-600 ring-2 ring-agri-500/30 shadow-sm active:scale-[0.98]'
                    : 'border-gray-200 hover:border-agri-500 hover:shadow-md active:scale-[0.98]'
                }`}
              >
                <div className="relative h-28 sm:h-32 bg-gray-100 w-full overflow-hidden">
                  <img
                    src={p.image || '/images/mapan-05-original.jpg'}
                    alt={p.name}
                    onError={(e) => {
                      e.currentTarget.src = '/images/mapan-05-original.jpg';
                    }}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                  <span
                    className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-extrabold shadow-sm ${
                      stock <= 0
                        ? 'bg-red-600 text-white'
                        : stock <= (p.minStock || 5)
                        ? 'bg-amber-400 text-amber-950'
                        : 'bg-white/95 text-agri-900'
                    }`}
                  >
                    Stok: {stock}
                  </span>
                  {inCartQty > 0 && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-agri-700 text-white shadow">
                      {inCartQty}x
                    </span>
                  )}
                </div>
                <div className="p-2.5 sm:p-3 flex-1 flex flex-col justify-between w-full">
                  <div>
                    <p className="text-[10px] font-mono text-gray-400 truncate">{p.barcode}</p>
                    <h3 className="text-xs sm:text-[13px] font-bold text-gray-800 line-clamp-2 leading-snug mt-0.5">
                      {p.name}
                    </h3>
                  </div>
                  <div className="mt-2 pt-1.5 border-t border-gray-100 flex items-center justify-between">
                    <span className="text-xs sm:text-sm font-extrabold text-agri-700">
                      {formatRupiah(displayPrice)}
                    </span>
                    <span className="text-[10px] text-gray-400">/{p.unit}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* KANAN: Keranjang Desktop / Landscape Tablet */}
      <div className="hidden lg:block lg:col-span-5 xl:col-span-4">
        {renderCartPanel(false)}
      </div>

      {/* BAR KERANJANG MENGAMBANG KHUSUS HP & TABLET PORTRAIT */}
      {totalItemsCount > 0 && (
        <div className="lg:hidden fixed bottom-[64px] md:bottom-4 inset-x-3 z-30">
          <button
            onClick={() => setMobileCartOpen(true)}
            className={`w-full py-3 px-4 rounded-2xl shadow-xl text-white flex items-center justify-between active:scale-[0.99] transition ${
              txType === 'purchase' ? 'bg-amber-600' : 'bg-agri-800'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center font-extrabold text-sm">
                {totalItemsCount}
              </div>
              <div className="text-left">
                <p className="text-[11px] opacity-90 font-semibold">
                  {txType === 'purchase' ? 'Nota Kulaan' : 'Pembelian Biasa'}
                </p>
                <p className="text-sm font-extrabold">{formatRupiah(total)}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-extrabold bg-white text-agri-900 px-3 py-2 rounded-xl">
              <span>Lihat Nota</span>
              <ChevronUp className="w-4 h-4" />
            </div>
          </button>
        </div>
      )}

      {/* MODAL SHEET KERANJANG KHUSUS HP & TABLET PORTRAIT */}
      {mobileCartOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end justify-center">
          {renderCartPanel(true)}
        </div>
      )}

      <BarcodeScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={handleBarcodeLookup}
        title={
          txType === 'purchase' ? 'Scan Barcode Barang Kulaan' : 'Scan Barcode Kasir'
        }
      />
    </div>
  );
}
