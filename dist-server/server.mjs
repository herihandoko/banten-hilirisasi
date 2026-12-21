// server.ts
import "dotenv/config";
import express from "express";
import fs2 from "node:fs";
import path2 from "node:path";
import { fileURLToPath } from "node:url";

// src/server/db.ts
import pg from "pg";

// src/data/sectors.ts
var BANTEN_SECTORS = [
  {
    id: "pangan",
    name: "Sektor Pangan",
    shortName: "Pangan",
    status: "active",
    phaseLabel: "Tahap 1 \xB7 Aktif",
    description: "Pemantauan produksi hulu, rantai pengolahan, neraca surplus-defisit, dan nilai tambah 9 komoditas pangan prioritas.",
    leadAgency: "Dinas Pertanian & Ketahanan Pangan",
    priorityRegions: ["Kab. Pandeglang", "Kab. Lebak", "Kab. Serang"],
    plannedCommodities: ["Padi/Beras", "Jagung", "Singkong", "Kelapa", "Pisang", "Cabai"],
    targetOutputs: ["Tepung Beras", "Pakan Ternak", "Tapioka", "VCO", "Keripik Pisang"],
    accentBg: "bg-emerald-500/12 dark:bg-emerald-500/15",
    accentText: "text-emerald-700 dark:text-emerald-400"
  },
  {
    id: "perikanan",
    name: "Perikanan & Kelautan",
    shortName: "Perikanan",
    status: "upcoming",
    phaseLabel: "Tahap 2 \xB7 Segera",
    description: "Hilirisasi hasil tangkap pesisir barat-utara dan budidaya tambak menuju produk olahan bernilai ekspor.",
    leadAgency: "Dinas Kelautan & Perikanan",
    priorityRegions: ["Kab. Serang", "Kab. Pandeglang", "Kab. Tangerang"],
    plannedCommodities: ["Udang Vaname", "Bandeng", "Tuna/Tongkol", "Rumput Laut"],
    targetOutputs: ["Fillet Beku", "Surimi", "Tepung Ikan", "Olahan Rumput Laut"],
    accentBg: "bg-sky-500/12 dark:bg-sky-500/15",
    accentText: "text-sky-700 dark:text-sky-400"
  },
  {
    id: "perkebunan",
    name: "Perkebunan",
    shortName: "Perkebunan",
    status: "upcoming",
    phaseLabel: "Tahap 2 \xB7 Segera",
    description: "Pengembangan rantai nilai komoditas perkebunan rakyat selatan Banten termasuk industri turunan gula aren dan kopi.",
    leadAgency: "Dinas Pertanian (Bid. Perkebunan)",
    priorityRegions: ["Kab. Lebak", "Kab. Pandeglang"],
    plannedCommodities: ["Kelapa Sawit", "Aren", "Kopi Robusta", "Karet", "Kakao"],
    targetOutputs: ["Gula Semut Organik", "Kopi Sangrai", "Minyak Nabati", "Lateks Olahan"],
    accentBg: "bg-amber-500/12 dark:bg-amber-500/15",
    accentText: "text-amber-700 dark:text-amber-400"
  },
  {
    id: "peternakan",
    name: "Peternakan",
    shortName: "Peternakan",
    status: "upcoming",
    phaseLabel: "Tahap 3 \xB7 Rencana",
    description: "Integrasi hulu pakan jagung dengan budidaya ternak, rumah potong modern, dan pengolahan protein hewani.",
    leadAgency: "Dinas Pertanian (Bid. Peternakan)",
    priorityRegions: ["Kab. Tangerang", "Kab. Serang", "Kab. Lebak"],
    plannedCommodities: ["Sapi Potong", "Kerbau", "Ayam Ras", "Telur Ayam"],
    targetOutputs: ["Daging Beku Higienis", "Sosis & Nugget", "Pakan Komplit", "Olahan Susu"],
    accentBg: "bg-rose-500/12 dark:bg-rose-500/15",
    accentText: "text-rose-700 dark:text-rose-400"
  },
  {
    id: "manufaktur",
    name: "Industri & Baja",
    shortName: "Industri",
    status: "upcoming",
    phaseLabel: "Tahap 3 \xB7 Rencana",
    description: "Pemetaan kapasitas kawasan industri berat, baja hilir, petrokimia, serta rantai pasok komponen manufaktur.",
    leadAgency: "Dinas Perindustrian & Perdagangan",
    priorityRegions: ["Kota Cilegon", "Kab. Serang", "Kab. Tangerang"],
    plannedCommodities: ["Baja Lembaran", "Resin Petrokimia", "Kemasan Industri", "Komponen Otomotif"],
    targetOutputs: ["Baja Konstruksi Presisi", "Produk Polimer", "Kemasan Pangan Ramah Lingkungan"],
    accentBg: "bg-indigo-500/12 dark:bg-indigo-500/15",
    accentText: "text-indigo-700 dark:text-indigo-400"
  },
  {
    id: "energi",
    name: "Energi & Tambang",
    shortName: "Energi",
    status: "upcoming",
    phaseLabel: "Tahap 4 \xB7 Rencana",
    description: "Monitoring potensi energi terbarukan panas bumi, gas industri, dan hilirisasi mineral non-logam bernilai tinggi.",
    leadAgency: "Dinas Energi & Sumber Daya Mineral",
    priorityRegions: ["Kab. Serang", "Kab. Pandeglang", "Kab. Lebak"],
    plannedCommodities: ["Pasir Silika", "Panas Bumi", "Batu Andesit", "Lempung Industri"],
    targetOutputs: ["Kaca Surya", "Listrik EBT", "Keramik Teknis", "Material Konstruksi"],
    accentBg: "bg-teal-500/12 dark:bg-teal-500/15",
    accentText: "text-teal-700 dark:text-teal-400"
  }
];

