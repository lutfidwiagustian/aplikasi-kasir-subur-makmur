export const MAIN_CATEGORIES = [
  { id: 'all', label: 'Semua Produk', emoji: '🛒' },
  { id: 'pertanian', label: 'Pertanian', emoji: '🌾' },
  { id: 'peternakan', label: 'Peternakan', emoji: '🐄' },
];

export const PERTANIAN_SUBCATEGORIES = [
  { id: 'fungisida', label: 'Fungisida', emoji: '🍄', parent: 'pertanian' },
  { id: 'insektisida', label: 'Insektisida', emoji: '🐛', parent: 'pertanian' },
  { id: 'herbisida', label: 'Herbisida', emoji: '🌿', parent: 'pertanian' },
  { id: 'pupuk_organik', label: 'Pupuk Organik', emoji: '♻️', parent: 'pertanian' },
  { id: 'pupuk_kimia', label: 'Pupuk Kimia', emoji: '🧪', parent: 'pertanian' },
  { id: 'bibit_tanaman', label: 'Bibit Tanaman', emoji: '🪴', parent: 'pertanian' },
  { id: 'benih', label: 'Benih', emoji: '🌱', parent: 'pertanian' },
  { id: 'mesin_pertanian', label: 'Mesin Pertanian', emoji: '🚜', parent: 'pertanian' },
  { id: 'alat_pertanian', label: 'Alat Pertanian', emoji: '🛠️', parent: 'pertanian' },
  { id: 'zpt', label: 'ZPT (Zat Pengatur Tumbuh)', emoji: '💧', parent: 'pertanian' },
  { id: 'rodentisida', label: 'Rodentisida', emoji: '🐀', parent: 'pertanian' },
  { id: 'moluskisida', label: 'Moluskisida', emoji: '🐌', parent: 'pertanian' },
  { id: 'mulsa_plastik', label: 'Mulsa dan Plastik', emoji: '📜', parent: 'pertanian' },
  { id: 'perlengkapan_irigasi', label: 'Perlengkapan Irigasi', emoji: '🚿', parent: 'pertanian' },
];

export const PETERNAKAN_SUBCATEGORIES = [
  { id: 'pakan_ayam', label: 'Pakan Ayam', emoji: '🐔', parent: 'peternakan' },
  { id: 'pakan_sapi', label: 'Pakan Sapi', emoji: '🐄', parent: 'peternakan' },
  { id: 'pakan_kambing', label: 'Pakan Kambing', emoji: '🐐', parent: 'peternakan' },
  { id: 'pakan_ikan', label: 'Pakan Ikan', emoji: '🐟', parent: 'peternakan' },
  { id: 'pakan_burung', label: 'Pakan Burung', emoji: '🐦', parent: 'peternakan' },
  { id: 'obat_ternak', label: 'Obat Ternak', emoji: '💊', parent: 'peternakan' },
  { id: 'vitamin_suplemen', label: 'Vitamin dan Suplemen', emoji: '🧴', parent: 'peternakan' },
  { id: 'vaksin', label: 'Vaksin', emoji: '💉', parent: 'peternakan' },
  { id: 'peralatan_kandang', label: 'Peralatan Kandang', emoji: '🏠', parent: 'peternakan' },
  { id: 'tempat_pakan_minum', label: 'Tempat Pakan atau Minum', emoji: '🥣', parent: 'peternakan' },
  { id: 'mesin_peternakan', label: 'Mesin Peternakan', emoji: '⚙️', parent: 'peternakan' },
  { id: 'bibit_ternak', label: 'Bibit Ternak', emoji: '🐣', parent: 'peternakan' },
  { id: 'peralatan_kesehatan', label: 'Peralatan Kesehatan', emoji: '🩺', parent: 'peternakan' },
  { id: 'desinfektan', label: 'Desinfektan', emoji: '🧼', parent: 'peternakan' },
  { id: 'inkubator_penetasan', label: 'Inkubator dan Penetasan', emoji: '🥚', parent: 'peternakan' },
];

