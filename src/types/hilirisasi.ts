export type SectorKey = 'pangan' | 'perikanan' | 'perkebunan';

export type NavMenuId =
  | 'overview'
  | 'komoditas'
  | 'produksi'
  | 'hilirisasi'
  | 'industri'
  | 'peta'
  | 'laporan'
  | 'cms';

export type RegionCode =
  | 'KAB_SERANG'
  | 'KAB_TANGERANG'
  | 'KAB_PANDEGLANG'
  | 'KAB_LEBAK'
  | 'KOTA_SERANG'
  | 'KOTA_TANGERANG'
  | 'KOTA_TANGSEL'
  | 'KOTA_CILEGON';

export type FoodCategory =
  | 'Serealia & Biji-bijian'
  | 'Hortikultura'
  | 'Umbi-umbian'
  | 'Buah & Perkebunan Pangan';

export type CommodityId =
  | 'padi'
  | 'jagung'
  | 'kedelai'
  | 'cabai'
  | 'bawang_merah'
  | 'singkong'
  | 'ubi_jalar'
  | 'kelapa'
  | 'pisang';

export type DevelopmentPotential = 'Sangat Tinggi' | 'Tinggi' | 'Sedang';

export interface RegionMeta {
  code: RegionCode;
  name: string;
  shortName: string;
  type: 'Kabupaten' | 'Kota';
  center: [number, number];
  population: number;
  areaKm2: number;
  topCommodities: string[];
  industrialHubName: string;
  strategicNote: string;
}

export interface HilirisasiStage {
  stage: string;
  product: string;
  conversionRate: number; // % of previous stage or raw material
  valueMultiplier: number; // relative economic multiplier vs raw
  description: string;
}

export interface CommodityMeta {
  id: CommodityId;
  name: string;
  category: FoodCategory;
  unit: string;
  primaryProcessed: string;
  secondaryProcessed: string;
  processedOptions: string[];
  valueChain: HilirisasiStage[];
  basePricePerTonMillion: number; // Rp Juta / ton raw
  processedPricePerTonMillion: number; // Rp Juta / ton processed
  developmentPotential: DevelopmentPotential;
  potentialNote: string;
}

export interface MonthlyProductionRecord {
  id: string;
  year: number;
  month: number; // 1..12
  regionCode: RegionCode;
  regionName: string;
  commodityId: CommodityId;
  commodityName: string;
  category: FoodCategory;
  processedProduct: string;
  rawProductionTon: number;
  processedVolumeTon: number;
  foodDemandTon: number;
  processingUnits: number;
  economicValueMiliar: number; // Rp Miliar
  hilirisasiRatePct: number; // 0..100
  developmentPotential: DevelopmentPotential;
}

export interface ProcessingIndustryUnit {
  id: string;
  name: string;
  regionCode: RegionCode;
  regionName: string;
  commodityId: CommodityId;
  commodityName: string;
  processedProduct: string;
  scale: 'Besar' | 'Menengah' | 'IKM / Sentra';
  annualCapacityTon: number;
  utilizationPct: number;
  workforce: number;
  status: 'Beroperasi Optimal' | 'Ekspansi Kapasitas' | 'Perlu Kemitraan Hulu';
}

export interface DashboardFilters {
  year: number;
  month: number | 'all';
  regionCode: RegionCode | 'all';
  commodityId: CommodityId | 'all';
  processedProduct: string | 'all';
}

export interface DashboardSummary {
  totalCommodities: number;
  totalRawProductionTon: number;
  totalProcessedProductionTon: number;
  totalFoodDemandTon: number;
  netSurplusDeficitTon: number;
  surplusRegionsCount: number;
  deficitRegionsCount: number;
  totalProcessingUnits: number;
  estimatedEconomicValueMiliar: number;
  hilirisasiRatePct: number;
  growth: {
    rawProductionPct: number;
    processedProductionPct: number;
    economicValuePct: number;
    hilirisasiRateDeltaPct: number;
    processingUnitsPct: number;
    demandPct: number;
  };
}

export interface HilirisasiTableRow {
  key: string;
  regionCode: RegionCode;
  regionName: string;
  commodityId: CommodityId;
  commodityName: string;
  category: FoodCategory;
  rawProductionTon: number;
  processedProduct: string;
  processedVolumeTon: number;
  processingUnits: number;
  economicValueMiliar: number;
  hilirisasiRatePct: number;
  developmentPotential: DevelopmentPotential;
}