// src/data/mockHilirisasiData.ts
var AVAILABLE_YEARS = [2024, 2025, 2026];
var REGIONS = [
  {
    code: "KAB_PANDEGLANG",
    name: "Kabupaten Pandeglang",
    shortName: "Pandeglang",
    type: "Kabupaten",
    center: [-6.535, 105.78],
    population: 132e4,
    areaKm2: 2746.9,
    topCommodities: ["Padi/Beras", "Singkong", "Kelapa", "Pisang"],
    industrialHubName: "Sentra Agroindustri Menes & Panimbang",
    strategicNote: "Lumbung pangan utama Banten selatan dengan surplus beras dan sentra tepung tapioka serta VCO."
  },
  {
    code: "KAB_LEBAK",
    name: "Kabupaten Lebak",
    shortName: "Lebak",
    type: "Kabupaten",
    center: [-6.61, 106.23],
    population: 1445e3,
    areaKm2: 3426.6,
    topCommodities: ["Padi/Beras", "Pisang", "Kelapa", "Jagung"],
    industrialHubName: "Koridor Agribisnis Rangkasbitung & Malingping",
    strategicNote: "Basis produksi padi lahan kering/sawah, pisang olahan, serta gula & minyak kelapa skala ekspor."
  },
  {
    code: "KAB_SERANG",
    name: "Kabupaten Serang",
    shortName: "Kab. Serang",
    type: "Kabupaten",
    center: [-6.14, 106.03],
    population: 1685e3,
    areaKm2: 1734.3,
    topCommodities: ["Padi/Beras", "Cabai", "Bawang merah", "Singkong"],
    industrialHubName: "Kawasan Industri Cikande & Ciruas",
    strategicNote: "Sinergi kuat antara sentra produksi pertanian utara dan pabrik pengolahan pangan skala besar."
  },
  {
    code: "KAB_TANGERANG",
    name: "Kabupaten Tangerang",
    shortName: "Kab. Tangerang",
    type: "Kabupaten",
    center: [-6.18, 106.48],
    population: 3395e3,
    areaKm2: 1011.9,
    topCommodities: ["Padi/Beras", "Jagung", "Cabai", "Ubi jalar"],
    industrialHubName: "Klaster Pengolahan Pangan Balaraja & Cikupa",
    strategicNote: "Pusat industri manufaktur pangan terbesar Banten yang menyerap bahan baku dari seluruh kabupaten."
  },
  {
    code: "KOTA_SERANG",
    name: "Kota Serang",
    shortName: "Kota Serang",
    type: "Kota",
    center: [-6.11, 106.16],
    population: 725e3,
    areaKm2: 266.7,
    topCommodities: ["Padi/Beras", "Cabai", "Kedelai", "Bawang merah"],
    industrialHubName: "Sentra IKM Pangan Kasemen & Cipocok",
    strategicNote: "Pusat distribusi dan pengolahan IKM pangan ibu kota provinsi dengan akselerasi kemasan modern."
  },
  {
    code: "KOTA_TANGERANG",
    name: "Kota Tangerang",
    shortName: "Kota Tangerang",
    type: "Kota",
    center: [-6.18, 106.64],
    population: 1945e3,
    areaKm2: 153.9,
    topCommodities: ["Kedelai", "Singkong", "Jagung", "Cabai"],
    industrialHubName: "Koridor Industri Pangan Batuceper & Jatiuwung",
    strategicNote: "Sentra industri pengolahan hilir berteknologi tinggi (tepung, makanan kemasan, pakan & bumbu)."
  },
  {
    code: "KOTA_TANGSEL",
    name: "Kota Tangerang Selatan",
    shortName: "Tangsel",
    type: "Kota",
    center: [-6.31, 106.7],
    population: 141e4,
    areaKm2: 147.2,
    topCommodities: ["Kedelai", "Pisang", "Ubi jalar", "Cabai"],
    industrialHubName: "Sentra UMKM Kuliner & Pangan Olahan Serpong",
    strategicNote: "Pasar konsumen utama produk olahan bernilai tambah tinggi dan inovasi pangan fungsional."
  },
  {
    code: "KOTA_CILEGON",
    name: "Kota Cilegon",
    shortName: "Cilegon",
    type: "Kota",
    center: [-5.99, 106.01],
    population: 455e3,
    areaKm2: 175.5,
    topCommodities: ["Padi/Beras", "Kelapa", "Cabai", "Singkong"],
    industrialHubName: "Hub Logistik Pelabuhan Merak & IKM Cilegon",
    strategicNote: "Simpul logistik ekspor-impor pangan antar-pulau (Jawa-Sumatera) dan industri pengemasan."
  }
];
var COMMODITIES = [
  {
    id: "padi",
    name: "Padi/Beras",
    category: "Serealia & Biji-bijian",
    unit: "Ton",
    primaryProcessed: "Beras Premium & Medium",
    secondaryProcessed: "Tepung Beras",
    processedOptions: ["Beras Premium & Medium", "Tepung Beras"],
    basePricePerTonMillion: 6.4,
    processedPricePerTonMillion: 15.8,
    developmentPotential: "Sangat Tinggi",
    potentialNote: "Modernisasi Rice Milling Unit (RMU) dan hilirisasi tepung beras serta dedak pangan.",
    valueChain: [
      { stage: "Hulu (Bahan Baku)", product: "Gabah Kering Panen (Padi)", conversionRate: 100, valueMultiplier: 1, description: "Panen petani & kelompok tani Gapoktan" },
      { stage: "Olahan Primer", product: "Beras Kemasan Premium", conversionRate: 64, valueMultiplier: 2.1, description: "Penggilingan RMU modern & fortifikasi" },
      { stage: "Olahan Sekunder", product: "Tepung Beras & Bihun", conversionRate: 48, valueMultiplier: 2.9, description: "Industri tepung beras food-grade & mie beras" },
      { stage: "Produk Akhir", product: "Makanan Bayi & Kue Kemasan", conversionRate: 42, valueMultiplier: 3.8, description: "Distribusi ritel modern Jabodetabek & ekspor" }
    ]
  },
  {
    id: "jagung",
    name: "Jagung",
    category: "Serealia & Biji-bijian",
    unit: "Ton",
    primaryProcessed: "Tepung Jagung",
    secondaryProcessed: "Pakan Ternak Konsentrat",
    processedOptions: ["Tepung Jagung", "Pakan Ternak Konsentrat"],
    basePricePerTonMillion: 5.2,
    processedPricePerTonMillion: 11.9,
    developmentPotential: "Tinggi",
    potentialNote: "Integrasi industri pakan ternak unggas Banten dan tepung maizena lokal.",
    valueChain: [
      { stage: "Hulu (Bahan Baku)", product: "Jagung Pipilan Kering", conversionRate: 100, valueMultiplier: 1, description: "Lahan kering Pandeglang, Lebak, & Tangerang" },
      { stage: "Olahan Primer", product: "Tepung Jagung (Grits)", conversionRate: 72, valueMultiplier: 1.9, description: "Pengeringan silo & penggilingan kering" },
      { stage: "Olahan Sekunder", product: "Pakan Ternak & Maizena", conversionRate: 68, valueMultiplier: 2.5, description: "Pabrik pakan Cikande-Balaraja & tepung pati" },
      { stage: "Produk Akhir", product: "Sereal & Pakan Komersial", conversionRate: 62, valueMultiplier: 3.2, description: "Suplai peternakan terpadu & ritel nasional" }
    ]
  },
  {
    id: "kedelai",
    name: "Kedelai",
    category: "Serealia & Biji-bijian",
    unit: "Ton",
    primaryProcessed: "Tahu & Tempe Higienis",
    secondaryProcessed: "Susu & Tepung Kedelai",
    processedOptions: ["Tahu & Tempe Higienis", "Susu & Tepung Kedelai"],
    basePricePerTonMillion: 9.8,
    processedPricePerTonMillion: 22.4,
    developmentPotential: "Tinggi",
    potentialNote: "Substitusi impor melalui sentra tempe higienis dan protein nabati siap saji.",
    valueChain: [
      { stage: "Hulu (Bahan Baku)", product: "Biji Kedelai Lokal", conversionRate: 100, valueMultiplier: 1, description: "Budidaya kedelai rotasi lahan sawah" },
      { stage: "Olahan Primer", product: "Tahu & Tempe Kemasan Vakum", conversionRate: 85, valueMultiplier: 2, description: "Sentra KOPTI dengan standar sanitasi BPOM" },
      { stage: "Olahan Sekunder", product: "Susu & Tepung Kedelai", conversionRate: 60, valueMultiplier: 2.8, description: "Ekstraksi protein nabati & minuman UHT" },
      { stage: "Produk Akhir", product: "Pangan Tinggi Protein & Kecap", conversionRate: 55, valueMultiplier: 3.6, description: "Pemasaran ritel modern & hotel-restoran" }
    ]
  },
  {
    id: "cabai",
    name: "Cabai",
    category: "Hortikultura",
    unit: "Ton",
    primaryProcessed: "Cabai Giling & Pasta",
    secondaryProcessed: "Saus & Bubuk Cabai",
    processedOptions: ["Cabai Giling & Pasta", "Saus & Bubuk Cabai"],
    basePricePerTonMillion: 28.5,
    processedPricePerTonMillion: 64,
    developmentPotential: "Sangat Tinggi",
    potentialNote: "Stabilisasi inflasi pangan melalui pengeringan bubuk cabai dan pasta industri.",
    valueChain: [
      { stage: "Hulu (Bahan Baku)", product: "Cabai Merah & Rawit Segar", conversionRate: 100, valueMultiplier: 1, description: "Sentra hortikultura Anyer, Baros, & Tangerang" },
      { stage: "Olahan Primer", product: "Pasta & Cabai Giling Beku", conversionRate: 76, valueMultiplier: 1.8, description: "Cold storage & penggilingan higienis" },
      { stage: "Olahan Sekunder", product: "Saus Sambal & Bubuk Cabai", conversionRate: 42, valueMultiplier: 2.7, description: "Dehidrasi oven & formulasi bumbu botol" },
      { stage: "Produk Akhir", product: "Bumbu Instan Industri", conversionRate: 38, valueMultiplier: 3.5, description: "Suplai manufaktur mie instan & ekspor ASEAN" }
    ]
  },
  {
    id: "bawang_merah",
    name: "Bawang merah",
    category: "Hortikultura",
    unit: "Ton",
    primaryProcessed: "Bawang Goreng Kemasan",
    secondaryProcessed: "Pasta & Ekstrak Bawang",
    processedOptions: ["Bawang Goreng Kemasan", "Pasta & Ekstrak Bawang"],
    basePricePerTonMillion: 26,
    processedPricePerTonMillion: 68.5,
    developmentPotential: "Tinggi",
    potentialNote: "Pengembangan sentra bawang goreng ekspor dan bumbu pasta di Serang-Tangerang.",
    valueChain: [
      { stage: "Hulu (Bahan Baku)", product: "Umbi Bawang Merah Segar", conversionRate: 100, valueMultiplier: 1, description: "Pertanian pesisir utara Serang & Tangerang" },
      { stage: "Olahan Primer", product: "Bawang Kupas & Iris Siap Pakai", conversionRate: 80, valueMultiplier: 1.7, description: "Grading & pengupasan mekanis" },
      { stage: "Olahan Sekunder", product: "Bawang Goreng Renyah", conversionRate: 35, valueMultiplier: 2.9, description: "Vacuum frying & pengemasan nitrogen" },
      { stage: "Produk Akhir", product: "Ekstrak & Bumbu Kuliner Ekspor", conversionRate: 30, valueMultiplier: 3.7, description: "Ritel premium & pasar diaspora Timur Tengah" }
    ]
  },
  {
    id: "singkong",
    name: "Singkong",
    category: "Umbi-umbian",
    unit: "Ton",
    primaryProcessed: "Tepung Tapioka & Mocaf",
    secondaryProcessed: "Produk Makanan Olahan",
    processedOptions: ["Tepung Tapioka & Mocaf", "Produk Makanan Olahan"],
    basePricePerTonMillion: 2.4,
    processedPricePerTonMillion: 11.5,
    developmentPotential: "Sangat Tinggi",
    potentialNote: "Nilai tambah tertinggi dari konversi singkong menjadi Mocaf bebas gluten dan kerupuk/camilan.",
    valueChain: [
      { stage: "Hulu (Bahan Baku)", product: "Singkong Segar (Ubi Kayu)", conversionRate: 100, valueMultiplier: 1, description: "Perkebunan rakyat Pandeglang & Lebak" },
      { stage: "Olahan Primer", product: "Tepung Tapioka & Mocaf", conversionRate: 28, valueMultiplier: 3.2, description: "Fermentasi asam laktat & pengeringan flash" },
      { stage: "Olahan Sekunder", product: "Produk Makanan Olahan", conversionRate: 25, valueMultiplier: 4.5, description: "Keripik, mi mocaf, dan premiks bakery" },
      { stage: "Produk Akhir", product: "Camilan Ekspor & Pangan Bebas Gluten", conversionRate: 22, valueMultiplier: 5.4, description: "Ritel modern & industri makanan ringan" }
    ]
  },
  {
    id: "ubi_jalar",
    name: "Ubi jalar",
    category: "Umbi-umbian",
    unit: "Ton",
    primaryProcessed: "Tepung Ubi Jalar",
    secondaryProcessed: "Camilan & Pangan Fungsional",
    processedOptions: ["Tepung Ubi Jalar", "Camilan & Pangan Fungsional"],
    basePricePerTonMillion: 3.8,
    processedPricePerTonMillion: 14.2,
    developmentPotential: "Sedang",
    potentialNote: "Potensi olahan pasta ubi ungu untuk industri roti, es krim, dan pangan fungsional.",
    valueChain: [
      { stage: "Hulu (Bahan Baku)", product: "Ubi Jalar Ungu & Madu", conversionRate: 100, valueMultiplier: 1, description: "Lahan tadah hujan dataran tinggi Lebak" },
      { stage: "Olahan Primer", product: "Tepung & Pasta Ubi Jalar", conversionRate: 32, valueMultiplier: 2.6, description: "Pengukusan & penggilingan tepung halus" },
      { stage: "Olahan Sekunder", product: "Camilan & Pangan Fungsional", conversionRate: 28, valueMultiplier: 3.7, description: "Stik ubi, biskuit serat tinggi, & pewarna alami" },
      { stage: "Produk Akhir", product: "Produk Bakery Sehat Kemasan", conversionRate: 24, valueMultiplier: 4.4, description: "Distribusi kafe, hotel, dan e-commerce" }
    ]
  },
  {
    id: "kelapa",
    name: "Kelapa",
    category: "Buah & Perkebunan Pangan",
    unit: "Ton",
    primaryProcessed: "Minyak Kelapa & Santan Kemasan",
    secondaryProcessed: "Virgin Coconut Oil (VCO)",
    processedOptions: ["Minyak Kelapa & Santan Kemasan", "Virgin Coconut Oil (VCO)"],
    basePricePerTonMillion: 4.6,
    processedPricePerTonMillion: 29,
    developmentPotential: "Sangat Tinggi",
    potentialNote: "Komoditas unggulan pesisir selatan untuk VCO standar ekspor, santan UHT, dan gula semut.",
    valueChain: [
      { stage: "Hulu (Bahan Baku)", product: "Kelapa Butir Dalam & Hibrida", conversionRate: 100, valueMultiplier: 1, description: "Sentra kelapa pesisir Pandeglang & Lebak" },
      { stage: "Olahan Primer", product: "Kopra Putih & Santan Kemasan", conversionRate: 45, valueMultiplier: 2.8, description: "Pemisahan daging kelapa & pasteurisasi" },
      { stage: "Olahan Sekunder", product: "Virgin Coconut Oil (VCO)", conversionRate: 22, valueMultiplier: 5.2, description: "Cold-pressed centrifuge VCO murni" },
      { stage: "Produk Akhir", product: "Minyak Pangan & Kosmetika Alami", conversionRate: 20, valueMultiplier: 6.3, description: "Ekspor Eropa, Jepang, dan ritel kesehatan" }
    ]
  },
  {
    id: "pisang",
    name: "Pisang",
    category: "Buah & Perkebunan Pangan",
    unit: "Ton",
    primaryProcessed: "Keripik Pisang Aneka Rasa",
    secondaryProcessed: "Tepung Pisang & Sale",
    processedOptions: ["Keripik Pisang Aneka Rasa", "Tepung Pisang & Sale"],
    basePricePerTonMillion: 4.9,
    processedPricePerTonMillion: 19.6,
    developmentPotential: "Tinggi",
    potentialNote: "Penguatan klaster IKM keripik & tepung pisang Lebak-Pandeglang dengan sertifikasi halal & PIRT.",
    valueChain: [
      { stage: "Hulu (Bahan Baku)", product: "Pisang Tanduk, Kepok, & Raja", conversionRate: 100, valueMultiplier: 1, description: "Kebun rakyat Lebak & Pandeglang" },
      { stage: "Olahan Primer", product: "Keripik Pisang Vakum", conversionRate: 36, valueMultiplier: 2.9, description: "Penggorengan vakum rendah minyak" },
      { stage: "Olahan Sekunder", product: "Tepung Pisang & Sale Kemasan", conversionRate: 28, valueMultiplier: 3.9, description: "Pengeringan higienis & pelapisan rasa" },
      { stage: "Produk Akhir", product: "Oleh-Oleh Khas Banten & Ekspor", conversionRate: 26, valueMultiplier: 4.6, description: "Gerai bandara Soekarno-Hatta & ritel modern" }
    ]
  }
];
var REGION_COMMODITY_WEIGHTS = {
  KAB_PANDEGLANG: {
    padi: 0.29,
    jagung: 0.24,
    kedelai: 0.26,
    cabai: 0.16,
    bawang_merah: 0.12,
    singkong: 0.34,
    ubi_jalar: 0.28,
    kelapa: 0.42,
    pisang: 0.33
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
    pisang: 0.38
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
    pisang: 0.13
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
    pisang: 0.08
  },
  KOTA_SERANG: {
    padi: 0.05,
    jagung: 0.06,
    kedelai: 0.08,
    cabai: 0.09,
    bawang_merah: 0.1,
    singkong: 0.04,
    ubi_jalar: 0.04,
    kelapa: 0.02,
    pisang: 0.03
  },
  KOTA_TANGERANG: {
    padi: 8e-3,
    jagung: 0.03,
    kedelai: 0.06,
    cabai: 0.03,
    bawang_merah: 0.025,
    singkong: 0.02,
    ubi_jalar: 0.02,
    kelapa: 0.01,
    pisang: 0.02
  },
  KOTA_TANGSEL: {
    padi: 4e-3,
    jagung: 0.02,
    kedelai: 0.04,
    cabai: 0.025,
    bawang_merah: 0.015,
    singkong: 0.015,
    ubi_jalar: 0.025,
    kelapa: 5e-3,
    pisang: 0.015
  },
  KOTA_CILEGON: {
    padi: 8e-3,
    jagung: 0.02,
    kedelai: 0.02,
    cabai: 0.025,
    bawang_merah: 0.02,
    singkong: 0.015,
    ubi_jalar: 0.015,
    kelapa: 0.015,
    pisang: 0.015
  }
};
var BASE_ANNUAL_RAW_TON = {
  padi: 1685e3,
  jagung: 142e3,
  kedelai: 18500,
  cabai: 46800,
  bawang_merah: 32400,
  singkong: 315e3,
  ubi_jalar: 68500,
  kelapa: 194e3,
  pisang: 248e3
};
var BASE_HILIRISASI_PCT = {
  padi: 68.5,
  jagung: 54,
  kedelai: 76,
  cabai: 34.5,
  bawang_merah: 39,
  singkong: 58,
  ubi_jalar: 41.5,
  kelapa: 51,
  pisang: 46.5
};
var CONVERSION_YIELD = {
  padi: 0.64,
  jagung: 0.72,
  kedelai: 0.85,
  cabai: 0.56,
  bawang_merah: 0.45,
  singkong: 0.34,
  ubi_jalar: 0.38,
  kelapa: 0.36,
  pisang: 0.4
};
var REGION_DEMAND_SHARE = {
  KAB_TANGERANG: 0.275,
  KOTA_TANGERANG: 0.165,
  KAB_SERANG: 0.135,
  KOTA_TANGSEL: 0.125,
  KAB_LEBAK: 0.112,
  KAB_PANDEGLANG: 0.101,
  KOTA_SERANG: 0.056,
  KOTA_CILEGON: 0.031
};
var BASE_ANNUAL_DEMAND_TON = {
  padi: 132e4,
  jagung: 158e3,
  kedelai: 64e3,
  cabai: 42e3,
  bawang_merah: 36e3,
  singkong: 215e3,
  ubi_jalar: 52e3,
  kelapa: 135e3,
  pisang: 175e3
};
var SEASONAL_CURVE = {
  padi: [0.068, 0.088, 0.122, 0.115, 0.085, 0.065, 0.072, 0.095, 0.102, 0.078, 0.058, 0.052],
  jagung: [0.072, 0.084, 0.098, 0.094, 0.082, 0.075, 0.08, 0.092, 0.095, 0.084, 0.074, 0.07],
  kedelai: [0.065, 0.07, 0.085, 0.09, 0.095, 0.105, 0.11, 0.095, 0.085, 0.075, 0.068, 0.062],
  cabai: [0.075, 0.072, 0.078, 0.084, 0.09, 0.096, 0.098, 0.092, 0.085, 0.08, 0.076, 0.074],
  bawang_merah: [0.068, 0.066, 0.076, 0.085, 0.094, 0.104, 0.108, 0.098, 0.086, 0.078, 0.07, 0.067],
  singkong: [0.076, 0.078, 0.082, 0.084, 0.088, 0.092, 0.094, 0.09, 0.086, 0.08, 0.076, 0.074],
  ubi_jalar: [0.078, 0.076, 0.08, 0.084, 0.086, 0.09, 0.092, 0.09, 0.084, 0.082, 0.08, 0.078],
  kelapa: [0.08, 0.081, 0.084, 0.085, 0.086, 0.086, 0.085, 0.085, 0.084, 0.083, 0.081, 0.08],
  pisang: [0.078, 0.079, 0.082, 0.084, 0.086, 0.088, 0.087, 0.086, 0.084, 0.083, 0.082, 0.081]
};
var BASE_INDUSTRY_UNITS = {
  KAB_PANDEGLANG: { padi: 42, jagung: 8, kedelai: 14, cabai: 6, bawang_merah: 4, singkong: 26, ubi_jalar: 9, kelapa: 28, pisang: 24 },
  KAB_LEBAK: { padi: 38, jagung: 9, kedelai: 12, cabai: 5, bawang_merah: 3, singkong: 22, ubi_jalar: 11, kelapa: 24, pisang: 27 },
  KAB_SERANG: { padi: 46, jagung: 14, kedelai: 19, cabai: 15, bawang_merah: 18, singkong: 14, ubi_jalar: 7, kelapa: 11, pisang: 10 },
  KAB_TANGERANG: { padi: 29, jagung: 18, kedelai: 26, cabai: 14, bawang_merah: 12, singkong: 19, ubi_jalar: 8, kelapa: 9, pisang: 12 },
  KOTA_SERANG: { padi: 16, jagung: 5, kedelai: 15, cabai: 8, bawang_merah: 9, singkong: 7, ubi_jalar: 4, kelapa: 4, pisang: 6 },
  KOTA_TANGERANG: { padi: 11, jagung: 12, kedelai: 24, cabai: 9, bawang_merah: 7, singkong: 15, ubi_jalar: 6, kelapa: 6, pisang: 8 },
  KOTA_TANGSEL: { padi: 4, jagung: 4, kedelai: 18, cabai: 6, bawang_merah: 4, singkong: 9, ubi_jalar: 7, kelapa: 3, pisang: 9 },
  KOTA_CILEGON: { padi: 6, jagung: 4, kedelai: 8, cabai: 4, bawang_merah: 4, singkong: 5, ubi_jalar: 2, kelapa: 5, pisang: 4 }
};
var YEAR_GROWTH = {
  2024: { prod: 0.935, hilirisasiBonus: -4.2, unitsBonus: 0.9, demand: 0.96 },
  2025: { prod: 1, hilirisasiBonus: 0, unitsBonus: 1, demand: 1 },
  2026: { prod: 1.068, hilirisasiBonus: 4.8, unitsBonus: 1.09, demand: 1.032 }
};
function deterministicJitter(seed) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return (x - Math.floor(x)) * 0.06 - 0.03;
}
function resolvePotential(hilirisasiRate, basePotential) {
  if (basePotential === "Sangat Tinggi" && hilirisasiRate < 65) return "Sangat Tinggi";
  if (hilirisasiRate >= 68) return "Tinggi";
  if (hilirisasiRate >= 45) return basePotential;
  return "Sangat Tinggi";
}
function generateAllProductionRecords() {
  const records = [];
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
          const regionalHilirisasiModifier = region.code === "KAB_TANGERANG" || region.code === "KOTA_TANGERANG" ? 8.5 : region.code === "KAB_SERANG" || region.code === "KOTA_SERANG" ? 4 : region.code === "KOTA_TANGSEL" || region.code === "KOTA_CILEGON" ? 5.5 : -2.5;
          const hilirisasiRate = Math.min(
            92,
            Math.max(
              18,
              Number(
                (BASE_HILIRISASI_PCT[commodity.id] + yg.hilirisasiBonus + regionalHilirisasiModifier + jitter * 45).toFixed(1)
              )
            )
          );
          const useSecondary = (month + region.name.length) % 3 === 0;
          const processedProduct = useSecondary ? commodity.secondaryProcessed : commodity.primaryProcessed;
          const processedVolumeTon = Math.round(
            rawTon * (hilirisasiRate / 100) * CONVERSION_YIELD[commodity.id] * (useSecondary ? 0.92 : 1.04)
          );
          const foodDemandTon = Math.round(
            BASE_ANNUAL_DEMAND_TON[commodity.id] / 12 * REGION_DEMAND_SHARE[region.code] * yg.demand * (1 + (month === 3 || month === 4 || month === 12 ? 0.08 : 0))
          );
          const units = Math.max(
            1,
            Math.round(BASE_INDUSTRY_UNITS[region.code][commodity.id] * yg.unitsBonus)
          );
          const processedValueMiliar = processedVolumeTon * commodity.processedPricePerTonMillion * (useSecondary ? 1.18 : 0.95) / 1e3;
          const rawMarketedValueMiliar = rawTon * (1 - hilirisasiRate / 100) * commodity.basePricePerTonMillion / 1e3;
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
            developmentPotential: resolvePotential(hilirisasiRate, commodity.developmentPotential)
          });
        }
      }
    }
  }
  return records;
}
var ALL_PRODUCTION_RECORDS = generateAllProductionRecords();
var PROCESSING_INDUSTRIES = [
  {
    id: "IND-001",
    name: "PT Agro Padi Banten Mandiri",
    regionCode: "KAB_PANDEGLANG",
    regionName: "Kabupaten Pandeglang",
    commodityId: "padi",
    commodityName: "Padi/Beras",
    processedProduct: "Beras Premium & Medium",
    scale: "Besar",
    annualCapacityTon: 85e3,
    utilizationPct: 84,
    workforce: 240,
    status: "Beroperasi Optimal"
  },
  {
    id: "IND-002",
    name: "Sentra Tapioka & Mocaf Cibaliung",
    regionCode: "KAB_PANDEGLANG",
    regionName: "Kabupaten Pandeglang",
    commodityId: "singkong",
    commodityName: "Singkong",
    processedProduct: "Tepung Tapioka & Mocaf",
    scale: "Menengah",
    annualCapacityTon: 32e3,
    utilizationPct: 76,
    workforce: 118,
    status: "Ekspansi Kapasitas"
  },
  {
    id: "IND-003",
    name: "CV Krakatau Coco Nusantara",
    regionCode: "KAB_PANDEGLANG",
    regionName: "Kabupaten Pandeglang",
    commodityId: "kelapa",
    commodityName: "Kelapa",
    processedProduct: "Virgin Coconut Oil (VCO)",
    scale: "Menengah",
    annualCapacityTon: 14500,
    utilizationPct: 71,
    workforce: 95,
    status: "Ekspansi Kapasitas"
  },
  {
    id: "IND-004",
    name: "PT Rangkas Agro Sejahtera",
    regionCode: "KAB_LEBAK",
    regionName: "Kabupaten Lebak",
    commodityId: "padi",
    commodityName: "Padi/Beras",
    processedProduct: "Tepung Beras",
    scale: "Besar",
    annualCapacityTon: 62e3,
    utilizationPct: 81,
    workforce: 190,
    status: "Beroperasi Optimal"
  },
  {
    id: "IND-005",
    name: "Klaster IKM Pisang Mulya Lebak",
    regionCode: "KAB_LEBAK",
    regionName: "Kabupaten Lebak",
    commodityId: "pisang",
    commodityName: "Pisang",
    processedProduct: "Keripik Pisang Aneka Rasa",
    scale: "IKM / Sentra",
    annualCapacityTon: 11200,
    utilizationPct: 68,
    workforce: 145,
    status: "Perlu Kemitraan Hulu"
  },
  {
    id: "IND-006",
    name: "Koperasi Agro Ubi Baduy Jaya",
    regionCode: "KAB_LEBAK",
    regionName: "Kabupaten Lebak",
    commodityId: "ubi_jalar",
    commodityName: "Ubi jalar",
    processedProduct: "Tepung Ubi Jalar",
    scale: "IKM / Sentra",
    annualCapacityTon: 7800,
    utilizationPct: 64,
    workforce: 72,
    status: "Perlu Kemitraan Hulu"
  },
  {
    id: "IND-007",
    name: "PT Cikande Food Processing",
    regionCode: "KAB_SERANG",
    regionName: "Kabupaten Serang",
    commodityId: "cabai",
    commodityName: "Cabai",
    processedProduct: "Saus & Bubuk Cabai",
    scale: "Besar",
    annualCapacityTon: 18500,
    utilizationPct: 88,
    workforce: 310,
    status: "Beroperasi Optimal"
  },
  {
    id: "IND-008",
    name: "Sentra Bawang Goreng Pontang",
    regionCode: "KAB_SERANG",
    regionName: "Kabupaten Serang",
    commodityId: "bawang_merah",
    commodityName: "Bawang merah",
    processedProduct: "Bawang Goreng Kemasan",
    scale: "Menengah",
    annualCapacityTon: 9400,
    utilizationPct: 79,
    workforce: 130,
    status: "Ekspansi Kapasitas"
  },
  {
    id: "IND-009",
    name: "PT Balaraja Pakan & Pangan",
    regionCode: "KAB_TANGERANG",
    regionName: "Kabupaten Tangerang",
    commodityId: "jagung",
    commodityName: "Jagung",
    processedProduct: "Pakan Ternak Konsentrat",
    scale: "Besar",
    annualCapacityTon: 96e3,
    utilizationPct: 91,
    workforce: 420,
    status: "Beroperasi Optimal"
  },
  {
    id: "IND-010",
    name: "PT Cisadane Serealia Industri",
    regionCode: "KOTA_TANGERANG",
    regionName: "Kota Tangerang",
    commodityId: "kedelai",
    commodityName: "Kedelai",
    processedProduct: "Susu & Tepung Kedelai",
    scale: "Besar",
    annualCapacityTon: 28e3,
    utilizationPct: 86,
    workforce: 265,
    status: "Beroperasi Optimal"
  },
  {
    id: "IND-011",
    name: "Sentra Tahu Tempe Modern Kasemen",
    regionCode: "KOTA_SERANG",
    regionName: "Kota Serang",
    commodityId: "kedelai",
    commodityName: "Kedelai",
    processedProduct: "Tahu & Tempe Higienis",
    scale: "IKM / Sentra",
    annualCapacityTon: 12600,
    utilizationPct: 74,
    workforce: 165,
    status: "Ekspansi Kapasitas"
  },
  {
    id: "IND-012",
    name: "PT Selat Sunda Agro Logistik",
    regionCode: "KOTA_CILEGON",
    regionName: "Kota Cilegon",
    commodityId: "kelapa",
    commodityName: "Kelapa",
    processedProduct: "Minyak Kelapa & Santan Kemasan",
    scale: "Menengah",
    annualCapacityTon: 16e3,
    utilizationPct: 77,
    workforce: 112,
    status: "Beroperasi Optimal"
  },
  {
    id: "IND-013",
    name: "Serpong Functional Food Hub",
    regionCode: "KOTA_TANGSEL",
    regionName: "Kota Tangerang Selatan",
    commodityId: "singkong",
    commodityName: "Singkong",
    processedProduct: "Produk Makanan Olahan",
    scale: "Menengah",
    annualCapacityTon: 14200,
    utilizationPct: 82,
    workforce: 154,
    status: "Beroperasi Optimal"
  }
];

