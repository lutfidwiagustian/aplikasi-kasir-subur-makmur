import React, { useMemo, useState } from 'react';
import {
  Search,
  ScanBarcode,
  Plus,
  Minus,
  Edit3,
  AlertTriangle,
  PackageCheck,
  PackageX,
  RefreshCw,
  X,
  FolderPlus,
  Trash2,
  Camera,
  RotateCcw,
  ChevronLeft,
  ChevronDown,
  Wallet,
  Store,
  ShoppingBag,
  Shapes,
  Banknote,
  Package,
} from 'lucide-react';
import {
  MAIN_CATEGORIES,
  buildCategoryCatalog,
  getCategoryLabel,
  getCategoryMeta,
  getParentCategory,
} from '../data/initialProducts';
import { formatRupiah, generateBarcodeValue, compressImageFile } from '../utils/formatters';
import BarcodeScannerModal from './BarcodeScannerModal';
import BarcodeBadge from './BarcodeBadge';

const EMOJI_PRESETS = [
  '🌾', '🌱', '🪴', '🌿', '🍄', '🐛', '🧪', '♻️', '🚜', '🛠️', '💧', '🚿',
  '🐄', '🐔', '🐐', '🐟', '🐦', '🦆', '🐣', '🥚', '💊', '💉', '🧴', '🧼', '🏠', '🥣', '⚙️', '🩺', '📦', '🏷️',
];

