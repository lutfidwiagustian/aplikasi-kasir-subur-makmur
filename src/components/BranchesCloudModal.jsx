import React, { useEffect, useState } from 'react';
import {
  X,
  Building2,
  Cloud,
  CloudOff,
  UploadCloud,
  DownloadCloud,
  Plus,
  CheckCircle2,
  Lock,
  RotateCcw,
  Eye,
  EyeOff,
  Trash2,
  Pencil,
} from 'lucide-react';
import { normalizeSupabaseUrl } from '../services/storageService';

export default function BranchesCloudModal({
  isOpen,
  onClose,
  role,
  branches,
  activeBranchId,
  onSelectBranch,
  onAddBranch,
  onUpdateBranch,
  onDeleteBranch,
  cloudConfig,
  onSaveCloudConfig,
  onPushCloud,
  onPullCloud,
  syncStatus,
  authConfig,
  onSaveAuthConfig,
  onResetReports,
}) {
  const [branchName, setBranchName] = useState('');
  const [branchAddress, setBranchAddress] = useState('');
  const [branchPhone, setBranchPhone] = useState('');
  const [editingBranchId, setEditingBranchId] = useState(null);
  const [editBranchName, setEditBranchName] = useState('');
  const [editBranchAddress, setEditBranchAddress] = useState('');
  const [editBranchPhone, setEditBranchPhone] = useState('');
  const [url, setUrl] = useState(cloudConfig?.url || '');
  const [anonKey, setAnonKey] = useState(cloudConfig?.anonKey || '');
  const [showKey, setShowKey] = useState(false);
  const [ownerName, setOwnerName] = useState(authConfig?.ownerName || 'Om Andri (Owner)');
  const [cashierName, setCashierName] = useState(authConfig?.cashierName || 'Kasir Toko');
  const [ownerPassword, setOwnerPassword] = useState(authConfig?.ownerPassword || '');
  const [cashierPassword, setCashierPassword] = useState(authConfig?.cashierPassword || '');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setUrl(cloudConfig?.url || '');
    setAnonKey(cloudConfig?.anonKey || '');
    setOwnerName(authConfig?.ownerName || 'Om Andri (Owner)');
    setCashierName(authConfig?.cashierName || 'Kasir Toko');
    setOwnerPassword(authConfig?.ownerPassword || '');
    setCashierPassword(authConfig?.cashierPassword || '');
    setEditingBranchId(null);
    setMsg('');
  }, [isOpen, cloudConfig, authConfig]);

  if (!isOpen) return null;

  const isOwner = role === 'owner';
  const isCloudReady = Boolean(url.trim() && anonKey.trim());

  const handleAddBranch = (e) => {
    e.preventDefault();
    if (!branchName.trim()) return;
    onAddBranch({
      name: branchName.trim(),
      address: branchAddress.trim(),
      phone: branchPhone.trim(),
    });
    setBranchName('');
    setBranchAddress('');
    setBranchPhone('');
    setMsg('Cabang baru berhasil ditambahkan! Seluruh katalog produk otomatis tersedia di cabang ini.');
  };

  const startEditBranch = (branch) => {
    setEditingBranchId(branch.id);
    setEditBranchName(branch.name || '');
    setEditBranchAddress(branch.address || '');
    setEditBranchPhone(branch.phone || '');
  };

  const handleSaveEditBranch = (e) => {
    e.preventDefault();
    if (!editingBranchId || !editBranchName.trim() || !onUpdateBranch) return;
    onUpdateBranch({
      id: editingBranchId,
      name: editBranchName.trim(),
      address: editBranchAddress.trim(),
      phone: editBranchPhone.trim(),
    });
    setEditingBranchId(null);
    setMsg('Data cabang berhasil diperbarui.');
  };

  const handleSaveCloud = async (e) => {
    e.preventDefault();
    const cleanUrl = normalizeSupabaseUrl(url);
    setUrl(cleanUrl);
    try {
      await onSaveCloudConfig({ url: cleanUrl, anonKey: anonKey.trim() });
      setMsg('Koneksi Cloud Supabase tersimpan & data langsung disinkronkan!');
    } catch (err) {
      setMsg(
        `Tersimpan, namun gagal tarik data Cloud: ${
          err?.message || 'Periksa URL / Key / status project di supabase.com'
        }`
      );
    }
  };

  const handleSavePasswords = (e) => {
    e.preventDefault();
    if (!ownerPassword.trim() || !cashierPassword.trim()) {
      setMsg('Password Owner dan Kasir tidak boleh kosong.');
      return;
    }
    onSaveAuthConfig({
      ownerName: ownerName.trim() || 'Om Andri (Owner)',
      cashierName: cashierName.trim() || 'Kasir Toko',
      ownerPassword: ownerPassword.trim(),
      cashierPassword: cashierPassword.trim(),
    });
    setMsg('Password & nama akun Owner/Kasir berhasil diperbarui.');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden my-auto">
        <div className="bg-agri-900 text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-sm">
            <Building2 className="w-4 h-4 text-amber-400" />
            <span>{isOwner ? 'Cabang, Password & Cloud (Owner)' : 'Pilih Cabang Toko'}</span>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-6 max-h-[80vh] overflow-y-auto custom-scrollbar text-xs">
          {msg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{msg}</span>
            </div>
          )}

          {/* Bagian 1: Cabang */}
          <div className="space-y-3">
            <h4 className="text-sm font-extrabold text-gray-800 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-agri-700" />
              Daftar Cabang / Tablet Kasir
            </h4>
            <p className="text-gray-500">
              Pilih cabang aktif perangkat ini.{' '}
              <strong>Semua 50+ produk &amp; foto otomatis tersedia</strong> di tiap cabang tanpa upload ulang.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {branches.map((b) =>
                editingBranchId === b.id ? (
                  <form
                    key={b.id}
                    onSubmit={handleSaveEditBranch}
                    className="p-3 rounded-xl border border-amber-400 bg-amber-50/70 space-y-2"
                  >
                    <p className="text-[11px] font-bold text-amber-900">Edit Cabang</p>
                    <input
                      type="text"
                      required
                      value={editBranchName}
                      onChange={(e) => setEditBranchName(e.target.value)}
                      placeholder="Nama Cabang"
                      className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg bg-white outline-none text-xs"
                    />
                    <input
                      type="text"
                      value={editBranchAddress}
                      onChange={(e) => setEditBranchAddress(e.target.value)}
                      placeholder="Alamat singkat"
                      className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg bg-white outline-none text-xs"
                    />
                    <input
                      type="text"
                      value={editBranchPhone}
                      onChange={(e) => setEditBranchPhone(e.target.value)}
                      placeholder="No. Telp / WA"
                      className="w-full px-2.5 py-1.5 border border-gray-300 rounded-lg bg-white outline-none text-xs"
                    />
                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="submit"
                        className="px-3 py-1.5 bg-agri-700 hover:bg-agri-800 text-white font-bold rounded-lg text-[11px]"
                      >
                        Simpan
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingBranchId(null)}
                        className="px-3 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold rounded-lg text-[11px]"
                      >
                        Batal
                      </button>
                    </div>
                  </form>
                ) : (
                  <div
                    key={b.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onSelectBranch(b.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectBranch(b.id);
                      }
                    }}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      b.id === activeBranchId
                        ? 'bg-agri-50 border-agri-600 ring-1 ring-agri-600'
                        : 'bg-gray-50 border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-gray-900">{b.name}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        {b.id === activeBranchId && (
                          <span className="px-2 py-0.5 bg-agri-700 text-white rounded-full text-[10px] font-bold">
                            Aktif
                          </span>
                        )}
                        {isOwner && onUpdateBranch && (
                          <button
                            type="button"
                            title={`Edit cabang ${b.name}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              startEditBranch(b);
                            }}
                            className="p-1 rounded-lg text-gray-500 hover:text-agri-700 hover:bg-agri-50 transition"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {isOwner && branches.length > 1 && onDeleteBranch && (
                          <button
                            type="button"
                            title={`Hapus cabang ${b.name}`}
                            onClick={async (e) => {
                              e.stopPropagation();
                              if (
                                !window.confirm(
                                  `Hapus cabang "${b.name}"? Data stok di cabang ini akan dihapus, sedangkan riwayat transaksi lama tetap tersimpan.`
                                )
                              ) {
                                return;
                              }
                              const res = await onDeleteBranch(b.id);
                              if (res && !res.ok) {
                                setMsg(`Gagal menghapus cabang "${b.name}": ${res.error || 'Terjadi kesalahan.'}`);
                              } else {
                                setMsg(`Cabang "${b.name}" berhasil dihapus.`);
                              }
                            }}
                            className="p-1 rounded-lg text-red-500 hover:text-red-700 hover:bg-red-50 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-0.5">{b.address || 'Alamat belum diisi'}</p>
                    {b.phone && (
                      <p className="text-[11px] text-gray-600 mt-0.5 font-medium">Telp: {b.phone}</p>
                    )}
                  </div>
                )
              )}
            </div>

            {isOwner && (
              <form
                onSubmit={handleAddBranch}
                className="p-3.5 bg-gray-50 rounded-xl border border-gray-200 space-y-2.5"
              >
                <p className="font-bold text-gray-700">Tambah Cabang Baru (Khusus Owner):</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    required
                    value={branchName}
                    onChange={(e) => setBranchName(e.target.value)}
                    placeholder="Nama Cabang (mis. Cabang Selatan)"
                    className="px-3 py-2 border border-gray-300 rounded-xl bg-white outline-none"
                  />
                  <input
                    type="text"
                    value={branchAddress}
                    onChange={(e) => setBranchAddress(e.target.value)}
                    placeholder="Alamat singkat"
                    className="px-3 py-2 border border-gray-300 rounded-xl bg-white outline-none"
                  />
                  <input
                    type="text"
                    value={branchPhone}
                    onChange={(e) => setBranchPhone(e.target.value)}
                    placeholder="No. Telp / WA"
                    className="px-3 py-2 border border-gray-300 rounded-xl bg-white outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 bg-agri-700 hover:bg-agri-800 text-white font-bold rounded-xl inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Buat Cabang Baru
                </button>
              </form>
            )}
          </div>

          {/* Bagian 2 & 3: Pengaturan Password, Nolkan Laporan & Cloud (KHUSUS OWNER) */}
          {isOwner && (
            <>
              <div className="pt-4 border-t border-gray-200 space-y-3">
                <h4 className="text-sm font-extrabold text-gray-800 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-amber-600" />
                  Pengaturan Password Akun (Owner &amp; Kasir)
                </h4>
                <form
                  onSubmit={handleSavePasswords}
                  className="p-3.5 bg-amber-50/50 rounded-xl border border-amber-200 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-gray-700 block mb-1">Nama Tampilan Owner</label>
                      <input
                        type="text"
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-gray-700 block mb-1">Password Owner</label>
                      <input
                        type="text"
                        required
                        value={ownerPassword}
                        onChange={(e) => setOwnerPassword(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-gray-700 block mb-1">Nama Tampilan Kasir</label>
                      <input
                        type="text"
                        value={cashierName}
                        onChange={(e) => setCashierName(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-gray-700 block mb-1">Password Kasir</label>
                      <input
                        type="text"
                        required
                        value={cashierPassword}
                        onChange={(e) => setCashierPassword(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white font-mono font-bold"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl"
                  >
                    Simpan Password Akun
                  </button>
                </form>

                {onResetReports && (
                  <div className="p-3.5 bg-red-50 rounded-xl border border-red-200 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-extrabold text-red-900">Nolkan Semua Laporan &amp; Riwayat Transaksi</p>
                      <p className="text-[11px] text-red-700">
                        Menghapus seluruh riwayat transaksi percobaan agar omzet, laba, dan history mulai dari Rp 0.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (
                          !window.confirm(
                            'Yakin ingin menolkan semua laporan & riwayat transaksi? Data produk dan stok tetap aman.'
                          )
                        ) {
                          return;
                        }
                        await onResetReports();
                        setMsg('Semua laporan dan riwayat transaksi sudah dinolkan (Rp 0).');
                      }}
                      className="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl inline-flex items-center gap-1.5 shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Nolkan Laporan
                    </button>
                  </div>
                )}
              </div>

              {/* Pengaturan Cloud Supabase (Khusus Owner) */}
              <div className="pt-4 border-t border-gray-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-extrabold text-gray-800 flex items-center gap-2">
                    {isCloudReady ? (
                      <Cloud className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <CloudOff className="w-4 h-4 text-gray-400" />
                    )}
                    Sinkronisasi Cloud Online (Khusus Owner)
                  </h4>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      syncStatus === 'connected'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {syncStatus === 'connected' ? 'Terhubung Cloud' : 'Belum Terhubung'}
                  </span>
                </div>

                <form onSubmit={handleSaveCloud} className="space-y-2.5">
                  <div>
                    <label className="font-bold text-gray-700 block mb-1">Supabase Project URL</label>
                    <input
                      type="url"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder="https://xxxxxxxxxxxx.supabase.co"
                      className="w-full px-3 py-2 border border-gray-300 rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-gray-700 block mb-1">Supabase Anon Public Key</label>
                    <div className="relative">
                      <input
                        type={showKey ? 'text' : 'password'}
                        value={anonKey}
                        onChange={(e) => setAnonKey(e.target.value)}
                        placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                        className="w-full pl-3 pr-10 py-2 border border-gray-300 rounded-xl font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowKey((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                        aria-label="Lihat key"
                      >
                        {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="submit"
                      className="px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white font-bold rounded-xl"
                    >
                      Simpan Koneksi Cloud
                    </button>
                    <button
                      type="button"
                      disabled={!isCloudReady}
                      onClick={async () => {
                        try {
                          await onPushCloud();
                          setMsg('Berhasil upload semua produk, cabang, stok & transaksi ke Cloud!');
                        } catch (err) {
                          setMsg(`Gagal upload: ${err.message}`);
                        }
                      }}
                      className="px-3.5 py-2 bg-agri-700 hover:bg-agri-800 disabled:bg-gray-300 text-white font-bold rounded-xl inline-flex items-center gap-1.5"
                    >
                      <UploadCloud className="w-4 h-4" />
                      Upload Semua ke Cloud
                    </button>
                    <button
                      type="button"
                      disabled={!isCloudReady}
                      onClick={async () => {
                        try {
                          await onPullCloud();
                          setMsg('Berhasil menarik data terbaru dari Cloud!');
                        } catch (err) {
                          setMsg(`Gagal tarik data: ${err.message}`);
                        }
                      }}
                      className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 disabled:bg-gray-300 text-white font-bold rounded-xl inline-flex items-center gap-1.5"
                    >
                      <DownloadCloud className="w-4 h-4" />
                      Tarik Data dari Cloud
                    </button>
                  </div>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
