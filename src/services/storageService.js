import { createClient } from '@supabase/supabase-js';
import {
  INITIAL_BRANCHES,
  INITIAL_PRODUCTS,
  createInitialStocks,
  createSampleTransactions,
  normalizeLegacyCategory,
} from '../data/initialProducts';

const STORAGE_KEYS = {
  PRODUCTS: 'sm_pos_products_v1',
  BRANCHES: 'sm_pos_branches_v1',
  STOCKS: 'sm_pos_stocks_v1',
  TRANSACTIONS: 'sm_pos_transactions_v2',
  CLOUD_CONFIG: 'sm_pos_cloud_config_v1',
  SESSION: 'sm_pos_session_v1',
  AUTH_CONFIG: 'sm_pos_auth_config_v1',
  CUSTOM_CATEGORIES: 'sm_pos_custom_categories_v1',
  OPERATIONAL_EXPENSES: 'sm_pos_expenses_v1',
};

export const DEFAULT_AUTH_CONFIG = {
  ownerPassword: 'owner123',
  cashierPassword: 'kasir123',
  ownerName: 'Om Andri (Owner)',
  cashierName: 'Kasir Toko',
};

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn('Gagal menyimpan ke localStorage:', err);
  }
}

export function normalizeSupabaseUrl(rawUrl) {
  let trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  if (!/^https?:\/\//i.test(trimmed)) {
    trimmed = `https://${trimmed}`;
  }
  try {
    const parsed = new URL(trimmed);
    // Jika user tidak sengaja paste URL dashboard (https://supabase.com/dashboard/project/<ref>)
    const dashMatch = parsed.pathname.match(/\/project\/([a-z0-9]{10,})/i);
    if (parsed.hostname.includes('supabase.com') && dashMatch) {
      return `https://${dashMatch[1]}.supabase.co`;
    }
    // Ambil origin saja (buang /rest/v1 atau path tambahan lain)
    return parsed.origin;
  } catch {
    return trimmed.replace(/\/+$/, '');
  }
}

const BUILT_IN_SUPABASE_URL = 'https://rmzioqlccqevriziboig.supabase.co';
const BUILT_IN_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJtemlvcWxjY3FldnJpemlib2lnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4MDMzNzMsImV4cCI6MjExMjM3OTM3M30.UKaJagxqFEmHFjPsFyn4GOmFYcnODzdQf0jyXr3U1rI';

export function hasBuiltInCloudConfig() {
  return Boolean(
    (import.meta.env.VITE_SUPABASE_URL || BUILT_IN_SUPABASE_URL) &&
      (import.meta.env.VITE_SUPABASE_ANON_KEY || BUILT_IN_SUPABASE_ANON_KEY)
  );
}

export function getCloudConfig() {
  const envUrl = import.meta.env.VITE_SUPABASE_URL || BUILT_IN_SUPABASE_URL;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY || BUILT_IN_SUPABASE_ANON_KEY;
  const saved = readJson(STORAGE_KEYS.CLOUD_CONFIG, null);
  if (saved?.url && saved?.anonKey) {
    return { url: normalizeSupabaseUrl(saved.url), anonKey: saved.anonKey.trim() };
  }
  if (envUrl && envKey) {
    return { url: normalizeSupabaseUrl(envUrl), anonKey: envKey.trim() };
  }
  return { url: '', anonKey: '' };
}

export function saveCloudConfig(config) {
  const normalized = {
    url: normalizeSupabaseUrl(config?.url),
    anonKey: (config?.anonKey || '').trim(),
  };
  writeJson(STORAGE_KEYS.CLOUD_CONFIG, normalized);
  return normalized;
}

export function getSupabaseClient() {
  const cfg = getCloudConfig();
  if (!cfg.url || !cfg.anonKey) return null;
  try {
    return createClient(cfg.url, cfg.anonKey);
  } catch {
    return null;
  }
}

export function loadLocalState() {
  let branches = readJson(STORAGE_KEYS.BRANCHES, null);
  let products = readJson(STORAGE_KEYS.PRODUCTS, null);
  let stocks = readJson(STORAGE_KEYS.STOCKS, null);
  let transactions = readJson(STORAGE_KEYS.TRANSACTIONS, null);

  if (!branches || !branches.length) {
    branches = INITIAL_BRANCHES;
    writeJson(STORAGE_KEYS.BRANCHES, branches);
  }
  if (!products || !products.length) {
    products = INITIAL_PRODUCTS;
    writeJson(STORAGE_KEYS.PRODUCTS, products);
  } else {
    products = products.map((p) => normalizeLegacyCategory(p));
  }
  if (!stocks) {
    stocks = createInitialStocks(branches, products);
    writeJson(STORAGE_KEYS.STOCKS, stocks);
  }
  try {
    localStorage.removeItem('sm_pos_transactions_v1');
  } catch {
    // ignore
  }
  if (!transactions) {
    transactions = createSampleTransactions(products);
    writeJson(STORAGE_KEYS.TRANSACTIONS, transactions);
  }

  return { branches, products, stocks, transactions };
}

