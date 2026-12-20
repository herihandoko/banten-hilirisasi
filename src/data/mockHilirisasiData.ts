import type {
  CommodityId,
  CommodityMeta,
  DevelopmentPotential,
  MonthlyProductionRecord,
  ProcessingIndustryUnit,
  RegionCode,
  RegionMeta,
} from '@/types/hilirisasi';

export const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export const AVAILABLE_YEARS = [2024, 2025, 2026];

export const REGIONS: RegionMeta[] = [
  {
    code: 'KAB_PANDEGLANG',
    name: 'Kabupaten Pandeglang',
    shortName: 'Pandeglang',
    type: 'Kabupaten',
    center: [-6.535, 105.78],
    population: 1320000,
    areaKm2: 2746.9,
    topCommodities: ['Padi/Beras', 'Singkong', 'Kelapa', 'Pisang'],
    industrialHubName: 'Sentra Agroindustri Menes & Panimbang',
    strategicNote: 'Lumbung pangan utama Banten selatan dengan surplus beras dan sentra tepung tapioka serta VCO.',
  },
  {
    code: 'KAB_LEBAK',
    name: 'Kabupaten Lebak',
    shortName: 'Lebak',
    type: 'Kabupaten',
    center: [-6.61, 106.23],
    population: 1445000,
    areaKm2: 3426.6,
    topCommodities: ['Padi/Beras', 'Pisang', 'Kelapa', 'Jagung'],
    industrialHubName: 'Koridor Agribisnis Rangkasbitung & Malingping',
    strategicNote: 'Basis produksi padi lahan kering/sawah, pisang olahan, serta gula & minyak kelapa skala ekspor.',
  },
  {
    code: 'KAB_SERANG',
    name: 'Kabupaten Serang',
    shortName: 'Kab. Serang',
    type: 'Kabupaten',
    center: [-6.14, 106.03],
    population: 1685000,
    areaKm2: 1734.3,
    topCommodities: ['Padi/Beras', 'Cabai', 'Bawang merah', 'Singkong'],
    industrialHubName: 'Kawasan Industri Cikande & Ciruas',
    strategicNote: 'Sinergi kuat antara sentra produksi pertanian utara dan pabrik pengolahan pangan skala besar.',
  },
  {
    code: 'KAB_TANGERANG',
    name: 'Kabupaten Tangerang',
    shortName: 'Kab. Tangerang',
    type: 'Kabupaten',
    center: [-6.18, 106.48],
    population: 3395000,
    areaKm2: 1011.9,
    topCommodities: ['Padi/Beras', 'Jagung', 'Cabai', 'Ubi jalar'],
    industrialHubName: 'Klaster Pengolahan Pangan Balaraja & Cikupa',
    strategicNote: 'Pusat industri manufaktur pangan terbesar Banten yang menyerap bahan baku dari seluruh kabupaten.',
  },
  {
    code: 'KOTA_SERANG',
    name: 'Kota Serang',
    shortName: 'Kota Serang',
    type: 'Kota',
    center: [-6.11, 106.16],
    population: 725000,
    areaKm2: 266.7,
    topCommodities: ['Padi/Beras', 'Cabai', 'Kedelai', 'Bawang merah'],
    industrialHubName: 'Sentra IKM Pangan Kasemen & Cipocok',
    strategicNote: 'Pusat distribusi dan pengolahan IKM pangan ibu kota provinsi dengan akselerasi kemasan modern.',
  },
  {
    code: 'KOTA_TANGERANG',
    name: 'Kota Tangerang',
    shortName: 'Kota Tangerang',
    type: 'Kota',
    center: [-6.18, 106.64],
    population: 1945000,
    areaKm2: 153.9,
    topCommodities: ['Kedelai', 'Singkong', 'Jagung', 'Cabai'],
    industrialHubName: 'Koridor Industri Pangan Batuceper & Jatiuwung',
    strategicNote: 'Sentra industri pengolahan hilir berteknologi tinggi (tepung, makanan kemasan, pakan & bumbu).',
  },
  {
    code: 'KOTA_TANGSEL',
    name: 'Kota Tangerang Selatan',
    shortName: 'Tangsel',
    type: 'Kota',
    center: [-6.31, 106.70],
    population: 1410000,
    areaKm2: 147.2,
    topCommodities: ['Kedelai', 'Pisang', 'Ubi jalar', 'Cabai'],
    industrialHubName: 'Sentra UMKM Kuliner & Pangan Olahan Serpong',
    strategicNote: 'Pasar konsumen utama produk olahan bernilai tambah tinggi dan inovasi pangan fungsional.',
  },
  {
    code: 'KOTA_CILEGON',
    name: 'Kota Cilegon',
    shortName: 'Cilegon',
    type: 'Kota',
    center: [-5.99, 106.01],
    population: 455000,
    areaKm2: 175.5,
    topCommodities: ['Padi/Beras', 'Kelapa', 'Cabai', 'Singkong'],
    industrialHubName: 'Hub Logistik Pelabuhan Merak & IKM Cilegon',
    strategicNote: 'Simpul logistik ekspor-impor pangan antar-pulau (Jawa-Sumatera) dan industri pengemasan.',
  },
];