// src/services/rbac.ts
var ALL_ROLES = [
  "super_admin",
  "kepala_opd",
  "admin_cms",
  "viewer"
];
var DEFAULT_ROLE_PERMISSIONS = {
  super_admin: [
    "dashboard:view",
    "report:export",
    "cms:view",
    "cms:create",
    "cms:edit",
    "cms:delete",
    "portal:manage_sectors",
    "portal:manage_users",
    "portal:manage_rbac",
    "audit:view"
  ],
  kepala_opd: ["dashboard:view", "report:export", "audit:view"],
  admin_cms: [
    "dashboard:view",
    "report:export",
    "cms:view",
    "cms:create",
    "cms:edit"
  ],
  viewer: ["dashboard:view"]
};
function normalizeRole(raw) {
  if (raw === "super_admin" || raw === "kepala_opd" || raw === "admin_cms" || raw === "viewer") {
    return raw;
  }
  if (raw === "eksekutif") return "super_admin";
  if (raw === "admin") return "admin_cms";
  return "viewer";
}
function hasPermission(role, permission, matrix = DEFAULT_ROLE_PERMISSIONS) {
  if (!role) return false;
  const normalized = normalizeRole(role);
  const perms = matrix[normalized] ?? DEFAULT_ROLE_PERMISSIONS[normalized] ?? [];
  return perms.includes(permission);
}