export const ALL_SUBCATEGORIES = [
  ...PERTANIAN_SUBCATEGORIES,
  ...PETERNAKAN_SUBCATEGORIES,
  { id: 'lainnya', label: 'Produk Lainnya', emoji: '📦', parent: 'lainnya' },
];

export function buildCategoryCatalog(customCategories = []) {
  const combined = [...ALL_SUBCATEGORIES];
  const seen = new Set(combined.map((c) => c.id));
  const extras = Array.isArray(customCategories) ? customCategories : [];
  extras.forEach((c) => {
    if (c?.id && !seen.has(c.id)) {
      seen.add(c.id);
      combined.push({
        id: c.id,
        label: c.label,
        emoji: c.emoji || '🏷️',
        parent: c.parent || 'pertanian',
        isCustom: true,
      });
    }
  });
  return combined;
}

export function getParentCategory(categoryId, customCategories = []) {
  const catalog = buildCategoryCatalog(customCategories);
  const found = catalog.find((c) => c.id === categoryId);
  return found?.parent || 'lainnya';
}

export function getCategoryMeta(categoryId, customCategories = []) {
  const catalog = buildCategoryCatalog(customCategories);
  return (
    catalog.find((c) => c.id === categoryId) || {
      id: categoryId || 'lainnya',
      label: categoryId || 'Lainnya',
      emoji: '📦',
      parent: 'lainnya',
    }
  );
}

export function getCategoryLabel(categoryId, customCategories = []) {
  const meta = getCategoryMeta(categoryId, customCategories);
  return `${meta.emoji} ${meta.label}`;
}

export function normalizeLegacyCategory(product, customCategories = []) {
  let cat = product.category;
  const nameLower = (product.name || '').toLowerCase();

  if (cat === 'pestisida') {
    cat = nameLower.includes('fungisida') || nameLower.includes('cabrio')
      ? 'fungisida'
      : 'insektisida';
  } else if (cat === 'pupuk') {
    if (nameLower.includes('zpt') || nameLower.includes('gibgro') || nameLower.includes('boom flower')) {
      cat = 'zpt';
    } else if (nameLower.includes('molase') || nameLower.includes('organik')) {
      cat = 'pupuk_organik';
    } else {
      cat = 'pupuk_kimia';
    }
  }

  return {
    ...product,
    category: cat,
    parentCategory: getParentCategory(cat, customCategories),
  };
}

const roundTo500 = (val) => Math.max(500, Math.round(val / 500) * 500);
const makeBarcode = (id) => `8997001${String(id).padStart(5, '0')}`;

