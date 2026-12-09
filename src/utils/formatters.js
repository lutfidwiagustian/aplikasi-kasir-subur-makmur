export function formatRupiah(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDateTime(isoString) {
  if (!isoString) return '-';
  const d = new Date(isoString);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function formatDateShort(isoString) {
  if (!isoString) return '-';
  const d = new Date(isoString);
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function generateBarcodeValue(existingProducts = []) {
  const maxId = existingProducts.reduce((max, p) => Math.max(max, Number(p.id) || 0), 50);
  const rand = Math.floor(100 + Math.random() * 899);
  return `8997${String(maxId + 1).padStart(4, '0')}${rand}`;
}

export function generateInvoiceNumber(type) {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(100 + Math.random() * 900);
  const prefix = type === 'purchase' ? 'KUL' : 'INV';
  return `${prefix}-${y}${m}${d}-${rand}`;
}