// src/services/authStore.ts
var ALL_SECTOR_IDS = [
  "pangan",
  "perikanan",
  "perkebunan",
  "peternakan",
  "manufaktur",
  "energi"
];
var DEMO_ACCOUNTS = [
  {
    email: "eksekutif@bantenprov.go.id",
    password: "banten2026",
    name: "Dr. H. Ahmad Fauzi",
    role: "super_admin",
    roleLabel: "Super Admin Portal",
    unit: "Sekretariat Daerah Provinsi Banten",
    allowedSectors: ALL_SECTOR_IDS,
    accessSummary: "Super Admin \xB7 Portal 6 Sektor & RBAC"
  },
  {
    email: "pertanian@bantenprov.go.id",
    password: "pertanian2026",
    name: "Ir. Budi Santoso",
    role: "kepala_opd",
    roleLabel: "Kepala Dinas Pertanian",
    unit: "Dinas Pertanian Provinsi Banten",
    allowedSectors: ["pangan", "perkebunan"],
    accessSummary: "Kepala OPD \xB7 2 Sektor (Pantau & Ekspor)"
  },
  {
    email: "admin@bantenprov.go.id",
    password: "admin2026",
    name: "Rina Kusuma",
    role: "admin_cms",
    roleLabel: "Operator CMS Pangan",
    unit: "Dinas Pertanian & Ketahanan Pangan",
    allowedSectors: ["pangan"],
    accessSummary: "Admin CMS \xB7 Khusus Sektor Pangan"
  },
  {
    email: "viewer@bantenprov.go.id",
    password: "viewer2026",
    name: "Dewi Kartika",
    role: "viewer",
    roleLabel: "Analis / Viewer",
    unit: "Bappeda Provinsi Banten",
    allowedSectors: ["pangan"],
    accessSummary: "Viewer \xB7 Baca Saja (Tanpa CMS)"
  }
];

// src/server/password.ts
import crypto from "node:crypto";
var KEY_LEN = 64;
function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plain, salt, KEY_LEN).toString("hex");
  return `${salt}:${derived}`;
}
function verifyPassword(plain, stored) {
  const parts = stored.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const actual = crypto.scryptSync(plain, salt, expected.length);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}
function generateSessionToken() {
  return crypto.randomBytes(32).toString("base64url");
}
function hashSessionToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