const RAW_WEB_PRODUCTS = [
  // 1. Benih
  { id: 1, name: 'Mapan 05 Original', price: 175000, category: 'benih', image: '/images/mapan-05-original.jpg' },
  { id: 2, name: 'Benih Kacang Hibrida', price: 36000, category: 'benih', image: '/images/benih-kacang-hibrida.jpg' },
  { id: 3, name: 'Timun Semi', price: 62000, category: 'benih', image: '/images/timun-semi.jpg' },
  { id: 4, name: 'Benih Terong Pipit Mutiara Bumi', price: 25000, category: 'benih', image: '/images/benih-terong-pipit-mutiara-bumi.jpg' },
  { id: 5, name: 'Pare Lipa Isi 50', price: 49990, category: 'benih', image: '/images/pare-lipa-isi-50.jpg' },
  { id: 6, name: 'IGGO TAVI F1', price: 185000, category: 'benih', image: '/images/iggo-tavi-f1.jpg' },
  { id: 7, name: 'Cabai Iggo Tavi', price: 210000, category: 'benih', image: '/images/cabai-iggo-tavi.jpg' },
  { id: 8, name: 'TALENTA F1 Benih Jagung Manis', price: 100000, category: 'benih', image: '/images/talenta-f1-benih-jagung-manis.jpg' },
  { id: 9, name: 'EXSOTIC F1 Benih Jagung Manis', price: 115000, category: 'benih', image: '/images/exsotic-f1-benih-jagung-manis.jpg' },
  { id: 10, name: 'SIOS TAVI F1 Benih Cabai Keriting Cap Kapal Terbang', price: 170000, category: 'benih', image: '/images/sios-tavi-f1-benih-cabai-keriting-cap-kapal-terbang.jpg' },
  { id: 11, name: 'Benih Tomat Corona Antivirus', price: 185000, category: 'benih', image: '/images/benih-tomat-corona-antivirus.jpg' },
  { id: 12, name: 'BOOS TAVI F1', price: 200000, category: 'benih', image: '/images/boos-tavi-f1.jpg' },
  { id: 13, name: 'Benih Tomat Servo F1', price: 228000, category: 'benih', image: '/images/benih-tomat-servo-f1.jpg' },
  { id: 14, name: 'Kacang Guarda', price: 165000, category: 'benih', image: '/images/kacang-guarda.jpg' },
  { id: 15, name: 'Gajah P27 Pioner', price: 125000, category: 'benih', image: '/images/gajah-p27-pioner.jpg' },
  { id: 16, name: 'NB Super F1', price: 123000, category: 'benih', image: '/images/nb-super-f1.jpg' },
  { id: 17, name: 'Benih Jagung Bisi 2', price: 78000, category: 'benih', image: '/images/benih-jagung-bisi-2.jpg' },
  { id: 18, name: 'Terong Prince 10 gr', price: 90000, category: 'benih', image: '/images/terong-prince-10-gr.jpg' },
  { id: 19, name: 'Benih Jagung Bisi 18', price: 120000, category: 'benih', image: '/images/benih-jagung-bisi-18.jpg' },

  // 2. Herbisida
  { id: 20, name: 'Bablas 1 Liter', price: 59000, category: 'herbisida', image: '/images/bablas-1-liter.jpg' },
  { id: 21, name: 'Gramaxone 1 Liter', price: 75000, category: 'herbisida', image: '/images/gramaxone-1-liter.jpg' },
  { id: 22, name: 'Sidafos 1L', price: 65000, category: 'herbisida', image: '/images/sidafos.jpg' },
  { id: 23, name: 'Roger Herbisida 1 Liter', price: 67288, category: 'herbisida', image: '/images/roger-herbisida-1-liter.jpg' },
  { id: 24, name: 'AMEGRASS 500SC 1 Liter', price: 120000, category: 'herbisida', image: '/images/amegrass-500sc-1-liter.jpg' },
  { id: 25, name: 'AMEGRASS 80WP 500gram', price: 99000, category: 'herbisida', image: '/images/amegrass-80wp-500gram.jpg' },
  { id: 26, name: 'Gramaxone 500ml', price: 57000, category: 'herbisida', image: '/images/gramaxone-500ml.jpg' },
  { id: 27, name: 'Broadplus', price: 12000, category: 'herbisida', image: '/images/broadplus.jpg' },
  { id: 28, name: 'Sidastar 1 Liter', price: 65000, category: 'herbisida', image: '/images/sidastar-1-liter.jpg' },
  { id: 29, name: 'Herbisida Novlect 500ml', price: 400000, category: 'herbisida', image: '/images/herbisida-novlect-500ml.jpg' },
  { id: 30, name: 'Roundup 200ml', price: 35000, category: 'herbisida', image: '/images/roundup-200ml.jpg' },
  { id: 31, name: 'Roundup 1 Liter', price: 130000, category: 'herbisida', image: '/images/roundup-1-liter.jpg' },

  // 3. Fungisida & Insektisida
  { id: 32, name: 'Fungisida Dennis', price: 50000, category: 'fungisida', image: '/images/fungisida-dennis.jpg' },
  { id: 33, name: 'Kudix Spray', price: 22000, category: 'insektisida', image: '/images/kudix-spray.jpg' },
  { id: 34, name: 'Lannate Merah', price: 4500, category: 'insektisida', image: '/images/lannate-merah.jpg' },
  { id: 35, name: 'CABRIO 250 EC 100ml', price: 95000, category: 'fungisida', image: '/images/cabrio-250-ec-100ml.jpg' },
  { id: 36, name: 'CABRIO 250 EC 250 Ml', price: 204000, category: 'fungisida', image: '/images/cabrio-250-ec-250-ml.jpg' },
  { id: 37, name: 'Avidor Insektisida', price: 25000, category: 'insektisida', image: '/images/avidor-insektisida.jpg' },
  { id: 38, name: 'Dangke Insektisida', price: 25000, category: 'insektisida', image: '/images/dangke-insektisida.jpg' },

  // 4. Pupuk Kimia, Pupuk Organik & ZPT
  { id: 39, name: 'Sampurna B', price: 1500, category: 'pupuk_kimia', image: '/images/sampurna-b.jpg' },
  { id: 40, name: 'Sampurna D 100gr', price: 1500, category: 'pupuk_kimia', image: '/images/sampurna-d-100gr.jpg' },
  { id: 41, name: 'Sampurna B dan Sampurna D Paket', price: 7000, category: 'pupuk_kimia', image: '/images/sampurna-b-dan-sampurna-d.jpg' },
  { id: 42, name: 'Gibgro ZPT', price: 5000, category: 'zpt', image: '/images/gibgro.jpg' },
  { id: 43, name: 'NPK Cap Tawon', price: 2000, category: 'pupuk_kimia', image: '/images/npk-cap-tawon.jpg' },
  { id: 44, name: 'Boom Flower', price: 55000, category: 'zpt', image: '/images/boom-flower.jpg' },
  { id: 45, name: 'Tetes Tebu / Molase (Pakan & Olah Tanah)', price: 15000, category: 'pupuk_organik', image: '/images/tetes-tebu-molase.jpg' },

  // 5. Produk Lainnya
  { id: 46, name: 'Softener Pewangi Pakaian', price: 25000, category: 'lainnya', image: '/images/softener-pewangi-pakaian.jpg' },
  { id: 47, name: 'Softener Laundry', price: 12000, category: 'lainnya', image: '/images/softener-laundry.jpg' },
  { id: 48, name: 'Cuci Piring Top Cling', price: 8000, category: 'lainnya', image: '/images/cuci-piring-top-cling.jpg' },
  { id: 49, name: 'Porselin Top Cling', price: 25000, category: 'lainnya', image: '/images/porselin-top-cling.jpg' },
  { id: 50, name: 'You C Rasa Orange', price: 12000, category: 'lainnya', image: '/images/you-c-rasa-orange.jpg' },
];

export const INITIAL_PRODUCTS = RAW_WEB_PRODUCTS.map((p) => ({
  id: p.id,
  barcode: makeBarcode(p.id),
  name: p.name,
  category: p.category,
  parentCategory: getParentCategory(p.category),
  image: p.image,
  description: '',
  unit: p.category === 'herbisida' ? 'Botol' : 'Pcs',
  priceModal: roundTo500(p.price * 0.84),
  priceRetail: p.price,
  priceWholesale: roundTo500(p.price * 0.92),
  minStock: 5,
}));

export const INITIAL_BRANCHES = [
  {
    id: 'pusat',
    name: 'Subur Makmur Pusat',
    address: 'Sentra Tani & Peternakan Utama',
    phone: '+62 812-8588-438',
  },
];

export function createInitialStocks(branches, products) {
  const stocks = {};
  branches.forEach((b) => {
    products.forEach((p) => {
      const key = `${b.id}_${p.id}`;
      const base = ((p.id * 7) % 24) + 3;
      stocks[key] = base;
    });
  });
  return stocks;
}

export function createSampleTransactions() {
  return [];
}
