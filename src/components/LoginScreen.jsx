import React, { useState } from 'react';
import { Lock, UserCheck, Store, Eye, EyeOff, LogIn, ShieldCheck } from 'lucide-react';
import { DEFAULT_AUTH_CONFIG } from '../services/storageService';

export default function LoginScreen({
  branches,
  defaultBranchId,
  authConfig,
  onLogin,
}) {
  const [role, setRole] = useState('cashier'); // 'cashier' | 'owner'
  const [branchId, setBranchId] = useState(defaultBranchId || branches[0]?.id || 'pusat');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');

  const isDefaultPassword =
    authConfig.ownerPassword === DEFAULT_AUTH_CONFIG.ownerPassword &&
    authConfig.cashierPassword === DEFAULT_AUTH_CONFIG.cashierPassword;

  const handleSubmit = (e) => {
    e.preventDefault();
    const expected =
      role === 'owner' ? authConfig.ownerPassword : authConfig.cashierPassword;

    if (password !== expected) {
      setError(`Password ${role === 'owner' ? 'Owner' : 'Kasir'} salah!`);
      return;
    }

    setError('');
    onLogin({
      role,
      branchId,
      userName: role === 'owner' ? authConfig.ownerName : authConfig.cashierName,
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-agri-950 via-agri-900 to-emerald-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-amber-400/30">
        {/* Header Brand */}
        <div className="bg-[#f3ead8] px-6 py-6 text-center border-b-2 border-amber-400">
          <img
            src="/images/logo-subur-makmur.png"
            alt="Logo Subur Makmur"
            className="w-24 h-24 mx-auto rounded-2xl object-contain shadow-sm"
          />
          <h1 className="font-black text-xl text-agri-950 tracking-tight mt-2">
            SUBUR MAKMUR POS
          </h1>
          <p className="text-xs font-bold text-amber-800 uppercase tracking-wider">
            Aplikasi Kasir, Stok &amp; Rugi Laba Online
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Pilih Akun Role */}
          <div>
            <label className="text-xs font-extrabold text-gray-600 uppercase tracking-wider block mb-2">
              Masuk Sebagai
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setRole('cashier');
                  setError('');
                }}
                className={`p-3 rounded-2xl border-2 text-left transition flex items-center gap-2.5 ${
                  role === 'cashier'
                    ? 'border-agri-600 bg-agri-50 text-agri-900 shadow-sm'
                    : 'border-gray-200 hover:border-gray-300 text-gray-600'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    role === 'cashier' ? 'bg-agri-700 text-white' : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-extrabold text-sm leading-none">Kasir</p>
                  <p className="text-[11px] opacity-75 mt-1">Transaksi &amp; Stok</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRole('owner');
                  setError('');
                }}
                className={`p-3 rounded-2xl border-2 text-left transition flex items-center gap-2.5 ${
                  role === 'owner'
                    ? 'border-amber-500 bg-amber-50 text-amber-950 shadow-sm'
                    : 'border-gray-200 hover:border-gray-300 text-gray-600'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    role === 'owner' ? 'bg-amber-600 text-white' : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-extrabold text-sm leading-none">Owner</p>
                  <p className="text-[11px] opacity-75 mt-1">Rugi Laba &amp; Penuh</p>
                </div>
              </button>
            </div>
          </div>

          {/* Pilih Cabang */}
          <div>
            <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1.5">
              <Store className="w-3.5 h-3.5 text-agri-700" />
              Cabang Toko
            </label>
            <select
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm font-bold bg-white outline-none focus:ring-2 focus:ring-agri-500"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          {/* Password Input */}
          <div>
            <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5 mb-1.5">
              <Lock className="w-3.5 h-3.5 text-agri-700" />
              Password {role === 'owner' ? 'Owner' : 'Kasir'}
            </label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                placeholder={`Masukkan password ${role === 'owner' ? 'Owner' : 'Kasir'}...`}
                autoFocus
                className="w-full pl-3.5 pr-11 py-3 border border-gray-300 rounded-xl text-sm font-semibold outline-none focus:ring-2 focus:ring-agri-500"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 p-1"
                aria-label="Lihat password"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {error && (
              <p className="text-xs font-bold text-red-600 mt-1.5">{error}</p>
            )}
          </div>

          {isDefaultPassword && (
            <div className="p-3 bg-agri-50 border border-agri-200 rounded-xl text-[11px] text-agri-900 space-y-0.5">
              <p className="font-extrabold">Password Bawaan Awal (bisa diganti di menu Owner):</p>
              <p>
                • Kasir: <code className="font-mono font-bold bg-white px-1.5 py-0.5 rounded">kasir123</code>
                {'  '}• Owner: <code className="font-mono font-bold bg-white px-1.5 py-0.5 rounded">owner123</code>
              </p>
            </div>
          )}

          <button
            type="submit"
            className={`w-full py-3.5 rounded-xl font-extrabold text-sm text-white flex items-center justify-center gap-2 shadow-md transition active:scale-[0.99] ${
              role === 'owner'
                ? 'bg-amber-600 hover:bg-amber-700'
                : 'bg-agri-700 hover:bg-agri-800'
            }`}
          >
            <LogIn className="w-4 h-4" />
            Masuk Aplikasi
          </button>
        </form>
      </div>
    </div>
  );
}