export const COMMODITIES: CommodityMeta[] = [
  {
    id: 'padi',
    name: 'Padi/Beras',
    category: 'Serealia & Biji-bijian',
    unit: 'Ton',
    primaryProcessed: 'Beras Premium & Medium',
    secondaryProcessed: 'Tepung Beras',
    processedOptions: ['Beras Premium & Medium', 'Tepung Beras'],
    basePricePerTonMillion: 6.4,
    processedPricePerTonMillion: 15.8,
    developmentPotential: 'Sangat Tinggi',
    potentialNote: 'Modernisasi Rice Milling Unit (RMU) dan hilirisasi tepung beras serta dedak pangan.',
    valueChain: [
      { stage: 'Hulu (Bahan Baku)', product: 'Gabah Kering Panen (Padi)', conversionRate: 100, valueMultiplier: 1.0, description: 'Panen petani & kelompok tani Gapoktan' },
      { stage: 'Olahan Primer', product: 'Beras Kemasan Premium', conversionRate: 64, valueMultiplier: 2.1, description: 'Penggilingan RMU modern & fortifikasi' },
      { stage: 'Olahan Sekunder', product: 'Tepung Beras & Bihun', conversionRate: 48, valueMultiplier: 2.9, description: 'Industri tepung beras food-grade & mie beras' },
      { stage: 'Produk Akhir', product: 'Makanan Bayi & Kue Kemasan', conversionRate: 42, valueMultiplier: 3.8, description: 'Distribusi ritel modern Jabodetabek & ekspor' },
    ],
  },
  {
    id: 'jagung',
    name: 'Jagung',
    category: 'Serealia & Biji-bijian',
    unit: 'Ton',
    primaryProcessed: 'Tepung Jagung',
    secondaryProcessed: 'Pakan Ternak Konsentrat',
    processedOptions: ['Tepung Jagung', 'Pakan Ternak Konsentrat'],
    basePricePerTonMillion: 5.2,
    processedPricePerTonMillion: 11.9,
    developmentPotential: 'Tinggi',
    potentialNote: 'Integrasi industri pakan ternak unggas Banten dan tepung maizena lokal.',
    valueChain: [
      { stage: 'Hulu (Bahan Baku)', product: 'Jagung Pipilan Kering', conversionRate: 100, valueMultiplier: 1.0, description: 'Lahan kering Pandeglang, Lebak, & Tangerang' },
      { stage: 'Olahan Primer', product: 'Tepung Jagung (Grits)', conversionRate: 72, valueMultiplier: 1.9, description: 'Pengeringan silo & penggilingan kering' },
      { stage: 'Olahan Sekunder', product: 'Pakan Ternak & Maizena', conversionRate: 68, valueMultiplier: 2.5, description: 'Pabrik pakan Cikande-Balaraja & tepung pati' },
      { stage: 'Produk Akhir', product: 'Sereal & Pakan Komersial', conversionRate: 62, valueMultiplier: 3.2, description: 'Suplai peternakan terpadu & ritel nasional' },
    ],
  },
  {
    id: 'kedelai',
    name: 'Kedelai',
    category: 'Serealia & Biji-bijian',
    unit: 'Ton',
    primaryProcessed: 'Tahu & Tempe Higienis',
    secondaryProcessed: 'Susu & Tepung Kedelai',
    processedOptions: ['Tahu & Tempe Higienis', 'Susu & Tepung Kedelai'],
    basePricePerTonMillion: 9.8,
    processedPricePerTonMillion: 22.4,
    developmentPotential: 'Tinggi',
    potentialNote: 'Substitusi impor melalui sentra tempe higienis dan protein nabati siap saji.',
    valueChain: [
      { stage: 'Hulu (Bahan Baku)', product: 'Biji Kedelai Lokal', conversionRate: 100, valueMultiplier: 1.0, description: 'Budidaya kedelai rotasi lahan sawah' },
      { stage: 'Olahan Primer', product: 'Tahu & Tempe Kemasan Vakum', conversionRate: 85, valueMultiplier: 2.0, description: 'Sentra KOPTI dengan standar sanitasi BPOM' },
      { stage: 'Olahan Sekunder', product: 'Susu & Tepung Kedelai', conversionRate: 60, valueMultiplier: 2.8, description: 'Ekstraksi protein nabati & minuman UHT' },
      { stage: 'Produk Akhir', product: 'Pangan Tinggi Protein & Kecap', conversionRate: 55, valueMultiplier: 3.6, description: 'Pemasaran ritel modern & hotel-restoran' },
    ],
  },
  {
    id: 'cabai',
    name: 'Cabai',
    category: 'Hortikultura',
    unit: 'Ton',
    primaryProcessed: 'Cabai Giling & Pasta',
    secondaryProcessed: 'Saus & Bubuk Cabai',
    processedOptions: ['Cabai Giling & Pasta', 'Saus & Bubuk Cabai'],
    basePricePerTonMillion: 28.5,
    processedPricePerTonMillion: 64.0,
    developmentPotential: 'Sangat Tinggi',
    potentialNote: 'Stabilisasi inflasi pangan melalui pengeringan bubuk cabai dan pasta industri.',
    valueChain: [
      { stage: 'Hulu (Bahan Baku)', product: 'Cabai Merah & Rawit Segar', conversionRate: 100, valueMultiplier: 1.0, description: 'Sentra hortikultura Anyer, Baros, & Tangerang' },
      { stage: 'Olahan Primer', product: 'Pasta & Cabai Giling Beku', conversionRate: 76, valueMultiplier: 1.8, description: 'Cold storage & penggilingan higienis' },
      { stage: 'Olahan Sekunder', product: 'Saus Sambal & Bubuk Cabai', conversionRate: 42, valueMultiplier: 2.7, description: 'Dehidrasi oven & formulasi bumbu botol' },
      { stage: 'Produk Akhir', product: 'Bumbu Instan Industri', conversionRate: 38, valueMultiplier: 3.5, description: 'Suplai manufaktur mie instan & ekspor ASEAN' },
    ],
  },
  {
    id: 'bawang_merah',
    name: 'Bawang merah',
    category: 'Hortikultura',
    unit: 'Ton',
    primaryProcessed: 'Bawang Goreng Kemasan',
    secondaryProcessed: 'Pasta & Ekstrak Bawang',
    processedOptions: ['Bawang Goreng Kemasan', 'Pasta & Ekstrak Bawang'],
    basePricePerTonMillion: 26.0,
    processedPricePerTonMillion: 68.5,
    developmentPotential: 'Tinggi',
    potentialNote: 'Pengembangan sentra bawang goreng ekspor dan bumbu pasta di Serang-Tangerang.',
    valueChain: [
      { stage: 'Hulu (Bahan Baku)', product: 'Umbi Bawang Merah Segar', conversionRate: 100, valueMultiplier: 1.0, description: 'Pertanian pesisir utara Serang & Tangerang' },
      { stage: 'Olahan Primer', product: 'Bawang Kupas & Iris Siap Pakai', conversionRate: 80, valueMultiplier: 1.7, description: 'Grading & pengupasan mekanis' },
      { stage: 'Olahan Sekunder', product: 'Bawang Goreng Renyah', conversionRate: 35, valueMultiplier: 2.9, description: 'Vacuum frying & pengemasan nitrogen' },
      { stage: 'Produk Akhir', product: 'Ekstrak & Bumbu Kuliner Ekspor', conversionRate: 30, valueMultiplier: 3.7, description: 'Ritel premium & pasar diaspora Timur Tengah' },
    ],
  },
  {
    id: 'singkong',
    name: 'Singkong',
    category: 'Umbi-umbian',
    unit: 'Ton',
    primaryProcessed: 'Tepung Tapioka & Mocaf',
    secondaryProcessed: 'Produk Makanan Olahan',
    processedOptions: ['Tepung Tapioka & Mocaf', 'Produk Makanan Olahan'],
    basePricePerTonMillion: 2.4,
    processedPricePerTonMillion: 11.5,
    developmentPotential: 'Sangat Tinggi',
    potentialNote: 'Nilai tambah tertinggi dari konversi singkong menjadi Mocaf bebas gluten dan kerupuk/camilan.',
    valueChain: [
      { stage: 'Hulu (Bahan Baku)', product: 'Singkong Segar (Ubi Kayu)', conversionRate: 100, valueMultiplier: 1.0, description: 'Perkebunan rakyat Pandeglang & Lebak' },
      { stage: 'Olahan Primer', product: 'Tepung Tapioka & Mocaf', conversionRate: 28, valueMultiplier: 3.2, description: 'Fermentasi asam laktat & pengeringan flash' },
      { stage: 'Olahan Sekunder', product: 'Produk Makanan Olahan', conversionRate: 25, valueMultiplier: 4.5, description: 'Keripik, mi mocaf, dan premiks bakery' },
      { stage: 'Produk Akhir', product: 'Camilan Ekspor & Pangan Bebas Gluten', conversionRate: 22, valueMultiplier: 5.4, description: 'Ritel modern & industri makanan ringan' },
    ],
  },
  {
    id: 'ubi_jalar',
    name: 'Ubi jalar',
    category: 'Umbi-umbian',
    unit: 'Ton',
    primaryProcessed: 'Tepung Ubi Jalar',
    secondaryProcessed: 'Camilan & Pangan Fungsional',
    processedOptions: ['Tepung Ubi Jalar', 'Camilan & Pangan Fungsional'],
    basePricePerTonMillion: 3.8,
    processedPricePerTonMillion: 14.2,
    developmentPotential: 'Sedang',
    potentialNote: 'Potensi olahan pasta ubi ungu untuk industri roti, es krim, dan pangan fungsional.',
    valueChain: [
      { stage: 'Hulu (Bahan Baku)', product: 'Ubi Jalar Ungu & Madu', conversionRate: 100, valueMultiplier: 1.0, description: 'Lahan tadah hujan dataran tinggi Lebak' },
      { stage: 'Olahan Primer', product: 'Tepung & Pasta Ubi Jalar', conversionRate: 32, valueMultiplier: 2.6, description: 'Pengukusan & penggilingan tepung halus' },
      { stage: 'Olahan Sekunder', product: 'Camilan & Pangan Fungsional', conversionRate: 28, valueMultiplier: 3.7, description: 'Stik ubi, biskuit serat tinggi, & pewarna alami' },
      { stage: 'Produk Akhir', product: 'Produk Bakery Sehat Kemasan', conversionRate: 24, valueMultiplier: 4.4, description: 'Distribusi kafe, hotel, dan e-commerce' },
    ],
  },
  {
    id: 'kelapa',
    name: 'Kelapa',
    category: 'Buah & Perkebunan Pangan',
    unit: 'Ton',
    primaryProcessed: 'Minyak Kelapa & Santan Kemasan',
    secondaryProcessed: 'Virgin Coconut Oil (VCO)',
    processedOptions: ['Minyak Kelapa & Santan Kemasan', 'Virgin Coconut Oil (VCO)'],
    basePricePerTonMillion: 4.6,
    processedPricePerTonMillion: 29.0,
    developmentPotential: 'Sangat Tinggi',
    potentialNote: 'Komoditas unggulan pesisir selatan untuk VCO standar ekspor, santan UHT, dan gula semut.',
    valueChain: [
      { stage: 'Hulu (Bahan Baku)', product: 'Kelapa Butir Dalam & Hibrida', conversionRate: 100, valueMultiplier: 1.0, description: 'Sentra kelapa pesisir Pandeglang & Lebak' },
      { stage: 'Olahan Primer', product: 'Kopra Putih & Santan Kemasan', conversionRate: 45, valueMultiplier: 2.8, description: 'Pemisahan daging kelapa & pasteurisasi' },
      { stage: 'Olahan Sekunder', product: 'Virgin Coconut Oil (VCO)', conversionRate: 22, valueMultiplier: 5.2, description: 'Cold-pressed centrifuge VCO murni' },
      { stage: 'Produk Akhir', product: 'Minyak Pangan & Kosmetika Alami', conversionRate: 20, valueMultiplier: 6.3, description: 'Ekspor Eropa, Jepang, dan ritel kesehatan' },
    ],
  },
  {
    id: 'pisang',
    name: 'Pisang',
    category: 'Buah & Perkebunan Pangan',
    unit: 'Ton',
    primaryProcessed: 'Keripik Pisang Aneka Rasa',
    secondaryProcessed: 'Tepung Pisang & Sale',
    processedOptions: ['Keripik Pisang Aneka Rasa', 'Tepung Pisang & Sale'],
    basePricePerTonMillion: 4.9,
    processedPricePerTonMillion: 19.6,
    developmentPotential: 'Tinggi',
    potentialNote: 'Penguatan klaster IKM keripik & tepung pisang Lebak-Pandeglang dengan sertifikasi halal & PIRT.',
    valueChain: [
      { stage: 'Hulu (Bahan Baku)', product: 'Pisang Tanduk, Kepok, & Raja', conversionRate: 100, valueMultiplier: 1.0, description: 'Kebun rakyat Lebak & Pandeglang' },
      { stage: 'Olahan Primer', product: 'Keripik Pisang Vakum', conversionRate: 36, valueMultiplier: 2.9, description: 'Penggorengan vakum rendah minyak' },
      { stage: 'Olahan Sekunder', product: 'Tepung Pisang & Sale Kemasan', conversionRate: 28, valueMultiplier: 3.9, description: 'Pengeringan higienis & pelapisan rasa' },
      { stage: 'Produk Akhir', product: 'Oleh-Oleh Khas Banten & Ekspor', conversionRate: 26, valueMultiplier: 4.6, description: 'Gerai bandara Soekarno-Hatta & ritel modern' },
    ],
  },
];