// src/server/schema.ts
var SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS sectors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'upcoming')),
  phase_label TEXT NOT NULL,
  description TEXT NOT NULL,
  lead_agency TEXT NOT NULL,
  priority_regions JSONB NOT NULL DEFAULT '[]'::jsonb,
  planned_commodities JSONB NOT NULL DEFAULT '[]'::jsonb,
  target_outputs JSONB NOT NULL DEFAULT '[]'::jsonb,
  accent_bg TEXT NOT NULL,
  accent_text TEXT NOT NULL,
  icon_key TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS role_permissions (
  role TEXT PRIMARY KEY,
  permissions JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS users (
  email TEXT PRIMARY KEY,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  role_label TEXT NOT NULL,
  unit TEXT NOT NULL,
  allowed_sectors JSONB NOT NULL DEFAULT '[]'::jsonb,
  access_summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_email TEXT NOT NULL REFERENCES users(email) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_email ON sessions(user_email);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS portal_audit_logs (
  id TEXT PRIMARY KEY,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actor TEXT NOT NULL,
  category TEXT NOT NULL,
  action TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS regions (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  type TEXT NOT NULL,
  center JSONB NOT NULL,
  population INTEGER NOT NULL,
  area_km2 DOUBLE PRECISION NOT NULL,
  top_commodities JSONB NOT NULL DEFAULT '[]'::jsonb,
  industrial_hub_name TEXT NOT NULL,
  strategic_note TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS commodities (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  unit TEXT NOT NULL,
  primary_processed TEXT NOT NULL,
  secondary_processed TEXT NOT NULL,
  processed_options JSONB NOT NULL DEFAULT '[]'::jsonb,
  value_chain JSONB NOT NULL DEFAULT '[]'::jsonb,
  base_price_per_ton_million DOUBLE PRECISION NOT NULL,
  processed_price_per_ton_million DOUBLE PRECISION NOT NULL,
  development_potential TEXT NOT NULL,
  potential_note TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS production_records (
  id TEXT PRIMARY KEY,
  year INTEGER NOT NULL,
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  region_code TEXT NOT NULL,
  region_name TEXT NOT NULL,
  commodity_id TEXT NOT NULL,
  commodity_name TEXT NOT NULL,
  category TEXT NOT NULL,
  processed_product TEXT NOT NULL,
  raw_production_ton DOUBLE PRECISION NOT NULL,
  processed_volume_ton DOUBLE PRECISION NOT NULL,
  food_demand_ton DOUBLE PRECISION NOT NULL,
  processing_units INTEGER NOT NULL,
  economic_value_miliar DOUBLE PRECISION NOT NULL,
  hilirisasi_rate_pct DOUBLE PRECISION NOT NULL,
  development_potential TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_production_year_region ON production_records(year, region_code);
CREATE INDEX IF NOT EXISTS idx_production_commodity ON production_records(commodity_id);

CREATE TABLE IF NOT EXISTS processing_industries (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  region_code TEXT NOT NULL,
  region_name TEXT NOT NULL,
  commodity_id TEXT NOT NULL,
  commodity_name TEXT NOT NULL,
  processed_product TEXT NOT NULL,
  scale TEXT NOT NULL,
  annual_capacity_ton DOUBLE PRECISION NOT NULL,
  utilization_pct DOUBLE PRECISION NOT NULL,
  workforce INTEGER NOT NULL,
  status TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cms_audit_logs (
  id TEXT PRIMARY KEY,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  module TEXT NOT NULL,
  action TEXT NOT NULL,
  summary TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bapanas_price_snapshots (
  price_date DATE NOT NULL,
  level_harga_id SMALLINT NOT NULL CHECK (level_harga_id IN (1, 2, 3)),
  level_label TEXT NOT NULL,
  bapanas_id INTEGER NOT NULL,
  canonical_key TEXT NOT NULL,
  commodity_name TEXT NOT NULL,
  sector_group TEXT NOT NULL,
  internal_commodity_id TEXT,
  unit TEXT NOT NULL,
  price_today INTEGER NOT NULL,
  price_yesterday INTEGER NOT NULL,
  yesterday_date TEXT,
  gap INTEGER NOT NULL,
  gap_percentage DOUBLE PRECISION NOT NULL,
  gap_change TEXT NOT NULL,
  price_status TEXT NOT NULL,
  source_date_label TEXT NOT NULL,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (price_date, level_harga_id, bapanas_id)
);

CREATE INDEX IF NOT EXISTS idx_bapanas_level_date ON bapanas_price_snapshots(level_harga_id, price_date DESC);
CREATE INDEX IF NOT EXISTS idx_bapanas_canonical ON bapanas_price_snapshots(canonical_key, price_date DESC);

CREATE TABLE IF NOT EXISTS bapanas_sync_meta (
  level_harga_id SMALLINT PRIMARY KEY CHECK (level_harga_id IN (1, 2, 3)),
  level_label TEXT NOT NULL,
  source_date_label TEXT,
  price_date DATE,
  last_synced_at TIMESTAMPTZ,
  last_attempt_at TIMESTAMPTZ,
  last_status TEXT NOT NULL DEFAULT 'never',
  last_message TEXT
);
`;

// src/server/db.ts
var { Pool } = pg;
var ValidationError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "ValidationError";
  }
};
var poolInstance = null;
function getPool() {
  if (!poolInstance) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL environment variable is not configured.");
    }
    poolInstance = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 3e4
    });
  }
  return poolInstance;
}
async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
async function waitForDatabase(maxAttempts = 15, delayMs = 1500) {
  const pool = getPool();
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await pool.query("SELECT 1");
      return;
    } catch (err) {
      if (attempt === maxAttempts) {
        throw err;
      }
      await sleep(delayMs);
    }
  }
}
async function seedPortalData(client, force = false) {
  if (force) {
    await client.query("DELETE FROM portal_audit_logs");
    await client.query("DELETE FROM sectors");
    await client.query("DELETE FROM role_permissions");
  }
  const sectorCount = await client.query("SELECT COUNT(*)::text AS count FROM sectors");
  if (Number(sectorCount.rows[0]?.count ?? 0) === 0) {
    for (let i = 0; i < BANTEN_SECTORS.length; i++) {
      const s = BANTEN_SECTORS[i];
      await client.query(
        `INSERT INTO sectors (
          id, name, short_name, status, phase_label, description, lead_agency,
          priority_regions, planned_commodities, target_outputs, accent_bg, accent_text, icon_key, sort_order
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb,$10::jsonb,$11,$12,$13,$14)
        ON CONFLICT (id) DO NOTHING`,
        [
          s.id,
          s.name,
          s.shortName,
          s.status,
          s.phaseLabel,
          s.description,
          s.leadAgency,
          JSON.stringify(s.priorityRegions),
          JSON.stringify(s.plannedCommodities),
          JSON.stringify(s.targetOutputs),
          s.accentBg,
          s.accentText,
          s.iconKey ?? null,
          i
        ]
      );
    }
  }
  const rpCount = await client.query("SELECT COUNT(*)::text AS count FROM role_permissions");
  if (Number(rpCount.rows[0]?.count ?? 0) === 0) {
    for (const role of ALL_ROLES) {
      await client.query(
        `INSERT INTO role_permissions (role, permissions) VALUES ($1, $2::jsonb)
         ON CONFLICT (role) DO NOTHING`,
        [role, JSON.stringify(DEFAULT_ROLE_PERMISSIONS[role])]
      );
    }
  }
  const userCount = await client.query("SELECT COUNT(*)::text AS count FROM users");
  if (force || Number(userCount.rows[0]?.count ?? 0) === 0) {
    for (const acc of DEMO_ACCOUNTS) {
      const email = acc.email.toLowerCase();
      const hashed = hashPassword(acc.password);
      await client.query(
        `INSERT INTO users (email, password_hash, name, role, role_label, unit, allowed_sectors, access_summary)
         VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8)
         ON CONFLICT (email) DO UPDATE SET
           name = EXCLUDED.name,
           role = EXCLUDED.role,
           role_label = EXCLUDED.role_label,
           unit = EXCLUDED.unit,
           allowed_sectors = EXCLUDED.allowed_sectors,
           access_summary = EXCLUDED.access_summary,
           password_hash = CASE WHEN $9 THEN EXCLUDED.password_hash ELSE users.password_hash END`,
        [
          email,
          hashed,
          acc.name,
          acc.role,
          acc.roleLabel,
          acc.unit,
          JSON.stringify(acc.allowedSectors),
          acc.accessSummary,
          force
        ]
      );
    }
  }
  const auditCount = await client.query("SELECT COUNT(*)::text AS count FROM portal_audit_logs");
  if (Number(auditCount.rows[0]?.count ?? 0) === 0) {
    await client.query(
      `INSERT INTO portal_audit_logs (id, timestamp, actor, category, action)
       VALUES ($1, NOW(), $2, $3, $4)`,
      [
        `init-${Date.now()}`,
        "Sistem Portal",
        "Sistem",
        "Inisialisasi 6 sektor strategis, 4 peran RBAC, dan 4 akun awal pada PostgreSQL."
      ]
    );
  }
}
async function seedCmsData(client, force = false) {
  if (force) {
    await client.query("DELETE FROM cms_audit_logs");
    await client.query("DELETE FROM processing_industries");
    await client.query("DELETE FROM production_records");
    await client.query("DELETE FROM commodities");
    await client.query("DELETE FROM regions");
  }
  const regCount = await client.query("SELECT COUNT(*)::text AS count FROM regions");
  if (Number(regCount.rows[0]?.count ?? 0) === 0) {
    for (const r of REGIONS) {
      await client.query(
        `INSERT INTO regions (
          code, name, short_name, type, center, population, area_km2,
          top_commodities, industrial_hub_name, strategic_note
        ) VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8::jsonb,$9,$10)
        ON CONFLICT (code) DO NOTHING`,
        [
          r.code,
          r.name,
          r.shortName,
          r.type,
          JSON.stringify(r.center),
          r.population,
          r.areaKm2,
          JSON.stringify(r.topCommodities),
          r.industrialHubName,
          r.strategicNote
        ]
      );
    }
  }
  const commCount = await client.query("SELECT COUNT(*)::text AS count FROM commodities");
  if (Number(commCount.rows[0]?.count ?? 0) === 0) {
    for (const c of COMMODITIES) {
      await client.query(
        `INSERT INTO commodities (
          id, name, category, unit, primary_processed, secondary_processed,
          processed_options, value_chain, base_price_per_ton_million,
          processed_price_per_ton_million, development_potential, potential_note
        ) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9,$10,$11,$12)
        ON CONFLICT (id) DO NOTHING`,
        [
          c.id,
          c.name,
          c.category,
          c.unit,
          c.primaryProcessed,
          c.secondaryProcessed,
          JSON.stringify(c.processedOptions),
          JSON.stringify(c.valueChain),
          c.basePricePerTonMillion,
          c.processedPricePerTonMillion,
          c.developmentPotential,
          c.potentialNote
        ]
      );
    }
  }
  const prodCount = await client.query("SELECT COUNT(*)::text AS count FROM production_records");
  if (Number(prodCount.rows[0]?.count ?? 0) === 0) {
    const chunkSize = 150;
    for (let i = 0; i < ALL_PRODUCTION_RECORDS.length; i += chunkSize) {
      const chunk = ALL_PRODUCTION_RECORDS.slice(i, i + chunkSize);
      const values = [];
      const placeholders = [];
      chunk.forEach((p, idx) => {
        const base = idx * 16;
        placeholders.push(
          `($${base + 1},$${base + 2},$${base + 3},$${base + 4},$${base + 5},$${base + 6},$${base + 7},$${base + 8},$${base + 9},$${base + 10},$${base + 11},$${base + 12},$${base + 13},$${base + 14},$${base + 15},$${base + 16})`
        );
        values.push(
          p.id,
          p.year,
          p.month,
          p.regionCode,
          p.regionName,
          p.commodityId,
          p.commodityName,
          p.category,
          p.processedProduct,
          p.rawProductionTon,
          p.processedVolumeTon,
          p.foodDemandTon,
          p.processingUnits,
          p.economicValueMiliar,
          p.hilirisasiRatePct,
          p.developmentPotential
        );
      });
      await client.query(
        `INSERT INTO production_records (
          id, year, month, region_code, region_name, commodity_id, commodity_name,
          category, processed_product, raw_production_ton, processed_volume_ton,
          food_demand_ton, processing_units, economic_value_miliar, hilirisasi_rate_pct,
          development_potential
        ) VALUES ${placeholders.join(",")}
        ON CONFLICT (id) DO NOTHING`,
        values
      );
    }
  }
  const indCount = await client.query("SELECT COUNT(*)::text AS count FROM processing_industries");
  if (Number(indCount.rows[0]?.count ?? 0) === 0) {
    for (const ind of PROCESSING_INDUSTRIES) {
      await client.query(
        `INSERT INTO processing_industries (
          id, name, region_code, region_name, commodity_id, commodity_name,
          processed_product, scale, annual_capacity_ton, utilization_pct, workforce, status
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
        ON CONFLICT (id) DO NOTHING`,
        [
          ind.id,
          ind.name,
          ind.regionCode,
          ind.regionName,
          ind.commodityId,
          ind.commodityName,
          ind.processedProduct,
          ind.scale,
          ind.annualCapacityTon,
          ind.utilizationPct,
          ind.workforce,
          ind.status
        ]
      );
    }
  }
  const auditCount = await client.query("SELECT COUNT(*)::text AS count FROM cms_audit_logs");
  if (Number(auditCount.rows[0]?.count ?? 0) === 0) {
    await client.query(
      `INSERT INTO cms_audit_logs (id, timestamp, module, action, summary)
       VALUES ($1, NOW(), $2, $3, $4)`,
      [
        `INIT-${Date.now()}`,
        "Sistem",
        "Reset",
        "Dataset awal Provinsi Banten dimuat ke PostgreSQL (8 Kab/Kota, 9 Komoditas)."
      ]
    );
  }
  await client.query(
    `INSERT INTO app_meta (key, value) VALUES ('cms_last_updated_at', $1::jsonb)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
    [JSON.stringify((/* @__PURE__ */ new Date()).toISOString())]
  );
  await client.query(
    `INSERT INTO app_meta (key, value) VALUES ('cms_version', $1::jsonb)
     ON CONFLICT (key) DO NOTHING`,
    [JSON.stringify(1)]
  );
}
async function initializeDatabase() {
  await waitForDatabase();
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(SCHEMA_SQL);
    await seedPortalData(client, false);
    await seedCmsData(client, false);
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
async function fetchPortalConfigFromDb(includeUsers, includeAudit) {
  const pool = getPool();
  const [sectorsRes, rpRes, usersRes, auditRes] = await Promise.all([
    pool.query("SELECT * FROM sectors ORDER BY sort_order ASC, name ASC"),
    pool.query("SELECT role, permissions FROM role_permissions"),
    includeUsers ? pool.query(
      "SELECT email, name, role, role_label, unit, allowed_sectors, access_summary FROM users ORDER BY created_at ASC, email ASC"
    ) : Promise.resolve({ rows: [] }),
    includeAudit ? pool.query(
      "SELECT id, timestamp, actor, category, action FROM portal_audit_logs ORDER BY timestamp DESC LIMIT 60"
    ) : Promise.resolve({ rows: [] })
  ]);
  const sectors = sectorsRes.rows.map((r) => ({
    id: r.id,
    name: r.name,
    shortName: r.short_name,
    status: r.status,
    phaseLabel: r.phase_label,
    description: r.description,
    leadAgency: r.lead_agency,
    priorityRegions: r.priority_regions ?? [],
    plannedCommodities: r.planned_commodities ?? [],
    targetOutputs: r.target_outputs ?? [],
    accentBg: r.accent_bg,
    accentText: r.accent_text,
    ...r.icon_key ? { iconKey: r.icon_key } : {}
  }));
  const rolePermissions = {
    super_admin: [...DEFAULT_ROLE_PERMISSIONS.super_admin],
    kepala_opd: [...DEFAULT_ROLE_PERMISSIONS.kepala_opd],
    admin_cms: [...DEFAULT_ROLE_PERMISSIONS.admin_cms],
    viewer: [...DEFAULT_ROLE_PERMISSIONS.viewer]
  };
  for (const row of rpRes.rows) {
    const role = normalizeRole(row.role);
    const perms = Array.isArray(row.permissions) ? row.permissions : [];
    rolePermissions[role] = role === "super_admin" ? Array.from(/* @__PURE__ */ new Set([...perms, "portal:manage_rbac"])) : perms;
  }
  const accounts = usersRes.rows.map((u) => ({
    email: String(u.email),
    name: String(u.name),
    role: normalizeRole(String(u.role)),
    roleLabel: String(u.role_label),
    unit: String(u.unit),
    allowedSectors: Array.isArray(u.allowed_sectors) ? u.allowed_sectors : ["pangan"],
    accessSummary: String(u.access_summary)
  }));
  const auditLogs = auditRes.rows.map((l) => ({
    id: String(l.id),
    timestamp: new Date(String(l.timestamp)).toISOString(),
    actor: String(l.actor),
    category: l.category,
    action: String(l.action)
  }));
  return { sectors, rolePermissions, accounts, auditLogs };
}
async function savePortalConfigToDb(incoming, options) {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    if (options.allowSectors && Array.isArray(incoming.sectors)) {
      const keepIds = incoming.sectors.map((s) => s.id);
      if (keepIds.length > 0) {
        await client.query("DELETE FROM sectors WHERE NOT (id = ANY($1::text[]))", [keepIds]);
      }
      for (let i = 0; i < incoming.sectors.length; i++) {
        const s = incoming.sectors[i];
        await client.query(
          `INSERT INTO sectors (
            id, name, short_name, status, phase_label, description, lead_agency,
            priority_regions, planned_commodities, target_outputs, accent_bg, accent_text, icon_key, sort_order
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb,$10::jsonb,$11,$12,$13,$14)
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            short_name = EXCLUDED.short_name,
            status = EXCLUDED.status,
            phase_label = EXCLUDED.phase_label,
            description = EXCLUDED.description,
            lead_agency = EXCLUDED.lead_agency,
            priority_regions = EXCLUDED.priority_regions,
            planned_commodities = EXCLUDED.planned_commodities,
            target_outputs = EXCLUDED.target_outputs,
            accent_bg = EXCLUDED.accent_bg,
            accent_text = EXCLUDED.accent_text,
            icon_key = EXCLUDED.icon_key,
            sort_order = EXCLUDED.sort_order`,
          [
            s.id,
            s.name,
            s.shortName,
            s.status,
            s.phaseLabel,
            s.description,
            s.leadAgency,
            JSON.stringify(s.priorityRegions ?? []),
            JSON.stringify(s.plannedCommodities ?? []),
            JSON.stringify(s.targetOutputs ?? []),
            s.accentBg,
            s.accentText,
            s.iconKey ?? null,
            i
          ]
        );
      }
    }
    if (options.allowRbac && incoming.rolePermissions) {
      for (const role of ALL_ROLES) {
        const rawPerms = incoming.rolePermissions[role] ?? DEFAULT_ROLE_PERMISSIONS[role];
        const perms = role === "super_admin" ? Array.from(/* @__PURE__ */ new Set([...rawPerms, "portal:manage_rbac"])) : rawPerms;
        await client.query(
          `INSERT INTO role_permissions (role, permissions) VALUES ($1, $2::jsonb)
           ON CONFLICT (role) DO UPDATE SET permissions = EXCLUDED.permissions`,
          [role, JSON.stringify(perms)]
        );
      }
    }
    if (options.allowUsers && Array.isArray(incoming.accounts)) {
      const keepEmails = incoming.accounts.map((a) => String(a.email ?? "").trim().toLowerCase()).filter(Boolean);
      if (options.actorEmail && !keepEmails.includes(options.actorEmail.toLowerCase())) {
        keepEmails.push(options.actorEmail.toLowerCase());
      }
      if (keepEmails.length > 0) {
        await client.query("DELETE FROM users WHERE NOT (email = ANY($1::text[]))", [keepEmails]);
      }
      for (const acc of incoming.accounts) {
        const email = String(acc.email ?? "").trim().toLowerCase();
        if (!email || !email.includes("@")) {
          throw new ValidationError("Alamat email pengguna tidak valid.");
        }
        const role = normalizeRole(acc.role);
        const existing = await client.query(
          "SELECT password_hash FROM users WHERE email = $1",
          [email]
        );
        const providedPassword = typeof acc.password === "string" ? acc.password.trim() : "";
        if (existing.rows.length > 0) {
          if (providedPassword.length > 0) {
            await client.query(
              `UPDATE users SET name=$2, role=$3, role_label=$4, unit=$5,
               allowed_sectors=$6::jsonb, access_summary=$7, password_hash=$8 WHERE email=$1`,
              [
                email,
                acc.name,
                role,
                acc.roleLabel,
                acc.unit,
                JSON.stringify(acc.allowedSectors),
                acc.accessSummary,
                hashPassword(providedPassword)
              ]
            );
          } else {
            await client.query(
              `UPDATE users SET name=$2, role=$3, role_label=$4, unit=$5,
               allowed_sectors=$6::jsonb, access_summary=$7 WHERE email=$1`,
              [
                email,
                acc.name,
                role,
                acc.roleLabel,
                acc.unit,
                JSON.stringify(acc.allowedSectors),
                acc.accessSummary
              ]
            );
          }
        } else {
          if (providedPassword.length < 4) {
            throw new ValidationError(
              `Kata sandi wajib diisi (minimal 4 karakter) untuk akun baru ${email}.`
            );
          }
          await client.query(
            `INSERT INTO users (email, password_hash, name, role, role_label, unit, allowed_sectors, access_summary)
             VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8)`,
            [
              email,
              hashPassword(providedPassword),
              acc.name,
              role,
              acc.roleLabel,
              acc.unit,
              JSON.stringify(acc.allowedSectors),
              acc.accessSummary
            ]
          );
        }
      }
    }
    if (Array.isArray(incoming.auditLogs)) {
      for (const entry of incoming.auditLogs.slice(0, 60)) {
        await client.query(
          `INSERT INTO portal_audit_logs (id, timestamp, actor, category, action)
           VALUES ($1, $2::timestamptz, $3, $4, $5)
           ON CONFLICT (id) DO NOTHING`,
          [entry.id, entry.timestamp, entry.actor, entry.category, entry.action]
        );
      }
    }
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
async function fetchCmsDatasetFromDb() {
  const pool = getPool();
  const [metaRes, regRes, commRes, prodRes, indRes, auditRes] = await Promise.all([
    pool.query("SELECT key, value FROM app_meta WHERE key IN ($1, $2)", [
      "cms_version",
      "cms_last_updated_at"
    ]),
    pool.query("SELECT * FROM regions ORDER BY code ASC"),
    pool.query("SELECT * FROM commodities ORDER BY name ASC"),
    pool.query("SELECT * FROM production_records ORDER BY year DESC, month ASC, region_code ASC, commodity_id ASC"),
    pool.query("SELECT * FROM processing_industries ORDER BY name ASC"),
    pool.query("SELECT * FROM cms_audit_logs ORDER BY timestamp DESC LIMIT 60")
  ]);
  let version = 1;
  let lastUpdatedAt = (/* @__PURE__ */ new Date()).toISOString();
  for (const row of metaRes.rows) {
    if (row.key === "cms_version" && typeof row.value === "number") version = row.value;
    if (row.key === "cms_last_updated_at" && typeof row.value === "string") lastUpdatedAt = row.value;
  }
  return {
    version,
    lastUpdatedAt,
    regions: regRes.rows.map((r) => ({
      code: r.code,
      name: r.name,
      shortName: r.short_name,
      type: r.type,
      center: r.center,
      population: Number(r.population),
      areaKm2: Number(r.area_km2),
      topCommodities: r.top_commodities ?? [],
      industrialHubName: r.industrial_hub_name,
      strategicNote: r.strategic_note
    })),
    commodities: commRes.rows.map((c) => ({
      id: c.id,
      name: c.name,
      category: c.category,
      unit: c.unit,
      primaryProcessed: c.primary_processed,
      secondaryProcessed: c.secondary_processed,
      processedOptions: c.processed_options ?? [],
      valueChain: c.value_chain ?? [],
      basePricePerTonMillion: Number(c.base_price_per_ton_million),
      processedPricePerTonMillion: Number(c.processed_price_per_ton_million),
      developmentPotential: c.development_potential,
      potentialNote: c.potential_note
    })),
    productionRecords: prodRes.rows.map((p) => ({
      id: p.id,
      year: Number(p.year),
      month: Number(p.month),
      regionCode: p.region_code,
      regionName: p.region_name,
      commodityId: p.commodity_id,
      commodityName: p.commodity_name,
      category: p.category,
      processedProduct: p.processed_product,
      rawProductionTon: Number(p.raw_production_ton),
      processedVolumeTon: Number(p.processed_volume_ton),
      foodDemandTon: Number(p.food_demand_ton),
      processingUnits: Number(p.processing_units),
      economicValueMiliar: Number(p.economic_value_miliar),
      hilirisasiRatePct: Number(p.hilirisasi_rate_pct),
      developmentPotential: p.development_potential
    })),
    industries: indRes.rows.map((i) => ({
      id: i.id,
      name: i.name,
      regionCode: i.region_code,
      regionName: i.region_name,
      commodityId: i.commodity_id,
      commodityName: i.commodity_name,
      processedProduct: i.processed_product,
      scale: i.scale,
      annualCapacityTon: Number(i.annual_capacity_ton),
      utilizationPct: Number(i.utilization_pct),
      workforce: Number(i.workforce),
      status: i.status
    })),
    auditLog: auditRes.rows.map((a) => ({
      id: String(a.id),
      timestamp: new Date(String(a.timestamp)).toISOString(),
      module: a.module,
      action: a.action,
      summary: String(a.summary)
    }))
  };
}
async function saveCmsDatasetToDb(dataset) {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM processing_industries");
    await client.query("DELETE FROM production_records");
    await client.query("DELETE FROM commodities");
    await client.query("DELETE FROM regions");
    for (const r of dataset.regions) {
      await client.query(
        `INSERT INTO regions (
          code, name, short_name, type, center, population, area_km2,
          top_commodities, industrial_hub_name, strategic_note
        ) VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8::jsonb,$9,$10)`,
        [
          r.code,
          r.name,
          r.shortName,
          r.type,
          JSON.stringify(r.center),
          r.population,
          r.areaKm2,
          JSON.stringify(r.topCommodities ?? []),
          r.industrialHubName,
          r.strategicNote
        ]
      );
    }
    for (const c of dataset.commodities) {
      await client.query(
        `INSERT INTO commodities (
          id, name, category, unit, primary_processed, secondary_processed,
          processed_options, value_chain, base_price_per_ton_million,
          processed_price_per_ton_million, development_potential, potential_note
        ) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9,$10,$11,$12)`,
        [
          c.id,
          c.name,
          c.category,
          c.unit,
          c.primaryProcessed,
          c.secondaryProcessed,
          JSON.stringify(c.processedOptions ?? []),
          JSON.stringify(c.valueChain ?? []),
          c.basePricePerTonMillion,
          c.processedPricePerTonMillion,
          c.developmentPotential,
          c.potentialNote
        ]
      );
    }
    const chunkSize = 150;
    for (let i = 0; i < dataset.productionRecords.length; i += chunkSize) {
      const chunk = dataset.productionRecords.slice(i, i + chunkSize);
      const values = [];
      const placeholders = [];
      chunk.forEach((p, idx) => {
        const base = idx * 16;
        placeholders.push(
          `($${base + 1},$${base + 2},$${base + 3},$${base + 4},$${base + 5},$${base + 6},$${base + 7},$${base + 8},$${base + 9},$${base + 10},$${base + 11},$${base + 12},$${base + 13},$${base + 14},$${base + 15},$${base + 16})`
        );
        values.push(
          p.id,
          p.year,
          p.month,
          p.regionCode,
          p.regionName,
          p.commodityId,
          p.commodityName,
          p.category,
          p.processedProduct,
          p.rawProductionTon,
          p.processedVolumeTon,
          p.foodDemandTon,
          p.processingUnits,
          p.economicValueMiliar,
          p.hilirisasiRatePct,
          p.developmentPotential
        );
      });
      await client.query(
        `INSERT INTO production_records (
          id, year, month, region_code, region_name, commodity_id, commodity_name,
          category, processed_product, raw_production_ton, processed_volume_ton,
          food_demand_ton, processing_units, economic_value_miliar, hilirisasi_rate_pct,
          development_potential
        ) VALUES ${placeholders.join(",")}`,
        values
      );
    }
    for (const ind of dataset.industries) {
      await client.query(
        `INSERT INTO processing_industries (
          id, name, region_code, region_name, commodity_id, commodity_name,
          processed_product, scale, annual_capacity_ton, utilization_pct, workforce, status
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [
          ind.id,
          ind.name,
          ind.regionCode,
          ind.regionName,
          ind.commodityId,
          ind.commodityName,
          ind.processedProduct,
          ind.scale,
          ind.annualCapacityTon,
          ind.utilizationPct,
          ind.workforce,
          ind.status
        ]
      );
    }
    for (const log of (dataset.auditLog ?? []).slice(0, 60)) {
      await client.query(
        `INSERT INTO cms_audit_logs (id, timestamp, module, action, summary)
         VALUES ($1, $2::timestamptz, $3, $4, $5)
         ON CONFLICT (id) DO NOTHING`,
        [log.id, log.timestamp, log.module, log.action, log.summary]
      );
    }
    await client.query(
      `INSERT INTO app_meta (key, value) VALUES ('cms_last_updated_at', $1::jsonb)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [JSON.stringify((/* @__PURE__ */ new Date()).toISOString())]
    );
    await client.query(
      `INSERT INTO app_meta (key, value) VALUES ('cms_version', $1::jsonb)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [JSON.stringify((dataset.version ?? 1) + 1)]
    );
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

// src/server/bapanas.ts
import fs from "node:fs";
import path from "node:path";

// src/types/marketPrices.ts
var PRICE_LEVEL_LABELS = {
  1: "Produsen",
  2: "Pedagang Grosir",
  3: "Konsumen"
};
var ALL_PRICE_LEVELS = [1, 2, 3];

// src/services/bapanasNormalizer.ts
var INDONESIAN_MONTHS = {
  januari: "01",
  februari: "02",
  maret: "03",
  april: "04",
  mei: "05",
  juni: "06",
  juli: "07",
  agustus: "08",
  september: "09",
  oktober: "10",
  november: "11",
  desember: "12"
};
function normalizePriceUnit(raw) {
  const s = String(raw ?? "").trim().toLowerCase();
  if (s.includes("liter") || s.includes("/l")) return "Rp/liter";
  return "Rp/kg";
}
function parseIndonesianDateToIso(label) {
  if (!label) return null;
  const cleaned = label.trim().toLowerCase();
  const matchWord = cleaned.match(/^(\d{1,2})\s+([a-z]+)\s+(\d{4})$/);
  if (matchWord) {
    const day = matchWord[1].padStart(2, "0");
    const month = INDONESIAN_MONTHS[matchWord[2]];
    const year = matchWord[3];
    if (month) return `${year}-${month}-${day}`;
  }
  const matchDash = cleaned.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (matchDash) {
    return `${matchDash[3]}-${matchDash[2].padStart(2, "0")}-${matchDash[1].padStart(2, "0")}`;
  }
  const matchIso = cleaned.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (matchIso) return cleaned;
  return null;
}
function classifyCommodity(rawName) {
  const lower = rawName.toLowerCase().trim();
  if (lower.includes("gkp")) {
    return { canonicalKey: "gkp", sectorGroup: "pangan", internalCommodityId: "padi" };
  }
  if (lower.includes("gkg")) {
    return { canonicalKey: "gkg", sectorGroup: "pangan", internalCommodityId: "padi" };
  }
  if (lower.includes("beras medium")) {
    return { canonicalKey: "beras_medium", sectorGroup: "pangan", internalCommodityId: "padi" };
  }
  if (lower.includes("beras premium")) {
    return { canonicalKey: "beras_premium", sectorGroup: "pangan", internalCommodityId: "padi" };
  }
  if (lower.includes("beras sphp")) {
    return { canonicalKey: "beras_sphp", sectorGroup: "pangan", internalCommodityId: "padi" };
  }
  if (lower.includes("jagung")) {
    return { canonicalKey: "jagung_pipilan", sectorGroup: "pangan", internalCommodityId: "jagung" };
  }
  if (lower.includes("kedelai")) {
    return { canonicalKey: "kedelai_lokal", sectorGroup: "pangan", internalCommodityId: "kedelai" };
  }
  if (lower.includes("bawang merah")) {
    return { canonicalKey: "bawang_merah", sectorGroup: "pangan", internalCommodityId: "bawang_merah" };
  }
  if (lower.includes("bawang putih")) {
    return { canonicalKey: "bawang_putih", sectorGroup: "pangan", internalCommodityId: null };
  }
  if (lower.includes("cabai merah keriting")) {
    return { canonicalKey: "cabai_merah_keriting", sectorGroup: "pangan", internalCommodityId: "cabai" };
  }
  if (lower.includes("cabai merah besar")) {
    return { canonicalKey: "cabai_merah_besar", sectorGroup: "pangan", internalCommodityId: "cabai" };
  }
  if (lower.includes("cabai rawit merah")) {
    return { canonicalKey: "cabai_rawit_merah", sectorGroup: "pangan", internalCommodityId: "cabai" };
  }
  if (lower.includes("sapi")) {
    return { canonicalKey: "sapi_daging", sectorGroup: "peternakan", internalCommodityId: null };
  }
  if (lower.includes("ayam ras pedaging") || lower.includes("daging ayam ras")) {
    return { canonicalKey: "ayam_ras", sectorGroup: "peternakan", internalCommodityId: null };
  }
  if (lower.includes("telur ayam ras")) {
    return { canonicalKey: "telur_ayam_ras", sectorGroup: "peternakan", internalCommodityId: null };
  }
  if (lower.includes("gula")) {
    return { canonicalKey: "gula_konsumsi", sectorGroup: "perkebunan", internalCommodityId: null };
  }
  if (lower.includes("minyak goreng")) {
    const slug2 = lower.includes("kita") ? "minyak_kita" : lower.includes("curah") ? "minyak_curah" : "minyak_kemasan";
    return { canonicalKey: slug2, sectorGroup: "perkebunan", internalCommodityId: null };
  }
  const slug = lower.replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  return { canonicalKey: slug || "komoditas", sectorGroup: "lainnya", internalCommodityId: null };
}
function toSafeNumber(val) {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}
function toSafeSignedNumber(val) {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}
function normalizeBapanasResponse(raw, levelHargaId, fetchedAt = (/* @__PURE__ */ new Date()).toISOString()) {
  const reqMeta = Array.isArray(raw.request_data) ? raw.request_data[0] : void 0;
  const sourceDateLabel = typeof reqMeta?.today === "string" && reqMeta.today.trim() ? reqMeta.today.trim() : (/* @__PURE__ */ new Date()).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  const priceDate = parseIndonesianDateToIso(typeof reqMeta?.today === "string" ? reqMeta.today : null) ?? (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const provinceName = typeof reqMeta?.nasional === "string" && reqMeta.nasional.trim() ? reqMeta.nasional.trim() : "Banten";
  const levelLabel = typeof reqMeta?.level_harga_desc === "string" && reqMeta.level_harga_desc.trim() ? reqMeta.level_harga_desc.trim() : PRICE_LEVEL_LABELS[levelHargaId];
  const rows = Array.isArray(raw.data) ? raw.data : [];
  const items = rows.filter((row) => row && row.id != null && typeof row.name === "string" && row.name.trim()).map((row) => {
    const name = String(row.name).trim();
    const today = Math.round(toSafeNumber(row.today));
    const yesterday = Math.round(toSafeNumber(row.yesterday));
    const status = today <= 0 ? "unavailable" : yesterday <= 0 ? "newly_reported" : "active";
    const gap = status === "active" ? today - yesterday : 0;
    const gapPercentage = status === "active" && yesterday > 0 ? Number((gap / yesterday * 100).toFixed(2)) : 0;
    const gapChange = status !== "active" || gap === 0 ? "no_change" : gap > 0 ? "up" : "down";
    const { canonicalKey, sectorGroup, internalCommodityId } = classifyCommodity(name);
    const bapanasId = Math.round(toSafeSignedNumber(row.id));
    return {
      levelHargaId,
      levelLabel,
      bapanasId,
      canonicalKey,
      name,
      sectorGroup,
      internalCommodityId,
      unit: normalizePriceUnit(row.satuan),
      today,
      yesterday,
      yesterdayDate: typeof row.yesterday_date === "string" ? row.yesterday_date : null,
      gap,
      gapPercentage,
      gapChange,
      status,
      priceDate,
      sourceDateLabel,
      fetchedAt
    };
  });
  return { items, sourceDateLabel, priceDate, provinceName };
}
function createEmptySyncMeta(levelHargaId) {
  return {
    levelHargaId,
    levelLabel: PRICE_LEVEL_LABELS[levelHargaId],
    sourceDateLabel: null,
    priceDate: null,
    lastSyncedAt: null,
    lastStatus: "never",
    lastMessage: null
  };
}

// src/server/bapanas.ts
var BAPANAS_BASE_URL = "https://api-panelhargav2.badanpangan.go.id/api/front/harga-pangan-informasi";
var BANTEN_PROVINCE_ID = 16;
var FETCH_TIMEOUT_MS = 1e4;
var AUTO_SYNC_INTERVAL_MS = 6 * 60 * 60 * 1e3;
var MANUAL_SYNC_COOLDOWN_MS = 5 * 60 * 1e3;
var lastManualSyncAt = 0;
var autoSyncTimer = null;
var isSyncRunning = false;
function buildBapanasUrl(levelHargaId) {
  const url = new URL(BAPANAS_BASE_URL);
  url.searchParams.set("province_id", String(BANTEN_PROVINCE_ID));
  url.searchParams.set("city_id", "");
  url.searchParams.set("level_harga_id", String(levelHargaId));
  return url.toString();
}
async function fetchLevelFromBapanas(levelHargaId) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(buildBapanasUrl(levelHargaId), {
      method: "GET",
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        Origin: "https://panelharga.badanpangan.go.id",
        Referer: "https://panelharga.badanpangan.go.id/",
        "User-Agent": "PortalHilirisasiBanten/2.0"
      }
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const json = await res.json();
    if (!json || json.status !== "success" || !Array.isArray(json.data)) {
      throw new Error("Format respons Bapanas tidak sesuai.");
    }
    const normalized = normalizeBapanasResponse(json, levelHargaId);
    if (normalized.items.length === 0) {
      throw new Error("Data komoditas kosong.");
    }
    return normalized;
  } finally {
    clearTimeout(timeout);
  }
}
async function saveLevelSnapshotToDb(client, levelHargaId, items, sourceDateLabel, priceDate, status) {
  for (const item of items) {
    await client.query(
      `INSERT INTO bapanas_price_snapshots (
        price_date, level_harga_id, level_label, bapanas_id, canonical_key,
        commodity_name, sector_group, internal_commodity_id, unit,
        price_today, price_yesterday, yesterday_date, gap, gap_percentage,
        gap_change, price_status, source_date_label, fetched_at
      ) VALUES (
        $1::date,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,NOW()
      )
      ON CONFLICT (price_date, level_harga_id, bapanas_id) DO UPDATE SET
        level_label = EXCLUDED.level_label,
        canonical_key = EXCLUDED.canonical_key,
        commodity_name = EXCLUDED.commodity_name,
        sector_group = EXCLUDED.sector_group,
        internal_commodity_id = EXCLUDED.internal_commodity_id,
        unit = EXCLUDED.unit,
        price_today = EXCLUDED.price_today,
        price_yesterday = EXCLUDED.price_yesterday,
        yesterday_date = EXCLUDED.yesterday_date,
        gap = EXCLUDED.gap,
        gap_percentage = EXCLUDED.gap_percentage,
        gap_change = EXCLUDED.gap_change,
        price_status = EXCLUDED.price_status,
        source_date_label = EXCLUDED.source_date_label,
        fetched_at = NOW()`,
      [
        priceDate,
        levelHargaId,
        item.levelLabel,
        item.bapanasId,
        item.canonicalKey,
        item.name,
        item.sectorGroup,
        item.internalCommodityId,
        item.unit,
        item.today,
        item.yesterday,
        item.yesterdayDate,
        item.gap,
        item.gapPercentage,
        item.gapChange,
        item.status,
        sourceDateLabel
      ]
    );
  }
  await client.query(
    `INSERT INTO bapanas_sync_meta (
      level_harga_id, level_label, source_date_label, price_date,
      last_synced_at, last_attempt_at, last_status, last_message
    ) VALUES ($1, $2, $3, $4::date, NOW(), NOW(), $5, $6)
    ON CONFLICT (level_harga_id) DO UPDATE SET
      level_label = EXCLUDED.level_label,
      source_date_label = EXCLUDED.source_date_label,
      price_date = EXCLUDED.price_date,
      last_synced_at = NOW(),
      last_attempt_at = NOW(),
      last_status = EXCLUDED.last_status,
      last_message = EXCLUDED.last_message`,
    [
      levelHargaId,
      PRICE_LEVEL_LABELS[levelHargaId],
      sourceDateLabel,
      priceDate,
      status,
      status === "success" ? `Berhasil menyinkronkan ${items.length} komoditas dari Bapanas.` : `Snapshot lokal (${items.length} komoditas) dimuat sebagai cadangan awal.`
    ]
  );
}
async function recordSyncFailure(levelHargaId, message) {
  const pool = getPool();
  await pool.query(
    `INSERT INTO bapanas_sync_meta (
      level_harga_id, level_label, last_attempt_at, last_status, last_message
    ) VALUES ($1, $2, NOW(), 'fallback', $3)
    ON CONFLICT (level_harga_id) DO UPDATE SET
      last_attempt_at = NOW(),
      last_status = CASE WHEN bapanas_sync_meta.last_synced_at IS NOT NULL THEN 'fallback' ELSE 'error' END,
      last_message = EXCLUDED.last_message`,
    [levelHargaId, PRICE_LEVEL_LABELS[levelHargaId], message]
  );
}
function loadBundledSnapshotFile() {
  const candidates = [
    path.resolve(process.cwd(), "dist", "assets", "aistudio", "harga-pangan-banten_03c007ab.json"),
    path.resolve(process.cwd(), "public", "assets", "aistudio", "harga-pangan-banten_03c007ab.json")
  ];
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, "utf8");
        return JSON.parse(raw);
      }
    } catch {
    }
  }
  return null;
}
async function seedFallbackBapanasSnapshotIfEmpty() {
  const pool = getPool();
  const countRes = await pool.query(
    "SELECT COUNT(*)::text AS count FROM bapanas_price_snapshots WHERE level_harga_id = 1"
  );
  if (Number(countRes.rows[0]?.count ?? 0) > 0) return;
  const raw = loadBundledSnapshotFile();
  if (!raw) return;
  const normalized = normalizeBapanasResponse(raw, 1);
  if (normalized.items.length === 0) return;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await saveLevelSnapshotToDb(
      client,
      1,
      normalized.items,
      normalized.sourceDateLabel,
      normalized.priceDate,
      "snapshot"
    );
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Failed to seed fallback Bapanas snapshot:", err);
  } finally {
    client.release();
  }
}
function getManualSyncCooldownRemainingSeconds() {
  const elapsed = Date.now() - lastManualSyncAt;
  if (elapsed >= MANUAL_SYNC_COOLDOWN_MS) return 0;
  return Math.ceil((MANUAL_SYNC_COOLDOWN_MS - elapsed) / 1e3);
}
async function syncAllBapanasLevels(options) {
  if (isSyncRunning) {
    return { succeededLevels: [], failedLevels: [] };
  }
  isSyncRunning = true;
  if (options?.manual) {
    lastManualSyncAt = Date.now();
  }
  const succeededLevels = [];
  const failedLevels = [];
  try {
    const settled = await Promise.allSettled(
      ALL_PRICE_LEVELS.map(async (levelId) => ({
        levelId,
        result: await fetchLevelFromBapanas(levelId)
      }))
    );
    const pool = getPool();
    for (let i = 0; i < settled.length; i++) {
      const outcome = settled[i];
      const levelId = ALL_PRICE_LEVELS[i];
      if (outcome.status === "fulfilled") {
        const { items, sourceDateLabel, priceDate } = outcome.value.result;
        const client = await pool.connect();
        try {
          await client.query("BEGIN");
          await saveLevelSnapshotToDb(client, levelId, items, sourceDateLabel, priceDate, "success");
          await client.query("COMMIT");
          succeededLevels.push(levelId);
        } catch (dbErr) {
          await client.query("ROLLBACK");
          const msg = "Gagal menyimpan hasil sinkronisasi ke database.";
          failedLevels.push({ levelHargaId: levelId, reason: msg });
          console.error(`DB save error for Bapanas level ${levelId}:`, dbErr);
        } finally {
          client.release();
        }
      } else {
        const reason = "Server Bapanas tidak dapat dijangkau saat ini (menampilkan cache terakhir).";
        failedLevels.push({ levelHargaId: levelId, reason });
        await recordSyncFailure(levelId, reason).catch(() => {
        });
      }
    }
  } finally {
    isSyncRunning = false;
  }
  return { succeededLevels, failedLevels };
}
async function fetchMarketPricesFromDb() {
  const pool = getPool();
  const [metaRes, rowsRes] = await Promise.all([
    pool.query(
      `SELECT level_harga_id, level_label, source_date_label, price_date::text AS price_date,
              last_synced_at, last_status, last_message
       FROM bapanas_sync_meta
       ORDER BY level_harga_id ASC`
    ),
    pool.query(
      `WITH latest_dates AS (
         SELECT level_harga_id, MAX(price_date) AS max_date
         FROM bapanas_price_snapshots
         GROUP BY level_harga_id
       )
       SELECT s.price_date::text AS price_date, s.level_harga_id, s.level_label, s.bapanas_id,
              s.canonical_key, s.commodity_name, s.sector_group, s.internal_commodity_id,
              s.unit, s.price_today, s.price_yesterday, s.yesterday_date, s.gap,
              s.gap_percentage, s.gap_change, s.price_status, s.source_date_label, s.fetched_at
       FROM bapanas_price_snapshots s
       JOIN latest_dates ld
         ON ld.level_harga_id = s.level_harga_id AND ld.max_date = s.price_date
       ORDER BY s.level_harga_id ASC, s.bapanas_id ASC`
    )
  ]);
  const levels = { 1: [], 2: [], 3: [] };
  const syncMeta = {
    1: createEmptySyncMeta(1),
    2: createEmptySyncMeta(2),
    3: createEmptySyncMeta(3)
  };
  for (const row of metaRes.rows) {
    const levelId = Number(row.level_harga_id);
    if (levelId === 1 || levelId === 2 || levelId === 3) {
      syncMeta[levelId] = {
        levelHargaId: levelId,
        levelLabel: String(row.level_label ?? PRICE_LEVEL_LABELS[levelId]),
        sourceDateLabel: row.source_date_label ? String(row.source_date_label) : null,
        priceDate: row.price_date ? String(row.price_date) : null,
        lastSyncedAt: row.last_synced_at ? new Date(String(row.last_synced_at)).toISOString() : null,
        lastStatus: row.last_status ?? "never",
        lastMessage: row.last_message ? String(row.last_message) : null
      };
    }
  }
  for (const r of rowsRes.rows) {
    const levelId = Number(r.level_harga_id);
    if (levelId !== 1 && levelId !== 2 && levelId !== 3) continue;
    levels[levelId].push({
      levelHargaId: levelId,
      levelLabel: String(r.level_label),
      bapanasId: Number(r.bapanas_id),
      canonicalKey: String(r.canonical_key),
      name: String(r.commodity_name),
      sectorGroup: r.sector_group,
      internalCommodityId: r.internal_commodity_id ? String(r.internal_commodity_id) : null,
      unit: String(r.unit),
      today: Number(r.price_today),
      yesterday: Number(r.price_yesterday),
      yesterdayDate: r.yesterday_date ? String(r.yesterday_date) : null,
      gap: Number(r.gap),
      gapPercentage: Number(r.gap_percentage),
      gapChange: r.gap_change,
      status: r.price_status,
      priceDate: String(r.price_date),
      sourceDateLabel: String(r.source_date_label),
      fetchedAt: new Date(String(r.fetched_at)).toISOString()
    });
  }
  return {
    source: "postgres",
    provinceName: "Banten",
    levels,
    syncMeta
  };
}
async function fetchMarketPriceHistoryFromDb(canonicalKey, days = 30) {
  const safeDays = Math.min(Math.max(Math.round(days), 1), 180);
  const safeKey = canonicalKey.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
  if (!safeKey) return [];
  const pool = getPool();
  const res = await pool.query(
    `SELECT price_date::text AS price_date, level_harga_id, price_today
     FROM bapanas_price_snapshots
     WHERE canonical_key = $1
       AND price_today > 0
       AND price_date >= (CURRENT_DATE - ($2::int * INTERVAL '1 day'))::date
     ORDER BY price_date ASC, level_harga_id ASC`,
    [safeKey, safeDays]
  );
  return res.rows.map((r) => ({
    priceDate: String(r.price_date),
    levelHargaId: Number(r.level_harga_id),
    today: Number(r.price_today)
  }));
}
function startBapanasAutoSync() {
  if (autoSyncTimer) return;
  void (async () => {
    try {
      await seedFallbackBapanasSnapshotIfEmpty();
      const pool = getPool();
      const freshRes = await pool.query(
        `SELECT COUNT(*)::text AS fresh_count
         FROM bapanas_sync_meta
         WHERE last_status = 'success'
           AND last_synced_at > NOW() - INTERVAL '6 hours'`
      );
      if (Number(freshRes.rows[0]?.fresh_count ?? 0) < 3) {
        const res = await syncAllBapanasLevels();
        console.log(
          `Bapanas initial sync: ok=[${res.succeededLevels.join(",")}] failed=${res.failedLevels.length}`
        );
      }
    } catch (err) {
      console.error("Bapanas initial auto-sync skipped:", err);
    }
  })();
  autoSyncTimer = setInterval(() => {
    void syncAllBapanasLevels().catch((err) => {
      console.error("Bapanas scheduled sync error:", err);
    });
  }, AUTO_SYNC_INTERVAL_MS);
  autoSyncTimer.unref();
}

// server.ts
var __filename = fileURLToPath(import.meta.url);
var __dirname = path2.dirname(__filename);
var PORT = Number(process.env.PORT ?? 3e3);
var IS_PROD = process.env.NODE_ENV === "production";
var SESSION_TTL_HOURS = 12;
var LOGIN_WINDOW_MS = 5 * 60 * 1e3;
var LOGIN_MAX_ATTEMPTS = 20;
var loginAttempts = /* @__PURE__ */ new Map();
function checkLoginRateLimit(ip) {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return true;
  }
  if (entry.count >= LOGIN_MAX_ATTEMPTS) {
    return false;
  }
  entry.count += 1;
  return true;
}
var app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(express.json({ limit: "12mb" }));
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});
function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice("Bearer ".length).trim();
  return token.length > 0 ? token : null;
}
async function requireAuth(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: "Sesi tidak ditemukan. Silakan masuk kembali." });
      return;
    }
    const tokenHash = hashSessionToken(token);
    const pool = getPool();
    const sessionRes = await pool.query(
      `SELECT u.email, u.name, u.role, u.role_label, u.unit, u.allowed_sectors, u.access_summary, s.expires_at
       FROM sessions s
       JOIN users u ON u.email = s.user_email
       WHERE s.token_hash = $1 AND s.expires_at > NOW()`,
      [tokenHash]
    );
    if (sessionRes.rows.length === 0) {
      res.status(401).json({ error: "Sesi telah berakhir atau tidak valid." });
      return;
    }
    const row = sessionRes.rows[0];
    const role = normalizeRole(String(row.role));
    const portalMeta = await fetchPortalConfigFromDb(false, false);
    req.authUser = {
      email: String(row.email),
      name: String(row.name),
      role,
      roleLabel: String(row.role_label),
      unit: String(row.unit),
      allowedSectors: Array.isArray(row.allowed_sectors) ? row.allowed_sectors : ["pangan"],
      accessSummary: String(row.access_summary)
    };
    req.rolePermissions = portalMeta.rolePermissions;
    req.tokenHash = tokenHash;
    next();
  } catch (err) {
    console.error("Auth middleware error:", err);
    res.status(500).json({ error: "Terjadi kesalahan saat memverifikasi sesi." });
  }
}
app.get("/api/health", async (_req, res) => {
  try {
    if (!process.env.DATABASE_URL) {
      res.json({ ok: true, mode: "local" });
      return;
    }
    await getPool().query("SELECT 1");
    res.json({ ok: true, mode: "postgres" });
  } catch (err) {
    console.error("Health check DB error:", err);
    res.status(503).json({ ok: false, mode: "postgres", error: "Database tidak dapat dijangkau." });
  }
});
app.post("/api/auth/login", async (req, res) => {
  try {
    const clientIp = req.ip || "unknown";
    if (!checkLoginRateLimit(clientIp)) {
      res.status(429).json({
        error: "Terlalu banyak percobaan masuk. Silakan coba lagi dalam beberapa menit."
      });
      return;
    }
    const email = String(req.body?.email ?? "").trim().toLowerCase();
    const password = String(req.body?.password ?? "");
    if (!email || !password) {
      res.status(400).json({ error: "Email dan kata sandi wajib diisi." });
      return;
    }
    const pool = getPool();
    const userRes = await pool.query(
      `SELECT email, password_hash, name, role, role_label, unit, allowed_sectors, access_summary
       FROM users WHERE email = $1`,
      [email]
    );
    if (userRes.rows.length === 0) {
      res.status(401).json({ error: "Email atau kata sandi tidak sesuai." });
      return;
    }
    const u = userRes.rows[0];
    if (!verifyPassword(password, String(u.password_hash))) {
      res.status(401).json({ error: "Email atau kata sandi tidak sesuai." });
      return;
    }
    const token = generateSessionToken();
    const tokenHash = hashSessionToken(token);
    const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1e3);
    await pool.query(
      "INSERT INTO sessions (token_hash, user_email, expires_at) VALUES ($1, $2, $3::timestamptz)",
      [tokenHash, String(u.email), expiresAt.toISOString()]
    );
    await pool.query("DELETE FROM sessions WHERE expires_at <= NOW()");
    const role = normalizeRole(String(u.role));
    res.json({
      token,
      user: {
        email: String(u.email),
        name: String(u.name),
        role,
        roleLabel: String(u.role_label),
        unit: String(u.unit),
        allowedSectors: Array.isArray(u.allowed_sectors) ? u.allowed_sectors : ["pangan"],
        accessSummary: String(u.access_summary),
        loggedInAt: (/* @__PURE__ */ new Date()).toISOString()
      }
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Gagal memproses login di server." });
  }
});
app.post("/api/auth/logout", async (req, res) => {
  try {
    const token = extractBearerToken(req);
    if (token) {
      await getPool().query("DELETE FROM sessions WHERE token_hash = $1", [
        hashSessionToken(token)
      ]);
    }
    res.json({ ok: true });
  } catch (err) {
    console.error("Logout error:", err);
    res.status(500).json({ error: "Gagal keluar dari sesi." });
  }
});
app.get("/api/auth/me", requireAuth, (req, res) => {
  res.json({
    user: {
      ...req.authUser,
      loggedInAt: (/* @__PURE__ */ new Date()).toISOString()
    },
    rolePermissions: req.rolePermissions
  });
});
app.get("/api/portal", requireAuth, async (req, res) => {
  try {
    const role = req.authUser.role;
    const matrix = req.rolePermissions;
    const includeUsers = hasPermission(role, "portal:manage_users", matrix) || hasPermission(role, "portal:manage_rbac", matrix);
    const includeAudit = hasPermission(role, "audit:view", matrix);
    const data = await fetchPortalConfigFromDb(includeUsers, includeAudit);
    res.json(data);
  } catch (err) {
    console.error("GET /api/portal error:", err);
    res.status(500).json({ error: "Gagal memuat konfigurasi portal." });
  }
});
app.put("/api/portal", requireAuth, async (req, res) => {
  try {
    const role = req.authUser.role;
    const matrix = req.rolePermissions;
    const allowSectors = hasPermission(role, "portal:manage_sectors", matrix);
    const allowUsers = hasPermission(role, "portal:manage_users", matrix);
    const allowRbac = hasPermission(role, "portal:manage_rbac", matrix);
    if (!allowSectors && !allowUsers && !allowRbac) {
      res.status(403).json({ error: "Anda tidak memiliki izin untuk mengubah konfigurasi portal." });
      return;
    }
    await savePortalConfigToDb(req.body ?? {}, {
      allowSectors,
      allowUsers,
      allowRbac,
      actorEmail: req.authUser.email
    });
    const refreshed = await fetchPortalConfigFromDb(
      allowUsers || allowRbac,
      hasPermission(role, "audit:view", matrix)
    );
    res.json(refreshed);
  } catch (err) {
    console.error("PUT /api/portal error:", err);
    if (err instanceof ValidationError) {
      res.status(400).json({ error: err.message });
      return;
    }
    res.status(500).json({ error: "Gagal menyimpan konfigurasi portal ke database." });
  }
});
app.post("/api/portal/reset", requireAuth, async (req, res) => {
  try {
    const role = req.authUser.role;
    const matrix = req.rolePermissions;
    if (!hasPermission(role, "portal:manage_rbac", matrix)) {
      res.status(403).json({ error: "Hanya Super Admin yang dapat mereset konfigurasi portal." });
      return;
    }
    const client = await getPool().connect();
    try {
      await client.query("BEGIN");
      await seedPortalData(client, true);
      await client.query("COMMIT");
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    } finally {
      client.release();
    }
    const refreshed = await fetchPortalConfigFromDb(true, true);
    res.json(refreshed);
  } catch (err) {
    console.error("POST /api/portal/reset error:", err);
    res.status(500).json({ error: "Gagal mereset konfigurasi portal." });
  }
});
app.get("/api/cms", requireAuth, async (_req, res) => {
  try {
    const dataset = await fetchCmsDatasetFromDb();
    res.json(dataset);
  } catch (err) {
    console.error("GET /api/cms error:", err);
    res.status(500).json({ error: "Gagal memuat dataset CMS." });
  }
});
app.put("/api/cms", requireAuth, async (req, res) => {
  try {
    const role = req.authUser.role;
    const matrix = req.rolePermissions;
    const canWrite = hasPermission(role, "cms:create", matrix) || hasPermission(role, "cms:edit", matrix) || hasPermission(role, "cms:delete", matrix);
    if (!canWrite) {
      res.status(403).json({ error: "Peran Anda tidak memiliki izin untuk mengubah data CMS." });
      return;
    }
    const body = req.body;
    if (!body || !Array.isArray(body.regions) || !Array.isArray(body.commodities) || !Array.isArray(body.productionRecords) || !Array.isArray(body.industries)) {
      res.status(400).json({ error: "Format dataset CMS tidak valid." });
      return;
    }
    await saveCmsDatasetToDb(body);
    const refreshed = await fetchCmsDatasetFromDb();
    res.json(refreshed);
  } catch (err) {
    console.error("PUT /api/cms error:", err);
    res.status(500).json({ error: "Gagal menyimpan dataset CMS ke database." });
  }
});
app.post("/api/cms/reset", requireAuth, async (req, res) => {
  try {
    const role = req.authUser.role;
    const matrix = req.rolePermissions;
    if (!hasPermission(role, "cms:delete", matrix)) {
      res.status(403).json({ error: "Peran Anda tidak memiliki izin untuk mereset data CMS." });
      return;
    }
    const client = await getPool().connect();
    try {
      await client.query("BEGIN");
      await seedCmsData(client, true);
      await client.query("COMMIT");
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    } finally {
      client.release();
    }
    const refreshed = await fetchCmsDatasetFromDb();
    res.json(refreshed);
  } catch (err) {
    console.error("POST /api/cms/reset error:", err);
    res.status(500).json({ error: "Gagal mereset data CMS." });
  }
});
app.get("/api/market-prices", requireAuth, async (_req, res) => {
  try {
    const payload = await fetchMarketPricesFromDb();
    res.json(payload);
  } catch (err) {
    console.error("GET /api/market-prices error:", err);
    res.status(500).json({ error: "Gagal memuat data harga pangan dari database." });
  }
});
app.get("/api/market-prices/history", requireAuth, async (req, res) => {
  try {
    const key = typeof req.query.canonicalKey === "string" ? req.query.canonicalKey : "";
    const daysRaw = Number(req.query.days ?? 30);
    const history = await fetchMarketPriceHistoryFromDb(
      key,
      Number.isFinite(daysRaw) ? daysRaw : 30
    );
    res.json({ canonicalKey: key, history });
  } catch (err) {
    console.error("GET /api/market-prices/history error:", err);
    res.status(500).json({ error: "Gagal memuat riwayat harga pangan." });
  }
});
app.post("/api/market-prices/sync", requireAuth, async (req, res) => {
  try {
    const role = req.authUser.role;
    const matrix = req.rolePermissions;
    const canSync = hasPermission(role, "cms:edit", matrix) || hasPermission(role, "portal:manage_rbac", matrix);
    if (!canSync) {
      res.status(403).json({
        error: "Peran Anda tidak memiliki izin untuk menyinkronkan harga Bapanas."
      });
      return;
    }
    const waitSec = getManualSyncCooldownRemainingSeconds();
    if (waitSec > 0) {
      res.status(429).json({
        error: `Sinkronisasi baru saja dilakukan. Coba lagi dalam ${waitSec} detik.`
      });
      return;
    }
    const syncResult = await syncAllBapanasLevels({ manual: true });
    const payload = await fetchMarketPricesFromDb();
    res.json({
      ...payload,
      syncResult
    });
  } catch (err) {
    console.error("POST /api/market-prices/sync error:", err);
    res.status(500).json({ error: "Gagal menyinkronkan harga pangan Bapanas." });
  }
});
async function startServer() {
  if (process.env.DATABASE_URL) {
    console.log("Connecting to PostgreSQL and running migrations/seed...");
    await initializeDatabase();
    console.log("PostgreSQL ready.");
    startBapanasAutoSync();
  } else {
    console.log("DATABASE_URL not set; API running in local fallback detection mode.");
  }
  if (IS_PROD) {
    const distCandidates = [
      path2.resolve(process.cwd(), "dist"),
      path2.resolve(__dirname, "dist"),
      path2.resolve(__dirname, "..", "dist")
    ];
    const distDir = distCandidates.find((dir) => fs2.existsSync(dir));
    if (distDir) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path2.join(distDir, "index.html"));
      });
    }
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Hilirisasi Banten server listening on http://0.0.0.0:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