export function saveLocalState({ branches, products, stocks, transactions }) {
  if (branches) writeJson(STORAGE_KEYS.BRANCHES, branches);
  if (products) writeJson(STORAGE_KEYS.PRODUCTS, products);
  if (stocks) writeJson(STORAGE_KEYS.STOCKS, stocks);
  if (transactions) writeJson(STORAGE_KEYS.TRANSACTIONS, transactions);
}

export function loadSession() {
  return readJson(STORAGE_KEYS.SESSION, {
    isAuthenticated: false,
    role: 'cashier', // 'owner' | 'cashier'
    userName: 'Kasir Toko',
    branchId: 'pusat',
  });
}

export function saveSession(session) {
  writeJson(STORAGE_KEYS.SESSION, session);
}

export function loadAuthConfig() {
  const saved = readJson(STORAGE_KEYS.AUTH_CONFIG, null);
  return {
    ...DEFAULT_AUTH_CONFIG,
    ...(saved || {}),
  };
}

export function saveAuthConfig(config) {
  const next = { ...DEFAULT_AUTH_CONFIG, ...config };
  writeJson(STORAGE_KEYS.AUTH_CONFIG, next);
  return next;
}

export function loadCustomCategories() {
  const list = readJson(STORAGE_KEYS.CUSTOM_CATEGORIES, []);
  return Array.isArray(list) ? list : [];
}

export function saveCustomCategories(list) {
  const next = Array.isArray(list) ? list : [];
  writeJson(STORAGE_KEYS.CUSTOM_CATEGORIES, next);
  return next;
}

export async function syncCustomCategoriesToCloud(list) {
  const client = getSupabaseClient();
  if (!client) return;
  try {
    await client.from('app_settings').upsert({
      id: 'custom_categories',
      data: list,
      updated_at: new Date().toISOString(),
    });
  } catch {
    // Abaikan jika tabel app_settings belum ada
  }
}

export async function pullCustomCategoriesFromCloud() {
  const client = getSupabaseClient();
  if (!client) return null;
  try {
    const { data, error } = await client
      .from('app_settings')
      .select('data')
      .eq('id', 'custom_categories')
      .maybeSingle();
    if (!error && Array.isArray(data?.data)) {
      return saveCustomCategories(data.data);
    }
  } catch {
    // Abaikan jika tabel app_settings belum ada
  }
  return null;
}

export function loadExpenses() {
  const list = readJson(STORAGE_KEYS.OPERATIONAL_EXPENSES, []);
  return Array.isArray(list) ? list : [];
}

export function saveExpenses(list) {
  const next = Array.isArray(list) ? list : [];
  writeJson(STORAGE_KEYS.OPERATIONAL_EXPENSES, next);
  return next;
}

export async function syncExpensesToCloud(list) {
  const client = getSupabaseClient();
  if (!client) return { ok: false, skipped: true };
  try {
    const { error } = await client.from('app_settings').upsert({
      id: 'operational_expenses',
      data: list,
      updated_at: new Date().toISOString(),
    });
    if (error) throw error;
    return { ok: true };
  } catch (err) {
    console.warn('Cloud sync expenses warning:', err);
    return { ok: false, error: err?.message || 'Gagal sinkron biaya operasional' };
  }
}

export async function pullExpensesFromCloud() {
  const client = getSupabaseClient();
  if (!client) return null;
  try {
    const { data, error } = await client
      .from('app_settings')
      .select('data')
      .eq('id', 'operational_expenses')
      .maybeSingle();
    if (!error && Array.isArray(data?.data)) {
      return saveExpenses(data.data);
    }
  } catch {
    // Abaikan jika tabel app_settings belum ada
  }
  return null;
}

export async function syncAuthConfigToCloud(config) {
  const client = getSupabaseClient();
  if (!client) return;
  try {
    await client.from('app_settings').upsert({
      id: 'auth_config',
      data: config,
      updated_at: new Date().toISOString(),
    });
  } catch {
    // Abaikan jika tabel app_settings belum dibuat di Supabase
  }
}