// Faktor bobot distribusi produksi antar kabupaten/kota dan komoditas agar realistis & konsisten
const REGION_COMMODITY_WEIGHTS: Record<RegionCode, Record<CommodityId, number>> = {
  KAB_PANDEGLANG: {
    padi: 0.29,
    jagung: 0.24,
    kedelai: 0.26,
    cabai: 0.16,
    bawang_merah: 0.12,
    singkong: 0.34,
    ubi_jalar: 0.28,
    kelapa: 0.42,
    pisang: 0.33,
  },
  KAB_LEBAK: {
    padi: 0.27,
    jagung: 0.26,
    kedelai: 0.22,
    cabai: 0.14,
    bawang_merah: 0.08,
    singkong: 0.31,
    ubi_jalar: 0.34,
    kelapa: 0.36,
    pisang: 0.38,
  },
  KAB_SERANG: {
    padi: 0.24,
    jagung: 0.19,
    kedelai: 0.18,
    cabai: 0.31,
    bawang_merah: 0.41,
    singkong: 0.15,
    ubi_jalar: 0.16,
    kelapa: 0.12,
    pisang: 0.13,
  },
  KAB_TANGERANG: {
    padi: 0.13,
    jagung: 0.18,
    kedelai: 0.14,
    cabai: 0.22,
    bawang_merah: 0.23,
    singkong: 0.11,
    ubi_jalar: 0.12,
    kelapa: 0.05,
    pisang: 0.08,
  },
  KOTA_SERANG: {
    padi: 0.05,
    jagung: 0.06,
    kedelai: 0.08,
    cabai: 0.09,
    bawang_merah: 0.10,
    singkong: 0.04,
    ubi_jalar: 0.04,
    kelapa: 0.02,
    pisang: 0.03,
  },
  KOTA_TANGERANG: {
    padi: 0.008,
    jagung: 0.03,
    kedelai: 0.06,
    cabai: 0.03,
    bawang_merah: 0.025,
    singkong: 0.02,
    ubi_jalar: 0.02,
    kelapa: 0.01,
    pisang: 0.02,
  },
  KOTA_TANGSEL: {
    padi: 0.004,
    jagung: 0.02,
    kedelai: 0.04,
    cabai: 0.025,
    bawang_merah: 0.015,
    singkong: 0.015,
    ubi_jalar: 0.025,
    kelapa: 0.005,
    pisang: 0.015,
  },
  KOTA_CILEGON: {
    padi: 0.008,
    jagung: 0.02,
    kedelai: 0.02,
    cabai: 0.025,
    bawang_merah: 0.02,
    singkong: 0.015,
    ubi_jalar: 0.015,
    kelapa: 0.015,
    pisang: 0.015,
  },
};