export default function ProductsStockView({
  products,
  stocks,
  activeBranch,
  role,
  customCategories = [],
  onAddCustomCategory,
  onDeleteCustomCategory,
  onSaveProduct,
  onDeleteProduct,
  onAdjustStock,
}) {
  const [search, setSearch] = useState('');
  const [mainCategory, setMainCategory] = useState('all'); // 'all' | 'pertanian' | 'peternakan'
  const [subCategory, setSubCategory] = useState('all');
  const [stockFilter, setStockFilter] = useState('all'); // 'all' | 'low' | 'out'
  const [scannerMode, setScannerMode] = useState(null); // 'search' | 'form' | null
  const [detailProduct, setDetailProduct] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [showBarcodePreview, setShowBarcodePreview] = useState(false);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [newCatParent, setNewCatParent] = useState('pertanian');
  const [newCatLabel, setNewCatLabel] = useState('');
  const [newCatEmoji, setNewCatEmoji] = useState('🌾');

  const getStock = (productId) => stocks[`${activeBranch.id}_${productId}`] ?? 0;

  const counts = useMemo(() => {
    let low = 0;
    let out = 0;
    products.forEach((p) => {
      const s = getStock(p.id);
      if (s <= 0) out++;
      else if (s <= (p.minStock || 5)) low++;
    });
    return { total: products.length, low, out };
  }, [products, stocks, activeBranch.id]);

  const allCategories = useMemo(
    () => buildCategoryCatalog(customCategories),
    [customCategories]
  );

  const pertanianSubs = useMemo(
    () => allCategories.filter((c) => c.parent === 'pertanian'),
    [allCategories]
  );
  const peternakanSubs = useMemo(
    () => allCategories.filter((c) => c.parent === 'peternakan'),
    [allCategories]
  );
  const lainnyaSubs = useMemo(
    () => allCategories.filter((c) => c.parent === 'lainnya'),
    [allCategories]
  );

  const activeSubcategories = useMemo(() => {
    if (mainCategory === 'pertanian') {
      return [{ id: 'all', label: 'Semua Pertanian', emoji: '🌾' }, ...pertanianSubs];
    }
    if (mainCategory === 'peternakan') {
      return [{ id: 'all', label: 'Semua Peternakan', emoji: '🐄' }, ...peternakanSubs];
    }
    return [];
  }, [mainCategory, pertanianSubs, peternakanSubs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const s = getStock(p.id);
      const parent = getParentCategory(p.category, customCategories);
      if (mainCategory !== 'all' && parent !== mainCategory) return false;
      if (mainCategory !== 'all' && subCategory !== 'all' && p.category !== subCategory) return false;
      if (stockFilter === 'low' && !(s > 0 && s <= (p.minStock || 5))) return false;
      if (stockFilter === 'out' && s > 0) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !(p.barcode && p.barcode.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [products, mainCategory, subCategory, stockFilter, search, stocks, activeBranch.id, customCategories]);

  const handleAddCategorySubmit = (e) => {
    e.preventDefault();
    const clean = newCatLabel.trim();
    if (!clean) return;
    onAddCustomCategory?.({
      label: clean,
      emoji: newCatEmoji.trim() || '🏷️',
      parent: newCatParent,
    });
    setNewCatLabel('');
  };

  const openNewProductForm = (prefillBarcode = '') => {
    setDetailProduct(null);
    setShowBarcodePreview(false);
    setEditingProduct({
      id: null,
      barcode: prefillBarcode || generateBarcodeValue(products),
      name: '',
      category: 'benih',
      image: '/images/mapan-05-original.jpg',
      description: '',
      unit: 'Pcs',
      priceModal: '',
      priceWholesale: '',
      priceRetail: '',
      minStock: 5,
      stock: 0,
    });
  };

  const openEditForm = (product) => {
    setDetailProduct(null);
    setShowBarcodePreview(false);
    setEditingProduct({
      ...product,
      description: product.description || '',
      stock: getStock(product.id),
    });
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;
    setUploadingPhoto(true);
    try {
      const compressed = await compressImageFile(file, 420, 0.74);
      setEditingProduct((prev) => (prev ? { ...prev, image: compressed } : prev));
    } catch {
      alert('Gagal memproses foto. Coba pilih gambar lain.');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleDeleteClick = (product) => {
    if (!product?.id) return;
    if (!window.confirm(`Hapus produk "${product.name}"? Stok produk ini di semua cabang juga akan dihapus.`)) {
      return;
    }
    onDeleteProduct?.(product.id);
    if (editingProduct?.id === product.id) setEditingProduct(null);
    if (detailProduct?.id === product.id) setDetailProduct(null);
  };

  const handleBarcodeSearch = (code) => {
    const found = products.find((p) => p.barcode?.toLowerCase() === code.toLowerCase());
    if (found) {
      setSearch(found.barcode);
      setDetailProduct(found);
    } else if (role === 'owner') {
      if (window.confirm(`Barcode "${code}" belum terdaftar. Tambah sebagai produk baru?`)) {
        openNewProductForm(code);
      }
    } else {
      alert(`Barcode "${code}" belum terdaftar. Hubungi Owner untuk menambah produk baru.`);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!editingProduct.name.trim()) return;
    onSaveProduct(editingProduct);
    setEditingProduct(null);
  };

  const detailStock = detailProduct ? getStock(detailProduct.id) : 0;
  const detailMeta = detailProduct ? getCategoryMeta(detailProduct.category, customCategories) : null;
  const detailParentLabel =
    detailMeta?.parent === 'peternakan'
      ? '🐄 Peternakan'
      : detailMeta?.parent === 'pertanian'
      ? '🌾 Pertanian'
      : '📦 Lainnya';

  return (
    <div className="space-y-4 pb-16">
      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <button
          onClick={() => setStockFilter('all')}
          className={`text-left p-3 sm:p-4 rounded-2xl border transition ${
            stockFilter === 'all'
              ? 'bg-agri-50 border-agri-500 shadow-sm'
              : 'bg-white border-gray-200'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] sm:text-xs font-bold text-gray-500">
            <span className="truncate">Total Produk</span>
            <PackageCheck className="w-4 h-4 text-agri-600 shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-gray-900 mt-1">{counts.total}</p>
        </button>

        <button
          onClick={() => setStockFilter('low')}
          className={`text-left p-3 sm:p-4 rounded-2xl border transition ${
            stockFilter === 'low'
              ? 'bg-amber-50 border-amber-500 shadow-sm'
              : 'bg-white border-gray-200'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] sm:text-xs font-bold text-amber-700">
            <span className="truncate">Low Stock</span>
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-amber-700 mt-1">{counts.low}</p>
        </button>

        <button
          onClick={() => setStockFilter('out')}
          className={`text-left p-3 sm:p-4 rounded-2xl border transition ${
            stockFilter === 'out'
              ? 'bg-red-50 border-red-500 shadow-sm'
              : 'bg-white border-gray-200'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] sm:text-xs font-bold text-red-700">
            <span className="truncate">Stok Habis</span>
            <PackageX className="w-4 h-4 text-red-500 shrink-0" />
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-red-600 mt-1">{counts.out}</p>
        </button>
      </div>

      {/* Filter & Actions */}
      <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-gray-200 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari barang atau barcode..."
                className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-agri-500"
              />
            </div>

            <button
              onClick={() => setScannerMode('search')}
              className="px-3.5 py-2 bg-agri-900 hover:bg-agri-800 text-white font-bold rounded-xl text-xs flex items-center gap-1.5"
            >
              <ScanBarcode className="w-4 h-4 text-amber-400" />
              Scan
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {role === 'owner' && (
              <>
                <button
                  onClick={() => setCategoryModalOpen(true)}
                  className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-sm"
                >
                  <FolderPlus className="w-4 h-4" />
                  Tambah Kategori
                </button>
                <button
                  onClick={() => openNewProductForm()}
                  className="hidden sm:inline-flex px-4 py-2 bg-agri-700 hover:bg-agri-800 text-white font-bold rounded-xl text-xs items-center gap-1.5 shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  Tambah Produk Baru
                </button>
              </>
            )}
          </div>
        </div>

        {/* 3 Kategori Utama + Subkategori */}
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

      {/* Product List: Card View di HP (< md), Tabel di Tablet & Desktop (>= md) */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="md:hidden divide-y divide-gray-100">
          {filtered.map((p) => {
            const stock = getStock(p.id);
            return (
              <div
                key={p.id}
                onClick={() => setDetailProduct(p)}
                className="p-3.5 flex gap-3 items-start cursor-pointer active:bg-gray-50 transition"
              >
                <img
                  src={p.image || '/images/mapan-05-original.jpg'}
                  alt={p.name}
                  onError={(e) => {
                    e.currentTarget.src = '/images/mapan-05-original.jpg';
                  }}
                  className="w-16 h-16 rounded-xl object-cover border border-gray-200 shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-gray-900 leading-snug">
                        {p.name}
                      </p>
                      <p className="text-[10px] font-mono text-gray-400 mt-0.5">
                        {p.barcode} • {getCategoryLabel(p.category, customCategories)}
                      </p>
                    </div>
                    {role === 'owner' && (
                      <div
                        className="flex items-center gap-1 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => openEditForm(p)}
                          className="px-2.5 py-1.5 bg-gray-100 hover:bg-agri-100 text-gray-700 rounded-lg text-[11px] font-bold"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteClick(p)}
                          className="p-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg"
                          title="Hapus Produk"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Detail Harga: Kasir hanya melihat Harga Eceran & Harga Tengkulak; Owner melihat Harga Beli juga */}
                  <div
                    className={`grid gap-1.5 bg-gray-50 p-2 rounded-xl border border-gray-100 text-[10px] ${
                      role === 'owner' ? 'grid-cols-3' : 'grid-cols-2'
                    }`}
                  >
                    <div>
                      <span className="text-gray-400 block">Harga Eceran</span>
                      <span className="font-extrabold text-agri-700">
                        {formatRupiah(p.priceRetail)}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 block">Harga Tengkulak</span>
                      <span className="font-extrabold text-gray-900">
                        {formatRupiah(p.priceWholesale)}
                      </span>
                    </div>
                    {role === 'owner' && (
                      <div>
                        <span className="text-gray-400 block">Harga Beli</span>
                        <span className="font-bold text-gray-600">
                          {formatRupiah(p.priceModal)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-[11px] font-semibold text-gray-500">
                      Stok ({p.unit || 'Pcs'}) • <span className="text-agri-700 underline">Tap detail</span>
                    </span>

                    <div
                      className="inline-flex items-center gap-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {role === 'owner' && (
                        <button
                          onClick={() => onAdjustStock(p.id, Math.max(0, stock - 1))}
                          className="w-7 h-7 rounded-lg bg-gray-100 font-bold text-xs"
                        >
                          -
                        </button>
                      )}
                      <span
                        className={`min-w-[34px] text-center px-2 py-0.5 rounded-full font-extrabold text-[11px] ${
                          stock <= 0
                            ? 'bg-red-100 text-red-700'
                            : stock <= (p.minStock || 5)
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-agri-100 text-agri-800'
                        }`}
                      >
                        {stock}
                      </span>
                      {role === 'owner' && (
                        <button
                          onClick={() => onAdjustStock(p.id, stock + 1)}
                          className="w-7 h-7 rounded-lg bg-gray-100 font-bold text-xs"
                        >
                          +
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-500 uppercase text-[11px] border-b border-gray-200">
              <tr>
                <th className="px-4 py-3">Produk</th>
                <th className="px-4 py-3">Barcode</th>
                <th className="px-4 py-3 text-right">Harga Eceran</th>
                <th className="px-4 py-3 text-right">Harga Tengkulak</th>
                {role === 'owner' && (
                  <th className="px-4 py-3 text-right">Harga Beli (Supplier)</th>
                )}
                <th className="px-4 py-3 text-center">Stok ({activeBranch.name})</th>
                {role === 'owner' && <th className="px-4 py-3 text-center">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((p) => {
                const stock = getStock(p.id);
                return (
                  <tr
                    key={p.id}
                    onClick={() => setDetailProduct(p)}
                    className="hover:bg-agri-50/40 cursor-pointer transition"
                  >
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={p.image || '/images/mapan-05-original.jpg'}
                          alt={p.name}
                          onError={(e) => {
                            e.currentTarget.src = '/images/mapan-05-original.jpg';
                          }}
                          className="w-10 h-10 rounded-lg object-cover border border-gray-200 shrink-0"
                        />
                        <div>
                          <p className="font-bold text-gray-800 leading-snug">{p.name}</p>
                          <span className="text-[10px] text-gray-500 font-semibold">
                            {getCategoryLabel(p.category, customCategories)}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-gray-600">{p.barcode}</td>
                    <td className="px-4 py-2.5 text-right font-extrabold text-agri-700">
                      {formatRupiah(p.priceRetail)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold text-gray-900">
                      {formatRupiah(p.priceWholesale)}
                    </td>
                    {role === 'owner' && (
                      <td className="px-4 py-2.5 text-right text-gray-600 font-semibold">
                        {formatRupiah(p.priceModal)}
                      </td>
                    )}
                    <td
                      className="px-4 py-2.5 text-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        {role === 'owner' && (
                          <button
                            onClick={() => onAdjustStock(p.id, Math.max(0, stock - 1))}
                            className="w-6 h-6 rounded bg-gray-100 hover:bg-gray-200 font-bold"
                          >
                            -
                          </button>
                        )}
                        <span
                          className={`min-w-[36px] px-2 py-0.5 rounded-full font-extrabold text-[11px] ${
                            stock <= 0
                              ? 'bg-red-100 text-red-700'
                              : stock <= (p.minStock || 5)
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-agri-100 text-agri-800'
                          }`}
                        >
                          {stock}
                        </span>
                        {role === 'owner' && (
                          <button
                            onClick={() => onAdjustStock(p.id, stock + 1)}
                            className="w-6 h-6 rounded bg-gray-100 hover:bg-gray-200 font-bold"
                          >
                            +
                          </button>
                        )}
                      </div>
                    </td>
                    {role === 'owner' && (
                      <td
                        className="px-4 py-2.5 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => openEditForm(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-100 hover:bg-agri-100 text-gray-700 hover:text-agri-800 rounded-lg font-semibold"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteClick(p)}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg font-semibold"
                            title="Hapus Produk"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Hapus
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Lingkaran Hijau Tambah Barang di Pojok Kanan Bawah (Khusus Owner) */}
      {role === 'owner' && (
        <button
          onClick={() => openNewProductForm()}
          aria-label="Tambah Produk Baru"
          title="Tambah Produk Baru"
          className="fixed bottom-20 right-4 md:bottom-7 md:right-7 z-30 w-14 h-14 rounded-full bg-agri-700 hover:bg-agri-800 active:scale-95 text-white shadow-xl shadow-agri-900/25 border-2 border-white flex items-center justify-center transition"
        >
          <Plus className="w-7 h-7 stroke-[2.5]" />
        </button>
      )}

      {/* Bottom Sheet Detail Produk (Persis aplikasi Om Andri sebelumnya: Foto, Kategori, Stok, 3 Harga, Deskripsi, Edit & Hapus) */}
      {detailProduct && (
        <div
          onClick={() => setDetailProduct(null)}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden animate-in"
          >
            {/* Drag Handle Bar */}
            <div className="pt-3 pb-1 flex justify-center shrink-0">
              <div className="w-10 h-1.5 rounded-full bg-gray-300" />
            </div>

            <div className="px-5 pb-5 pt-2 overflow-y-auto custom-scrollbar space-y-4">
              {/* Foto Produk Besar */}
              <div className="w-full h-56 sm:h-60 rounded-2xl overflow-hidden border border-gray-200 bg-gray-100">
                <img
                  src={detailProduct.image || '/images/mapan-05-original.jpg'}
                  alt={detailProduct.name}
                  onError={(e) => {
                    e.currentTarget.src = '/images/mapan-05-original.jpg';
                  }}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Badge Kategori & Status Stok */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="px-3 py-1.5 rounded-xl bg-agri-800 text-white text-xs font-bold inline-flex items-center gap-1.5">
                  <span>{detailParentLabel}</span>
                  <span className="opacity-75">•</span>
                  <span>
                    {detailMeta?.emoji} {detailMeta?.label}
                  </span>
                </span>

                <span
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 ${
                    detailStock <= 0
                      ? 'bg-red-50 text-red-700 border-red-200'
                      : detailStock <= (detailProduct.minStock || 5)
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-agri-50 text-agri-800 border-agri-200'
                  }`}
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>
                    {detailStock} •{' '}
                    {detailStock <= 0
                      ? 'Out of Stock'
                      : detailStock <= (detailProduct.minStock || 5)
                      ? 'Low Stock'
                      : 'Stok Aman'}
                  </span>
                </span>
              </div>

              {/* Nama Produk & Barcode */}
              <div>
                <h2 className="text-xl font-extrabold text-gray-900 leading-tight">
                  {detailProduct.name}
                </h2>
                <p className="text-[11px] font-mono text-gray-400 mt-0.5">
                  Barcode: {detailProduct.barcode} • Satuan: {detailProduct.unit || 'Pcs'}
                </p>
              </div>

              {/* Kartu Detail 3 Harga */}
              <div className="p-3.5 rounded-2xl bg-[#f3f6f1] border border-gray-200 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white border border-gray-200 flex items-center justify-center text-agri-700 shrink-0">
                  <Banknote className="w-5 h-5" />
                </div>
                <div className="flex-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-gray-500">Harga Eceran</span>
                    <span className="text-base font-black text-agri-700">
                      {formatRupiah(detailProduct.priceRetail)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-gray-500">Harga Tengkulak</span>
                    <span className="text-sm font-extrabold text-gray-900">
                      {formatRupiah(detailProduct.priceWholesale)}
                    </span>
                  </div>
                  {role === 'owner' && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-gray-500">
                        Harga Beli (Supplier)
                      </span>
                      <span className="text-sm font-bold text-gray-700">
                        {formatRupiah(detailProduct.priceModal)}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Deskripsi Produk */}
              <div className="space-y-1.5">
                <h3 className="text-xs font-extrabold text-gray-700 uppercase tracking-wide">
                  Deskripsi
                </h3>
                <div className="p-3.5 rounded-2xl bg-[#f3f6f1] border border-gray-200 text-xs sm:text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                  {detailProduct.description?.trim()
                    ? detailProduct.description
                    : 'Belum ada deskripsi produk.'}
                </div>
              </div>

              {/* Tombol Edit Produk & Hapus (Khusus Owner) */}
              {role === 'owner' ? (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => openEditForm(detailProduct)}
                    className="py-3 px-4 rounded-2xl border-2 border-agri-700 bg-white hover:bg-agri-50 text-agri-800 font-extrabold text-sm flex items-center justify-center gap-2 transition"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>Edit Produk</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteClick(detailProduct)}
                    className="py-3 px-4 rounded-2xl bg-red-500 hover:bg-red-600 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm transition"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Hapus</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setDetailProduct(null)}
                  className="w-full py-3 px-4 rounded-2xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-extrabold text-sm transition"
                >
                  Tutup
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Produk — Khusus Owner */}
      {editingProduct && role === 'owner' && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-[#f7f8f5] rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden max-h-[94vh] flex flex-col">
            {/* Header Simpel */}
            <div className="bg-white px-4 py-3.5 border-b border-gray-200 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-700"
                aria-label="Kembali"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <h3 className="font-extrabold text-base text-gray-900">
                {editingProduct.id ? 'Edit Produk' : 'Tambah Produk'}
              </h3>
              <div className="w-9" />
            </div>

            <form
              onSubmit={handleFormSubmit}
              className="p-4 sm:p-5 space-y-4 text-xs overflow-y-auto custom-scrollbar flex-1"
            >
              {/* Foto Produk (Ketuk untuk tambah/ganti foto) */}
              <div className="space-y-2">
                <label className="w-full flex flex-col items-center justify-center bg-white border-2 border-dashed border-agri-300 hover:border-agri-600 rounded-2xl p-3 cursor-pointer transition relative overflow-hidden">
                  <div className="w-28 h-28 rounded-xl overflow-hidden bg-gray-100 border border-gray-200 relative mb-2">
                    <img
                      src={editingProduct.image || '/images/mapan-05-original.jpg'}
                      alt="Foto Produk"
                      onError={(e) => {
                        e.currentTarget.src = '/images/mapan-05-original.jpg';
                      }}
                      className="w-full h-full object-cover"
                    />
                    {uploadingPhoto && (
                      <div className="absolute inset-0 bg-black/50 text-white text-[11px] font-bold flex items-center justify-center">
                        Memproses...
                      </div>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-agri-800">
                    <Camera className="w-4 h-4" />
                    Ketuk untuk tambah / ganti foto produk
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                </label>
                {editingProduct.image && editingProduct.image !== '/images/mapan-05-original.jpg' && (
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() =>
                        setEditingProduct({
                          ...editingProduct,
                          image: '/images/mapan-05-original.jpg',
                        })
                      }
                      className="text-[11px] text-gray-500 hover:text-red-600 inline-flex items-center gap-1 font-semibold"
                    >
                      <RotateCcw className="w-3 h-3" /> Kembalikan ke foto default
                    </button>
                  </div>
                )}
              </div>

              {/* Nama Produk */}
              <div className="space-y-1.5">
                <label className="font-extrabold text-gray-800 text-sm block">Nama Produk</label>
                <input
                  type="text"
                  required
                  value={editingProduct.name}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  placeholder="Contoh: Fenite 100ml"
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-2xl text-sm font-semibold outline-none focus:ring-2 focus:ring-agri-500"
                />
              </div>

              {/* Jenis Produk */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-2 space-y-1.5">
                  <label className="font-extrabold text-gray-800 text-sm block">Jenis Produk</label>
                  <div className="relative">
                    <Shapes className="w-4 h-4 text-agri-700 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={editingProduct.category}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          category: e.target.value,
                          parentCategory: getParentCategory(e.target.value, customCategories),
                        })
                      }
                      className="w-full pl-10 pr-8 py-3 bg-white border border-gray-200 rounded-2xl text-xs sm:text-sm font-semibold appearance-none outline-none focus:ring-2 focus:ring-agri-500"
                    >
                      <optgroup label="🌾 Pertanian">
                        {pertanianSubs.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.emoji} {c.label}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="🐄 Peternakan">
                        {peternakanSubs.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.emoji} {c.label}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="📦 Lainnya">
                        {lainnyaSubs.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.emoji} {c.label}
                          </option>
                        ))}
                      </optgroup>
                    </select>
                    <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-extrabold text-gray-800 text-sm block">Satuan</label>
                  <input
                    type="text"
                    value={editingProduct.unit}
                    onChange={(e) => setEditingProduct({ ...editingProduct, unit: e.target.value })}
                    placeholder="Pcs/Botol"
                    className="w-full px-3 py-3 bg-white border border-gray-200 rounded-2xl text-xs sm:text-sm font-semibold outline-none focus:ring-2 focus:ring-agri-500"
                  />
                </div>
              </div>

              {/* Harga (Rp): Format persis screenshot (Harga Beli (Supplier), Harga Tengkulak, Harga Eceran) */}
              <div className="space-y-2">
                <label className="font-extrabold text-gray-800 text-sm block">Harga (Rp)</label>

                <div className="relative">
                  <Wallet className="w-4 h-4 text-agri-700 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    min="0"
                    placeholder="Harga Beli (Supplier)"
                    value={editingProduct.priceModal}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, priceModal: e.target.value })
                    }
                    className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-2xl text-sm font-semibold outline-none focus:ring-2 focus:ring-agri-500"
                  />
                </div>

                <div className="relative">
                  <Store className="w-4 h-4 text-agri-700 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    min="0"
                    placeholder="Harga Tengkulak"
                    value={editingProduct.priceWholesale}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        priceWholesale: e.target.value,
                      })
                    }
                    className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-2xl text-sm font-semibold outline-none focus:ring-2 focus:ring-agri-500"
                  />
                </div>

                <div className="relative">
                  <ShoppingBag className="w-4 h-4 text-agri-700 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="Harga Eceran"
                    value={editingProduct.priceRetail}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, priceRetail: e.target.value })
                    }
                    className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-2xl text-sm font-bold outline-none focus:ring-2 focus:ring-agri-500"
                  />
                </div>
              </div>

              {/* Jumlah Stok Stepper Card (Persis screenshot 3) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-extrabold text-gray-800 text-sm">
                    Jumlah Stok ({activeBranch.name})
                  </label>
                  <div className="flex items-center gap-1.5 text-[11px] text-gray-500">
                    <span>Min. Stok:</span>
                    <input
                      type="number"
                      min="1"
                      value={editingProduct.minStock}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, minStock: e.target.value })
                      }
                      className="w-12 px-1.5 py-0.5 bg-white border border-gray-200 rounded-lg text-center font-bold text-gray-700"
                    />
                  </div>
                </div>

                <div className="bg-white border border-gray-200 rounded-2xl p-3 flex items-center justify-between gap-4 max-w-xs mx-auto">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingProduct({
                        ...editingProduct,
                        stock: Math.max(0, (Number(editingProduct.stock) || 0) - 1),
                      })
                    }
                    className="w-14 h-12 rounded-xl bg-gray-200 hover:bg-gray-300 active:scale-95 flex items-center justify-center text-gray-700 transition"
                  >
                    <Minus className="w-5 h-5" />
                  </button>

                  <div className="text-center flex-1">
                    <input
                      type="number"
                      min="0"
                      value={editingProduct.stock}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, stock: e.target.value })
                      }
                      className="w-full text-center text-2xl font-black text-agri-800 bg-transparent outline-none"
                    />
                    <span className="text-[11px] font-semibold text-gray-500 block -mt-0.5">
                      Stock
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setEditingProduct({
                        ...editingProduct,
                        stock: (Number(editingProduct.stock) || 0) + 1,
                      })
                    }
                    className="w-14 h-12 rounded-xl bg-agri-800 hover:bg-agri-900 active:scale-95 flex items-center justify-center text-white transition"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Deskripsi (Opsional) */}
              <div className="space-y-1.5">
                <label className="font-extrabold text-gray-800 text-sm block">
                  Deskripsi (Opsional)
                </label>
                <textarea
                  rows={4}
                  value={editingProduct.description || ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, description: e.target.value })
                  }
                  placeholder="Masukkan deskripsi produk..."
                  className="w-full px-4 py-3 bg-white border border-gray-200 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-agri-500 resize-y"
                />
              </div>

              {/* Barcode (Scan / Acak) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-extrabold text-gray-800 text-xs">Kode Barcode</label>
                  <button
                    type="button"
                    onClick={() => setShowBarcodePreview((v) => !v)}
                    className="text-[11px] font-bold text-agri-700 hover:underline"
                  >
                    {showBarcodePreview ? 'Sembunyikan Barcode' : 'Lihat Gambar Barcode'}
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={editingProduct.barcode}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, barcode: e.target.value })
                    }
                    className="flex-1 px-3 py-2.5 bg-white border border-gray-200 rounded-xl font-mono focus:ring-2 focus:ring-agri-500 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setScannerMode('form')}
                    className="px-3 py-2.5 bg-agri-900 text-white rounded-xl font-bold flex items-center gap-1"
                  >
                    <ScanBarcode className="w-4 h-4 text-amber-400" />
                    Scan
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingProduct({
                        ...editingProduct,
                        barcode: generateBarcodeValue(products),
                      })
                    }
                    className="px-3 py-2.5 bg-white border border-gray-200 hover:bg-gray-100 text-gray-700 rounded-xl font-bold"
                    title="Buat barcode otomatis"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
                {showBarcodePreview && editingProduct.barcode && (
                  <div className="mt-2 p-2 bg-white rounded-xl border border-gray-200 flex justify-center">
                    <BarcodeBadge value={editingProduct.barcode} />
                  </div>
                )}
              </div>

              {/* Footer Tombol Simpan / Hapus */}
              <div className="pt-2 flex items-center justify-between gap-2.5">
                {editingProduct.id && (
                  <button
                    type="button"
                    onClick={() => handleDeleteClick(editingProduct)}
                    className="px-4 py-3 bg-red-50 hover:bg-red-100 text-red-700 font-extrabold rounded-2xl inline-flex items-center gap-1.5 border border-red-200"
                  >
                    <Trash2 className="w-4 h-4" />
                    Hapus
                  </button>
                )}
                <button
                  type="submit"
                  className="flex-1 py-3 px-5 bg-agri-800 hover:bg-agri-900 text-white font-extrabold rounded-2xl text-sm shadow-md transition"
                >
                  Simpan Produk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah & Kelola Kategori (Khusus Owner) */}
      {categoryModalOpen && role === 'owner' && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden my-auto">
            <div className="bg-amber-600 text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <FolderPlus className="w-4 h-4" />
                <span>Tambah Kategori Baru (Owner)</span>
              </div>
              <button
                onClick={() => setCategoryModalOpen(false)}
                className="p-1 hover:bg-white/10 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <form onSubmit={handleAddCategorySubmit} className="space-y-3">
                <div>
                  <label className="font-bold text-gray-700 block mb-1">Masuk ke Kelompok Utama</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'pertanian', label: '🌾 Pertanian' },
                      { id: 'peternakan', label: '🐄 Peternakan' },
                      { id: 'lainnya', label: '📦 Lainnya' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setNewCatParent(opt.id)}
                        className={`py-2 px-2 rounded-xl border font-bold transition ${
                          newCatParent === opt.id
                            ? 'bg-agri-700 text-white border-agri-700'
                            : 'bg-gray-50 text-gray-700 border-gray-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="font-bold text-gray-700 block mb-1">Pilih Lambang Emoji</label>
                  <div className="flex items-center gap-2 mb-2">
                    <input
                      type="text"
                      value={newCatEmoji}
                      onChange={(e) => setNewCatEmoji(e.target.value)}
                      maxLength={4}
                      className="w-16 text-center text-lg py-1.5 border border-gray-300 rounded-xl"
                    />
                    <span className="text-[11px] text-gray-500">
                      Ketik emoji atau pilih cepat di bawah:
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 p-2 bg-gray-50 rounded-xl border border-gray-200 max-h-28 overflow-y-auto">
                    {EMOJI_PRESETS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setNewCatEmoji(em)}
                        className={`w-8 h-8 rounded-lg text-base flex items-center justify-center transition ${
                          newCatEmoji === em
                            ? 'bg-amber-200 ring-2 ring-amber-500'
                            : 'hover:bg-white'
                        }`}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="font-bold text-gray-700 block mb-1">Nama Kategori Baru</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={newCatLabel}
                      onChange={(e) => setNewCatLabel(e.target.value)}
                      placeholder="Contoh: Pakan Bebek / Alat Panen"
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-xl outline-none focus:ring-2 focus:ring-agri-500"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-agri-700 hover:bg-agri-800 text-white font-bold rounded-xl shrink-0"
                    >
                      Tambah
                    </button>
                  </div>
                </div>
              </form>

              <div className="pt-3 border-t border-gray-200 space-y-2">
                <p className="font-bold text-gray-700">
                  Kategori Tambahan Owner ({customCategories.length}):
                </p>
                {customCategories.length === 0 ? (
                  <p className="text-gray-400 text-[11px]">
                    Belum ada kategori tambahan. Kategori baru yang ditambah Owner otomatis muncul di
                    Kasir &amp; sinkron ke Cloud.
                  </p>
                ) : (
                  <div className="max-h-36 overflow-y-auto space-y-1.5 custom-scrollbar">
                    {customCategories.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between px-3 py-2 bg-gray-50 rounded-xl border border-gray-200"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-base">{c.emoji}</span>
                          <div>
                            <p className="font-bold text-gray-800">{c.label}</p>
                            <p className="text-[10px] text-gray-400 uppercase">{c.parent}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteCustomCategory?.(c.id)}
                          className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg"
                          title="Hapus kategori tambahan"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <BarcodeScannerModal
        isOpen={Boolean(scannerMode)}
        onClose={() => setScannerMode(null)}
        onScan={(code) => {
          if (scannerMode === 'form' && editingProduct) {
            setEditingProduct({ ...editingProduct, barcode: code });
          } else {
            handleBarcodeSearch(code);
          }
        }}
        title={
          scannerMode === 'form'
            ? 'Scan Barcode Kemasan Produk'
            : 'Scan Barcode untuk Cari / Input Barang'
        }
      />
    </div>
  );
}