export async function pullAuthConfigFromCloud() {
  const client = getSupabaseClient();
  if (!client) return null;
  try {
    const { data, error } = await client
      .from('app_settings')
      .select('data')
      .eq('id', 'auth_config')
      .maybeSingle();
    if (!error && data?.data) {
      return saveAuthConfig(data.data);
    }
  } catch {
    // Abaikan jika tabel app_settings belum dibuat di Supabase
  }
  return null;
}

// Mapper Supabase <-> App
const toDbProduct = (p, includeDescription = true) => {
  const base = {
    id: p.id,
    barcode: p.barcode,
    name: p.name,
    category: p.category,
    image: p.image || '',
    unit: p.unit || 'Pcs',
    price_modal: Number(p.priceModal) || 0,
    price_retail: Number(p.priceRetail) || 0,
    price_wholesale: Number(p.priceWholesale) || 0,
    min_stock: Number(p.minStock) || 5,
    updated_at: new Date().toISOString(),
  };
  if (includeDescription) {
    base.description = p.description || '';
  }
  return base;
};

const fromDbProduct = (row, descMap = {}) =>
  normalizeLegacyCategory({
    id: Number(row.id),
    barcode: row.barcode,
    name: row.name,
    category: row.category,
    image: row.image || '',
    description: row.description ?? descMap[String(row.id)] ?? '',
    unit: row.unit || 'Pcs',
    priceModal: Number(row.price_modal) || 0,
    priceRetail: Number(row.price_retail) || 0,
    priceWholesale: Number(row.price_wholesale) || 0,
    minStock: Number(row.min_stock) || 5,
  });

const toDbTx = (t) => ({
  id: t.id,
  invoice_number: t.invoiceNumber,
  type: t.type,
  branch_id: t.branchId,
  branch_name: t.branchName,
  cashier_name: t.cashierName,
  counterparty_name: t.counterpartyName || '',
  price_tier: t.priceTier || 'retail',
  payment_method: t.paymentMethod || 'Tunai',
  subtotal: Number(t.subtotal) || 0,
  discount: Number(t.discount) || 0,
  total: Number(t.total) || 0,
  total_modal: Number(t.totalModal) || 0,
  profit: Number(t.profit) || 0,
  paid_amount: Number(t.paidAmount) || 0,
  change_amount: Number(t.changeAmount) || 0,
  notes: t.notes || '',
  items: t.items || [],
  status: t.status || 'completed',
  void_reason: t.voidReason || '',
  voided_at: t.voidedAt || null,
  voided_by: t.voidedBy || '',
  created_at: t.createdAt,
});

const fromDbTx = (row) => ({
  id: row.id,
  invoiceNumber: row.invoice_number,
  type: row.type,
  branchId: row.branch_id,
  branchName: row.branch_name,
  cashierName: row.cashier_name,
  counterpartyName: row.counterparty_name || '',
  priceTier: row.price_tier || 'retail',
  paymentMethod: row.payment_method || 'Tunai',
  subtotal: Number(row.subtotal) || 0,
  discount: Number(row.discount) || 0,
  total: Number(row.total) || 0,
  totalModal: Number(row.total_modal) || 0,
  profit: Number(row.profit) || 0,
  paidAmount: Number(row.paid_amount) || 0,
  changeAmount: Number(row.change_amount) || 0,
  notes: row.notes || '',
  items: Array.isArray(row.items) ? row.items : [],
  status: row.status || 'completed',
  voidReason: row.void_reason || '',
  voidedAt: row.voided_at || null,
  voidedBy: row.voided_by || '',
  createdAt: row.created_at,
});

