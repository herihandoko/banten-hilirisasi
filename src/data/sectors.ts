export type SectorId =
  | 'pangan'
  | 'perikanan'
  | 'perkebunan'
  | 'peternakan'
  | 'manufaktur'
  | 'energi'
  | (string & {});

export type SectorIconKey =
  | 'sprout'
  | 'fish'
  | 'trees'
  | 'paw'
  | 'factory'
  | 'flame'
  | 'layers'
  | 'ship'
  | 'landmark';

export type SectorStatus = 'active' | 'upcoming';

export interface SectorMeta {
  id: SectorId;
  name: string;
  shortName: string;
  status: SectorStatus;
  phaseLabel: string;
  description: string;
  leadAgency: string;
  priorityRegions: string[];
  plannedCommodities: string[];
  targetOutputs: string[];
  accentBg: string;
  accentText: string;
  iconKey?: SectorIconKey;
}

export const BANTEN_SECTORS: SectorMeta[] = [
  {
    id: 'pangan',
    name: 'Sektor Pangan',
    shortName: 'Pangan',
    status: 'active',
    phaseLabel: 'Tahap 1 · Aktif',
    description:
      'Pemantauan produksi hulu, rantai pengolahan, neraca surplus-defisit, dan nilai tambah 9 komoditas pangan prioritas.',
    leadAgency: 'Dinas Pertanian & Ketahanan Pangan',
    priorityRegions: ['Kab. Pandeglang', 'Kab. Lebak', 'Kab. Serang'],
    plannedCommodities: ['Padi/Beras', 'Jagung', 'Singkong', 'Kelapa', 'Pisang', 'Cabai'],
    targetOutputs: ['Tepung Beras', 'Pakan Ternak', 'Tapioka', 'VCO', 'Keripik Pisang'],
    accentBg: 'bg-emerald-500/12 dark:bg-emerald-500/15',
    accentText: 'text-emerald-700 dark:text-emerald-400',
  },
  {
    id: 'perikanan',
    name: 'Perikanan & Kelautan',
    shortName: 'Perikanan',
    status: 'upcoming',
    phaseLabel: 'Tahap 2 · Segera',
    description:
      'Hilirisasi hasil tangkap pesisir barat-utara dan budidaya tambak menuju produk olahan bernilai ekspor.',
    leadAgency: 'Dinas Kelautan & Perikanan',
    priorityRegions: ['Kab. Serang', 'Kab. Pandeglang', 'Kab. Tangerang'],
    plannedCommodities: ['Udang Vaname', 'Bandeng', 'Tuna/Tongkol', 'Rumput Laut'],
    targetOutputs: ['Fillet Beku', 'Surimi', 'Tepung Ikan', 'Olahan Rumput Laut'],
    accentBg: 'bg-sky-500/12 dark:bg-sky-500/15',
    accentText: 'text-sky-700 dark:text-sky-400',
  },
  {
    id: 'perkebunan',
    name: 'Perkebunan',
    shortName: 'Perkebunan',
    status: 'upcoming',
    phaseLabel: 'Tahap 2 · Segera',
    description:
      'Pengembangan rantai nilai komoditas perkebunan rakyat selatan Banten termasuk industri turunan gula aren dan kopi.',
    leadAgency: 'Dinas Pertanian (Bid. Perkebunan)',
    priorityRegions: ['Kab. Lebak', 'Kab. Pandeglang'],
    plannedCommodities: ['Kelapa Sawit', 'Aren', 'Kopi Robusta', 'Karet', 'Kakao'],
    targetOutputs: ['Gula Semut Organik', 'Kopi Sangrai', 'Minyak Nabati', 'Lateks Olahan'],
    accentBg: 'bg-amber-500/12 dark:bg-amber-500/15',
    accentText: 'text-amber-700 dark:text-amber-400',
  },
  {
    id: 'peternakan',
    name: 'Peternakan',
    shortName: 'Peternakan',
    status: 'upcoming',
    phaseLabel: 'Tahap 3 · Rencana',
    description:
      'Integrasi hulu pakan jagung dengan budidaya ternak, rumah potong modern, dan pengolahan protein hewani.',
    leadAgency: 'Dinas Pertanian (Bid. Peternakan)',
    priorityRegions: ['Kab. Tangerang', 'Kab. Serang', 'Kab. Lebak'],
    plannedCommodities: ['Sapi Potong', 'Kerbau', 'Ayam Ras', 'Telur Ayam'],
    targetOutputs: ['Daging Beku Higienis', 'Sosis & Nugget', 'Pakan Komplit', 'Olahan Susu'],
    accentBg: 'bg-rose-500/12 dark:bg-rose-500/15',
    accentText: 'text-rose-700 dark:text-rose-400',
  },
  {
    id: 'manufaktur',
    name: 'Industri & Baja',
    shortName: 'Industri',
    status: 'upcoming',
    phaseLabel: 'Tahap 3 · Rencana',
    description:
      'Pemetaan kapasitas kawasan industri berat, baja hilir, petrokimia, serta rantai pasok komponen manufaktur.',
    leadAgency: 'Dinas Perindustrian & Perdagangan',
    priorityRegions: ['Kota Cilegon', 'Kab. Serang', 'Kab. Tangerang'],
    plannedCommodities: ['Baja Lembaran', 'Resin Petrokimia', 'Kemasan Industri', 'Komponen Otomotif'],
    targetOutputs: ['Baja Konstruksi Presisi', 'Produk Polimer', 'Kemasan Pangan Ramah Lingkungan'],
    accentBg: 'bg-indigo-500/12 dark:bg-indigo-500/15',
    accentText: 'text-indigo-700 dark:text-indigo-400',
  },
  {
    id: 'energi',
    name: 'Energi & Tambang',
    shortName: 'Energi',
    status: 'upcoming',
    phaseLabel: 'Tahap 4 · Rencana',
    description:
      'Monitoring potensi energi terbarukan panas bumi, gas industri, dan hilirisasi mineral non-logam bernilai tinggi.',
    leadAgency: 'Dinas Energi & Sumber Daya Mineral',
    priorityRegions: ['Kab. Serang', 'Kab. Pandeglang', 'Kab. Lebak'],
    plannedCommodities: ['Pasir Silika', 'Panas Bumi', 'Batu Andesit', 'Lempung Industri'],
    targetOutputs: ['Kaca Surya', 'Listrik EBT', 'Keramik Teknis', 'Material Konstruksi'],
    accentBg: 'bg-teal-500/12 dark:bg-teal-500/15',
    accentText: 'text-teal-700 dark:text-teal-400',
  },
];