// Total produksi bahan baku tahunan Provinsi Banten 2025 (dalam ton)
const BASE_ANNUAL_RAW_TON: Record<CommodityId, number> = {
  padi: 1685000,
  jagung: 142000,
  kedelai: 18500,
  cabai: 46800,
  bawang_merah: 32400,
  singkong: 315000,
  ubi_jalar: 68500,
  kelapa: 194000,
  pisang: 248000,
};

// Persentase bahan baku yang masuk jalur hilirisasi pada 2025 (bervariasi per wilayah: sentra industri Tangerang/Serang menyerap lebih tinggi)
const BASE_HILIRISASI_PCT: Record<CommodityId, number> = {
  padi: 68.5,
  jagung: 54.0,
  kedelai: 76.0,
  cabai: 34.5,
  bawang_merah: 39.0,
  singkong: 58.0,
  ubi_jalar: 41.5,
  kelapa: 51.0,
  pisang: 46.5,
};

// Rasio rendemen olahan (ton produk olahan per ton bahan baku yang dihilirisasi)
const CONVERSION_YIELD: Record<CommodityId, number> = {
  padi: 0.64,
  jagung: 0.72,
  kedelai: 0.85,
  cabai: 0.56,
  bawang_merah: 0.45,
  singkong: 0.34,
  ubi_jalar: 0.38,
  kelapa: 0.36,
  pisang: 0.40,
};