export async function pullFromCloud() {
  const client = getSupabaseClient();
  if (!client) throw new Error('Supabase belum dikonfigurasi.');

  const [bRes, pRes, sRes, tRes, descRes] = await Promise.all([
    client.from('branches').select('*').order('created_at', { ascending: true }),
    client.from('products').select('*').order('id', { ascending: true }),
    client.from('branch_stocks').select('*'),
    client.from('transactions').select('*').order('created_at', { ascending: false }).limit(500),
    client.from('app_settings').select('data').eq('id', 'product_descriptions').maybeSingle(),
  ]);

  if (bRes.error) throw bRes.error;
  if (pRes.error) throw pRes.error;
  if (sRes.error) throw sRes.error;
  if (tRes.error) throw tRes.error;

  const descMap =
    !descRes?.error && descRes?.data?.data && typeof descRes.data.data === 'object'
      ? descRes.data.data
      : {};

  const localFallback = loadLocalState();
  const localDescMap = Object.fromEntries(
    (localFallback.products || []).map((p) => [String(p.id), p.description || ''])
  );
  const mergedDescMap = { ...localDescMap, ...descMap };

  const isCloudEmpty =
    (!bRes.data || bRes.data.length === 0) &&
    (!pRes.data || pRes.data.length === 0) &&
    (!tRes.data || tRes.data.length === 0);

  if (isCloudEmpty) {
    await pushAllToCloud(localFallback);
    return localFallback;
  }

  const branches = bRes.data?.length ? bRes.data : localFallback.branches;
  const products = pRes.data?.length
    ? pRes.data.map((row) => fromDbProduct(row, mergedDescMap))
    : localFallback.products;
  const stocks = sRes.data?.length ? {} : { ...localFallback.stocks };
  if (sRes.data?.length) {
    sRes.data.forEach((row) => {
      stocks[row.id] = Number(row.stock) || 0;
    });
  }
  const transactions = (tRes.data || []).map(fromDbTx);

  saveLocalState({ branches, products, stocks, transactions });
  return { branches, products, stocks, transactions };
}

export async function pushAllToCloud({ branches, products, stocks, transactions }) {
  const client = getSupabaseClient();
  if (!client) throw new Error('Supabase belum dikonfigurasi.');

  if (branches?.length) {
    const { error } = await client.from('branches').upsert(branches);
    if (error) throw error;
  }
  if (products?.length) {
    let { error } = await client.from('products').upsert(products.map((p) => toDbProduct(p, true)));
    if (error && /description/i.test(error.message || '')) {
      const retry = await client
        .from('products')
        .upsert(products.map((p) => toDbProduct(p, false)));
      error = retry.error;
      const descMap = {};
      products.forEach((p) => {
        if (p.description) descMap[String(p.id)] = p.description;
      });
      await client
        .from('app_settings')
        .upsert({ id: 'product_descriptions', data: descMap, updated_at: new Date().toISOString() });
    }
    if (error) throw error;
  }
  if (stocks) {
    const stockRows = Object.entries(stocks).map(([key, stock]) => {
      const [branchId, productId] = key.split('_');
      return {
        id: key,
        branch_id: branchId,
        product_id: Number(productId),
        stock: Number(stock) || 0,
        updated_at: new Date().toISOString(),
      };
    });
    if (stockRows.length) {
      const { error } = await client.from('branch_stocks').upsert(stockRows);
      if (error) throw error;
    }
  }
  if (transactions?.length) {
    const { error } = await client.from('transactions').upsert(transactions.map(toDbTx));
    if (error) throw error;
  }
}

export async function syncTransactionToCloud(tx, updatedStocksMap, stateContext = {}) {
  const client = getSupabaseClient();
  if (!client) return { ok: false, skipped: true };
  try {
    // Pastikan cabang & produk terkait sudah ada di Supabase agar tidak gagal Foreign Key
    const branchObj = (stateContext.branches || INITIAL_BRANCHES).find(
      (b) => b.id === tx.branchId
    ) || { id: tx.branchId, name: tx.branchName || tx.branchId };
    await client.from('branches').upsert(branchObj);

    if (stateContext.products?.length) {
      const usedProductIds = new Set((tx.items || []).map((i) => Number(i.productId)));
      const usedProducts = stateContext.products.filter((p) => usedProductIds.has(Number(p.id)));
      if (usedProducts.length) {
        const res = await client
          .from('products')
          .upsert(usedProducts.map((p) => toDbProduct(p, true)));
        if (res.error && /description/i.test(res.error.message || '')) {
          await client
            .from('products')
            .upsert(usedProducts.map((p) => toDbProduct(p, false)));
        }
      }
    }

    const { error: txErr } = await client.from('transactions').upsert(toDbTx(tx));
    if (txErr) throw txErr;

    const stockRows = Object.entries(updatedStocksMap).map(([key, stock]) => {
      const [branchId, productId] = key.split('_');
      return {
        id: key,
        branch_id: branchId,
        product_id: Number(productId),
        stock: Number(stock) || 0,
        updated_at: new Date().toISOString(),
      };
    });
    if (stockRows.length) {
      const { error: stockErr } = await client.from('branch_stocks').upsert(stockRows);
      if (stockErr) throw stockErr;
    }
    return { ok: true };
  } catch (err) {
    console.warn('Cloud sync transaction warning:', err);
    return { ok: false, error: err?.message || 'Gagal sinkron ke Cloud' };
  }
}

