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
} from 'lucide-react';
import { normalizeSupabaseUrl, hasBuiltInCloudConfig } from '../services/storageService';

export default function BranchesCloudModal({
  isOpen,
  onClose,
  role,
  branches,
  activeBranchId,
  onSelectBranch,
  onAddBranch,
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
  const [url, setUrl] = useState(cloudConfig?.url || '');
  const [anonKey, setAnonKey] = useState(cloudConfig?.anonKey || '');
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

  const handleSaveCloud = async (e) => {
    e.preventDefault();
    const cleanUrl = normalizeSupabaseUrl(url);
    setUrl(cleanUrl);
    try {
      await onSaveCloudConfig({ url: cleanUrl, anonKey: anonKey.trim() });
      setMsg('Koneksi Cloud Supabase tersimpan & data langsung disinkronkan!');
    } catch (err) {
      setMsg(`Tersimpan, namun gagal tarik data Cloud: ${err?.message || 'Periksa URL / Key / schema.sql'}`);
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
    setMsg('Password & nama akun Owner/Kasir berhasil diperbarui (tersinkron ke Cloud jika aktif).');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden my-auto">
        <div className="bg-agri-900 text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-sm">
            <Building2 className="w-4 h-4 text-amber-400" />
            <span>Cabang, Password &amp; Sinkronisasi Cloud</span>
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
              {branches.map((b) => (
                <button
                  key={b.id}
                  onClick={() => onSelectBranch(b.id)}
                  className={`p-3 rounded-xl border text-left transition ${
                    b.id === activeBranchId
                      ? 'bg-agri-50 border-agri-600 ring-1 ring-agri-600'
                      : 'bg-gray-50 border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-gray-900">{b.name}</span>
                    {b.id === activeBranchId && (
                      <span className="px-2 py-0.5 bg-agri-700 text-white rounded-full text-[10px] font-bold">
                        Aktif
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-gray-500 mt-0.5">{b.address || 'Alamat belum diisi'}</p>
                </button>
              ))}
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

          {/* Bagian 2: Pengaturan Password Akun (Khusus Owner) */}
          {isOwner && (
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
          )}

          {/* Bagian 3: Cloud Sync (Supabase Gratis) */}
          <div className="pt-4 border-t border-gray-200 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-extrabold text-gray-800 flex items-center gap-2">
                {isCloudReady ? (
                  <Cloud className="w-4 h-4 text-emerald-600" />
                ) : (
                  <CloudOff className="w-4 h-4 text-gray-400" />
                )}
                Sinkronisasi Cloud Online (Supabase — Gratis Rp 0/bln)
              </h4>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  syncStatus === 'connected'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                {syncStatus === 'connected' ? 'Terhubung Cloud' : 'Mode Lokal Browser'}
              </span>
            </div>

            {hasBuiltInCloudConfig() && (
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-[11px] font-semibold text-emerald-800">
                API Supabase sudah tertanam langsung di aplikasi ini (otomatis terhubung di perangkat baru).
              </div>
            )}

            {isOwner ? (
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
                  <input
                    type="password"
                    value={anonKey}
                    onChange={(e) => setAnonKey(e.target.value)}
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl font-mono"
                  />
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
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-gray-50 rounded-xl border border-gray-200">
                <p className="text-gray-600">
                  Pengaturan koneksi Cloud &amp; Password hanya bisa diubah oleh <strong>Owner</strong>.
                </p>
                {isCloudReady && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await onPullCloud();
                        setMsg('Data berhasil disinkronkan dari Cloud!');
                      } catch (err) {
                        setMsg(`Gagal sinkron: ${err.message}`);
                      }
                    }}
                    className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg inline-flex items-center gap-1"
                  >
                    <DownloadCloud className="w-3.5 h-3.5" />
                    Sinkron Sekarang
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