// Faktor permintaan pangan per wilayah (dipengaruhi populasi & industri)
const REGION_DEMAND_SHARE: Record<RegionCode, number> = {
  KAB_TANGERANG: 0.275,
  KOTA_TANGERANG: 0.165,
  KAB_SERANG: 0.135,
  KOTA_TANGSEL: 0.125,
  KAB_LEBAK: 0.112,
  KAB_PANDEGLANG: 0.101,
  KOTA_SERANG: 0.056,
  KOTA_CILEGON: 0.031,
};

// Total kebutuhan pangan tahunan Banten (sedikit di bawah produksi total bahan baku pangan pokok sehingga provinsi surplus agregat, namun Tangerang Raya & Cilegon defisit pasokan hulu)
const BASE_ANNUAL_DEMAND_TON: Record<CommodityId, number> = {
  padi: 1320000,
  jagung: 158000,
  kedelai: 64000,
  cabai: 42000,
  bawang_merah: 36000,
  singkong: 215000,
  ubi_jalar: 52000,
  kelapa: 135000,
  pisang: 175000,
};

// Profil musiman panen bulanan (1..12)
const SEASONAL_CURVE: Record<CommodityId, number[]> = {
  padi: [0.068, 0.088, 0.122, 0.115, 0.085, 0.065, 0.072, 0.095, 0.102, 0.078, 0.058, 0.052],
  jagung: [0.072, 0.084, 0.098, 0.094, 0.082, 0.075, 0.080, 0.092, 0.095, 0.084, 0.074, 0.070],
  kedelai: [0.065, 0.070, 0.085, 0.090, 0.095, 0.105, 0.110, 0.095, 0.085, 0.075, 0.068, 0.062],
  cabai: [0.075, 0.072, 0.078, 0.084, 0.090, 0.096, 0.098, 0.092, 0.085, 0.080, 0.076, 0.074],
  bawang_merah: [0.068, 0.066, 0.076, 0.085, 0.094, 0.104, 0.108, 0.098, 0.086, 0.078, 0.070, 0.067],
  singkong: [0.076, 0.078, 0.082, 0.084, 0.088, 0.092, 0.094, 0.090, 0.086, 0.080, 0.076, 0.074],
  ubi_jalar: [0.078, 0.076, 0.080, 0.084, 0.086, 0.090, 0.092, 0.090, 0.084, 0.082, 0.080, 0.078],
  kelapa: [0.080, 0.081, 0.084, 0.085, 0.086, 0.086, 0.085, 0.085, 0.084, 0.083, 0.081, 0.080],
  pisang: [0.078, 0.079, 0.082, 0.084, 0.086, 0.088, 0.087, 0.086, 0.084, 0.083, 0.082, 0.081],
};