export async function syncProductToCloud(product, branchStocksEntries = [], branchObj = null) {
  const client = getSupabaseClient();
  if (!client) return { ok: false, skipped: true };
  try {
    if (branchObj) {
      await client.from('branches').upsert(branchObj);
    }
    let { error: prodErr } = await client.from('products').upsert(toDbProduct(product, true));
    if (prodErr && /description/i.test(prodErr.message || '')) {
      const retry = await client.from('products').upsert(toDbProduct(product, false));
      prodErr = retry.error;
    }
    if (prodErr) throw prodErr;

    // Selalu simpan deskripsi di app_settings sebagai fallback lintas device
    try {
      const existing = await client
        .from('app_settings')
        .select('data')
        .eq('id', 'product_descriptions')
        .maybeSingle();
      const prevMap =
        !existing.error && existing.data?.data && typeof existing.data.data === 'object'
          ? { ...existing.data.data }
          : {};
      if (product.description) {
        prevMap[String(product.id)] = product.description;
      } else {
        delete prevMap[String(product.id)];
      }
      await client.from('app_settings').upsert({
        id: 'product_descriptions',
        data: prevMap,
        updated_at: new Date().toISOString(),
      });
    } catch {
      // Abaikan jika app_settings belum tersedia
    }

    if (branchStocksEntries.length) {
      const { error: stockErr } = await client.from('branch_stocks').upsert(
        branchStocksEntries.map(([key, stock]) => {
          const [branchId, productId] = key.split('_');
          return {
            id: key,
            branch_id: branchId,
            product_id: Number(productId),
            stock: Number(stock) || 0,
            updated_at: new Date().toISOString(),
          };
        })
      );
      if (stockErr) throw stockErr;
    }
    return { ok: true };
  } catch (err) {
    console.warn('Cloud sync product warning:', err);
    return { ok: false, error: err?.message || 'Gagal sinkron produk ke Cloud' };
  }
}

export async function deleteProductFromCloud(productId) {
  const client = getSupabaseClient();
  if (!client) return { ok: false, skipped: true };
  try {
    await client.from('branch_stocks').delete().eq('product_id', Number(productId));
    const { error: prodErr } = await client
      .from('products')
      .delete()
      .eq('id', Number(productId));
    if (prodErr) throw prodErr;
    return { ok: true };
  } catch (err) {
    console.warn('Cloud delete product warning:', err);
    return { ok: false, error: err?.message || 'Gagal menghapus produk di Cloud' };
  }
}

export async function clearAllTransactionsInCloud() {
  writeJson(STORAGE_KEYS.TRANSACTIONS, []);
  writeJson(STORAGE_KEYS.OPERATIONAL_EXPENSES, []);
  const client = getSupabaseClient();
  if (!client) return;
  try {
    const { error } = await client.from('transactions').delete().neq('id', '');
    if (error) throw error;
    await client.from('app_settings').upsert({
      id: 'operational_expenses',
      data: [],
      updated_at: new Date().toISOString(),
    });
  } catch (err) {
    console.warn('Cloud clear transactions warning:', err);
  }
}

export async function syncBranchToCloud(branch) {
  const client = getSupabaseClient();
  if (!client) return { ok: false, skipped: true };
  try {
    const { error } = await client.from('branches').upsert(branch);
    if (error) throw error;
    return { ok: true };
  } catch (err) {
    console.warn('Cloud sync branch warning:', err);
    return { ok: false, error: err?.message || 'Gagal sinkron cabang' };
  }
}

export async function deleteBranchFromCloud(branchId) {
  const client = getSupabaseClient();
  if (!client) return { ok: false, skipped: true };
  try {
    // Lepaskan relasi branch_id di transactions agar riwayat transaksi tetap tersimpan tanpa melanggar foreign key
    const { error: txErr } = await client
      .from('transactions')
      .update({ branch_id: null })
      .eq('branch_id', branchId);
    if (txErr) throw txErr;

    const { error: stockErr } = await client
      .from('branch_stocks')
      .delete()
      .eq('branch_id', branchId);
    if (stockErr) throw stockErr;

    const { error } = await client.from('branches').delete().eq('id', branchId);
    if (error) throw error;
    return { ok: true };
  } catch (err) {
    console.warn('Cloud delete branch warning:', err);
    return { ok: false, error: err?.message || 'Gagal menghapus cabang di Cloud' };
  }
}