// Unit industri pengolahan dasar per wilayah x komoditas
const BASE_INDUSTRY_UNITS: Record<RegionCode, Record<CommodityId, number>> = {
  KAB_PANDEGLANG: { padi: 42, jagung: 8, kedelai: 14, cabai: 6, bawang_merah: 4, singkong: 26, ubi_jalar: 9, kelapa: 28, pisang: 24 },
  KAB_LEBAK: { padi: 38, jagung: 9, kedelai: 12, cabai: 5, bawang_merah: 3, singkong: 22, ubi_jalar: 11, kelapa: 24, pisang: 27 },
  KAB_SERANG: { padi: 46, jagung: 14, kedelai: 19, cabai: 15, bawang_merah: 18, singkong: 14, ubi_jalar: 7, kelapa: 11, pisang: 10 },
  KAB_TANGERANG: { padi: 29, jagung: 18, kedelai: 26, cabai: 14, bawang_merah: 12, singkong: 19, ubi_jalar: 8, kelapa: 9, pisang: 12 },
  KOTA_SERANG: { padi: 16, jagung: 5, kedelai: 15, cabai: 8, bawang_merah: 9, singkong: 7, ubi_jalar: 4, kelapa: 4, pisang: 6 },
  KOTA_TANGERANG: { padi: 11, jagung: 12, kedelai: 24, cabai: 9, bawang_merah: 7, singkong: 15, ubi_jalar: 6, kelapa: 6, pisang: 8 },
  KOTA_TANGSEL: { padi: 4, jagung: 4, kedelai: 18, cabai: 6, bawang_merah: 4, singkong: 9, ubi_jalar: 7, kelapa: 3, pisang: 9 },
  KOTA_CILEGON: { padi: 6, jagung: 4, kedelai: 8, cabai: 4, bawang_merah: 4, singkong: 5, ubi_jalar: 2, kelapa: 5, pisang: 4 },
};

const YEAR_GROWTH: Record<number, { prod: number; hilirisasiBonus: number; unitsBonus: number; demand: number }> = {
  2024: { prod: 0.935, hilirisasiBonus: -4.2, unitsBonus: 0.90, demand: 0.96 },
  2025: { prod: 1.0, hilirisasiBonus: 0.0, unitsBonus: 1.0, demand: 1.0 },
  2026: { prod: 1.068, hilirisasiBonus: 4.8, unitsBonus: 1.09, demand: 1.032 },
};

function deterministicJitter(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return (x - Math.floor(x)) * 0.06 - 0.03; // -3% .. +3%
}

function resolvePotential(hilirisasiRate: number, basePotential: DevelopmentPotential): DevelopmentPotential {
  if (basePotential === 'Sangat Tinggi' && hilirisasiRate < 65) return 'Sangat Tinggi';
  if (hilirisasiRate >= 68) return 'Tinggi';
  if (hilirisasiRate >= 45) return basePotential;
  return 'Sangat Tinggi';
}

export function generateAllProductionRecords(): MonthlyProductionRecord[] {
  const records: MonthlyProductionRecord[] = [];
  let seed = 1;

  for (const year of AVAILABLE_YEARS) {
    const yg = YEAR_GROWTH[year];
    for (let month = 1; month <= 12; month++) {
      for (const region of REGIONS) {
        for (const commodity of COMMODITIES) {
          seed++;
          const jitter = deterministicJitter(seed);
          const regWeight = REGION_COMMODITY_WEIGHTS[region.code][commodity.id];
          const seasonWeight = SEASONAL_CURVE[commodity.id][month - 1];

          const rawTon = Math.round(
            BASE_ANNUAL_RAW_TON[commodity.id] * regWeight * seasonWeight * yg.prod * (1 + jitter)
          );

          // Wilayah industri (Tangerang/Serang) memiliki tingkat hilirisasi sedikit lebih tinggi
          const regionalHilirisasiModifier =
            region.code === 'KAB_TANGERANG' || region.code === 'KOTA_TANGERANG'
              ? 8.5
              : region.code === 'KAB_SERANG' || region.code === 'KOTA_SERANG'
              ? 4.0
              : region.code === 'KOTA_TANGSEL' || region.code === 'KOTA_CILEGON'
              ? 5.5
              : -2.5;

          const hilirisasiRate = Math.min(
            92,
            Math.max(
              18,
              Number(
                (
                  BASE_HILIRISASI_PCT[commodity.id] +
                  yg.hilirisasiBonus +
                  regionalHilirisasiModifier +
                  jitter * 45
                ).toFixed(1)
              )
            )
          );

          // Pilih produk olahan primer vs sekunder berdasarkan komposisi bulan/wilayah
          const useSecondary = (month + region.name.length) % 3 === 0;
          const processedProduct = useSecondary
            ? commodity.secondaryProcessed
            : commodity.primaryProcessed;

          const processedVolumeTon = Math.round(
            rawTon * (hilirisasiRate / 100) * CONVERSION_YIELD[commodity.id] * (useSecondary ? 0.92 : 1.04)
          );

          const foodDemandTon = Math.round(
            (BASE_ANNUAL_DEMAND_TON[commodity.id] / 12) *
              REGION_DEMAND_SHARE[region.code] *
              yg.demand *
              (1 + (month === 3 || month === 4 || month === 12 ? 0.08 : 0))
          );

          const units = Math.max(
            1,
            Math.round(BASE_INDUSTRY_UNITS[region.code][commodity.id] * yg.unitsBonus)
          );

          // Estimasi nilai ekonomi hilirisasi (Rp Miliar) = volume olahan * harga olahan + sisa bahan baku terjual segar * harga dasar * faktor nilai tambah
          const processedValueMiliar =
            (processedVolumeTon * commodity.processedPricePerTonMillion * (useSecondary ? 1.18 : 0.95)) /
            1000;
          const rawMarketedValueMiliar =
            (rawTon * (1 - hilirisasiRate / 100) * commodity.basePricePerTonMillion) / 1000;
          const economicValueMiliar = Number(
            (processedValueMiliar + rawMarketedValueMiliar * 0.35).toFixed(2)
          );

          records.push({
            id: `${year}-${month}-${region.code}-${commodity.id}`,
            year,
            month,
            regionCode: region.code,
            regionName: region.name,
            commodityId: commodity.id,
            commodityName: commodity.name,
            category: commodity.category,
            processedProduct,
            rawProductionTon: rawTon,
            processedVolumeTon,
            foodDemandTon,
            processingUnits: units,
            economicValueMiliar,
            hilirisasiRatePct: hilirisasiRate,
            developmentPotential: resolvePotential(hilirisasiRate, commodity.developmentPotential),
          });
        }
      }
    }
  }

  return records;
}

export const ALL_PRODUCTION_RECORDS: MonthlyProductionRecord[] = generateAllProductionRecords();

export const PROCESSING_INDUSTRIES: ProcessingIndustryUnit[] = [
  {
    id: 'IND-001',
    name: 'PT Agro Padi Banten Mandiri',
    regionCode: 'KAB_PANDEGLANG',
    regionName: 'Kabupaten Pandeglang',
    commodityId: 'padi',
    commodityName: 'Padi/Beras',
    processedProduct: 'Beras Premium & Medium',
    scale: 'Besar',
    annualCapacityTon: 85000,
    utilizationPct: 84,
    workforce: 240,
    status: 'Beroperasi Optimal',
  },
  {
    id: 'IND-002',
    name: 'Sentra Tapioka & Mocaf Cibaliung',
    regionCode: 'KAB_PANDEGLANG',
    regionName: 'Kabupaten Pandeglang',
    commodityId: 'singkong',
    commodityName: 'Singkong',
    processedProduct: 'Tepung Tapioka & Mocaf',
    scale: 'Menengah',
    annualCapacityTon: 32000,
    utilizationPct: 76,
    workforce: 118,
    status: 'Ekspansi Kapasitas',
  },
  {
    id: 'IND-003',
    name: 'CV Krakatau Coco Nusantara',
    regionCode: 'KAB_PANDEGLANG',
    regionName: 'Kabupaten Pandeglang',
    commodityId: 'kelapa',
    commodityName: 'Kelapa',
    processedProduct: 'Virgin Coconut Oil (VCO)',
    scale: 'Menengah',
    annualCapacityTon: 14500,
    utilizationPct: 71,
    workforce: 95,
    status: 'Ekspansi Kapasitas',
  },
  {
    id: 'IND-004',
    name: 'PT Rangkas Agro Sejahtera',
    regionCode: 'KAB_LEBAK',
    regionName: 'Kabupaten Lebak',
    commodityId: 'padi',
    commodityName: 'Padi/Beras',
    processedProduct: 'Tepung Beras',
    scale: 'Besar',
    annualCapacityTon: 62000,
    utilizationPct: 81,
    workforce: 190,
    status: 'Beroperasi Optimal',
  },
  {
    id: 'IND-005',
    name: 'Klaster IKM Pisang Mulya Lebak',
    regionCode: 'KAB_LEBAK',
    regionName: 'Kabupaten Lebak',
    commodityId: 'pisang',
    commodityName: 'Pisang',
    processedProduct: 'Keripik Pisang Aneka Rasa',
    scale: 'IKM / Sentra',
    annualCapacityTon: 11200,
    utilizationPct: 68,
    workforce: 145,
    status: 'Perlu Kemitraan Hulu',
  },
  {
    id: 'IND-006',
    name: 'Koperasi Agro Ubi Baduy Jaya',
    regionCode: 'KAB_LEBAK',
    regionName: 'Kabupaten Lebak',
    commodityId: 'ubi_jalar',
    commodityName: 'Ubi jalar',
    processedProduct: 'Tepung Ubi Jalar',
    scale: 'IKM / Sentra',
    annualCapacityTon: 7800,
    utilizationPct: 64,
    workforce: 72,
    status: 'Perlu Kemitraan Hulu',
  },
  {
    id: 'IND-007',
    name: 'PT Cikande Food Processing',
    regionCode: 'KAB_SERANG',
    regionName: 'Kabupaten Serang',
    commodityId: 'cabai',
    commodityName: 'Cabai',
    processedProduct: 'Saus & Bubuk Cabai',
    scale: 'Besar',
    annualCapacityTon: 18500,
    utilizationPct: 88,
    workforce: 310,
    status: 'Beroperasi Optimal',
  },
  {
    id: 'IND-008',
    name: 'Sentra Bawang Goreng Pontang',
    regionCode: 'KAB_SERANG',
    regionName: 'Kabupaten Serang',
    commodityId: 'bawang_merah',
    commodityName: 'Bawang merah',
    processedProduct: 'Bawang Goreng Kemasan',
    scale: 'Menengah',
    annualCapacityTon: 9400,
    utilizationPct: 79,
    workforce: 130,
    status: 'Ekspansi Kapasitas',
  },
  {
    id: 'IND-009',
    name: 'PT Balaraja Pakan & Pangan',
    regionCode: 'KAB_TANGERANG',
    regionName: 'Kabupaten Tangerang',
    commodityId: 'jagung',
    commodityName: 'Jagung',
    processedProduct: 'Pakan Ternak Konsentrat',
    scale: 'Besar',
    annualCapacityTon: 96000,
    utilizationPct: 91,
    workforce: 420,
    status: 'Beroperasi Optimal',
  },
  {
    id: 'IND-010',
    name: 'PT Cisadane Serealia Industri',
    regionCode: 'KOTA_TANGERANG',
    regionName: 'Kota Tangerang',
    commodityId: 'kedelai',
    commodityName: 'Kedelai',
    processedProduct: 'Susu & Tepung Kedelai',
    scale: 'Besar',
    annualCapacityTon: 28000,
    utilizationPct: 86,
    workforce: 265,
    status: 'Beroperasi Optimal',
  },
  {
    id: 'IND-011',
    name: 'Sentra Tahu Tempe Modern Kasemen',
    regionCode: 'KOTA_SERANG',
    regionName: 'Kota Serang',
    commodityId: 'kedelai',
    commodityName: 'Kedelai',
    processedProduct: 'Tahu & Tempe Higienis',
    scale: 'IKM / Sentra',
    annualCapacityTon: 12600,
    utilizationPct: 74,
    workforce: 165,
    status: 'Ekspansi Kapasitas',
  },
  {
    id: 'IND-012',
    name: 'PT Selat Sunda Agro Logistik',
    regionCode: 'KOTA_CILEGON',
    regionName: 'Kota Cilegon',
    commodityId: 'kelapa',
    commodityName: 'Kelapa',
    processedProduct: 'Minyak Kelapa & Santan Kemasan',
    scale: 'Menengah',
    annualCapacityTon: 16000,
    utilizationPct: 77,
    workforce: 112,
    status: 'Beroperasi Optimal',
  },
  {
    id: 'IND-013',
    name: 'Serpong Functional Food Hub',
    regionCode: 'KOTA_TANGSEL',
    regionName: 'Kota Tangerang Selatan',
    commodityId: 'singkong',
    commodityName: 'Singkong',
    processedProduct: 'Produk Makanan Olahan',
    scale: 'Menengah',
    annualCapacityTon: 14200,
    utilizationPct: 82,
    workforce: 154,
    status: 'Beroperasi Optimal',
  },
];
