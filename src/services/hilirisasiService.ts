import {
  ALL_PRODUCTION_RECORDS,
  COMMODITIES,
  MONTH_SHORT,
  PROCESSING_INDUSTRIES,
  REGIONS,
} from '@/data/mockHilirisasiData';
import type { CmsDataset } from '@/services/cmsStore';
import type {
  CommodityId,
  CommodityMeta,
  DashboardFilters,
  DashboardSummary,
  FoodCategory,
  HilirisasiTableRow,
  MonthlyProductionRecord,
  ProcessingIndustryUnit,
  RegionCode,
  RegionMeta,
} from '@/types/hilirisasi';

/**
 * Service layer terpisah dari UI agar mudah dihubungkan ke REST API Pemprov Banten di tahap integrasi.
 * Mendukung dataset dinamis dari CMS maupun fallback ke data simulasi default.
 */

function resolveRecords(dataset?: CmsDataset): MonthlyProductionRecord[] {
  return dataset ? dataset.productionRecords : ALL_PRODUCTION_RECORDS;
}

function resolveCommodities(dataset?: CmsDataset): CommodityMeta[] {
  return dataset ? dataset.commodities : COMMODITIES;
}

function resolveRegions(dataset?: CmsDataset): RegionMeta[] {
  return dataset ? dataset.regions : REGIONS;
}

function resolveIndustries(dataset?: CmsDataset): ProcessingIndustryUnit[] {
  return dataset ? dataset.industries : PROCESSING_INDUSTRIES;
}

export function filterProductionRecords(
  filters: DashboardFilters,
  dataset?: CmsDataset
): MonthlyProductionRecord[] {
  return resolveRecords(dataset).filter((rec) => {
    if (rec.year !== filters.year) return false;
    if (filters.month !== 'all' && rec.month !== filters.month) return false;
    if (filters.regionCode !== 'all' && rec.regionCode !== filters.regionCode) return false;
    if (filters.commodityId !== 'all' && rec.commodityId !== filters.commodityId) return false;
    if (filters.processedProduct !== 'all' && rec.processedProduct !== filters.processedProduct)
      return false;
    return true;
  });
}

export function getAvailableProcessedProducts(
  commodityId: CommodityId | 'all',
  commodities: CommodityMeta[] = COMMODITIES
): string[] {
  if (commodityId === 'all') {
    return Array.from(new Set(commodities.flatMap((c) => c.processedOptions)));
  }
  const found = commodities.find((c) => c.id === commodityId);
  return found ? found.processedOptions : [];
}

export function computeDashboardSummary(
  filters: DashboardFilters,
  dataset?: CmsDataset
): DashboardSummary {
  const current = filterProductionRecords(filters, dataset);

  const prevFilters: DashboardFilters = {
    ...filters,
    year: filters.year === 2024 ? 2024 : filters.year - 1,
  };
  const previous = filterProductionRecords(prevFilters, dataset);

  const uniqueCommodities = new Set(current.map((r) => r.commodityId)).size;
  const totalRaw = current.reduce((acc, r) => acc + r.rawProductionTon, 0);
  const totalProcessed = current.reduce((acc, r) => acc + r.processedVolumeTon, 0);
  const totalDemand = current.reduce((acc, r) => acc + r.foodDemandTon, 0);
  const totalValue = current.reduce((acc, r) => acc + r.economicValueMiliar, 0);

  const unitMap = new Map<string, number>();
  for (const r of current) {
    const key = `${r.regionCode}-${r.commodityId}`;
    const existing = unitMap.get(key) ?? 0;
    if (r.processingUnits > existing) unitMap.set(key, r.processingUnits);
  }
  const totalUnits = Array.from(unitMap.values()).reduce((a, b) => a + b, 0);

  const regionBalance = new Map<RegionCode, number>();
  for (const r of current) {
    regionBalance.set(
      r.regionCode,
      (regionBalance.get(r.regionCode) ?? 0) + (r.rawProductionTon - r.foodDemandTon)
    );
  }
  let surplusRegionsCount = 0;
  let deficitRegionsCount = 0;
  for (const bal of regionBalance.values()) {
    if (bal >= 0) surplusRegionsCount++;
    else deficitRegionsCount++;
  }

  const weightedHilirisasi =
    totalRaw > 0
      ? current.reduce((acc, r) => acc + r.rawProductionTon * r.hilirisasiRatePct, 0) / totalRaw
      : 0;

  const prevRaw = previous.reduce((acc, r) => acc + r.rawProductionTon, 0);
  const prevProcessed = previous.reduce((acc, r) => acc + r.processedVolumeTon, 0);
  const prevDemand = previous.reduce((acc, r) => acc + r.foodDemandTon, 0);
  const prevValue = previous.reduce((acc, r) => acc + r.economicValueMiliar, 0);
  const prevWeightedHilirisasi =
    prevRaw > 0
      ? previous.reduce((acc, r) => acc + r.rawProductionTon * r.hilirisasiRatePct, 0) / prevRaw
      : weightedHilirisasi;

  const prevUnitMap = new Map<string, number>();
  for (const r of previous) {
    const key = `${r.regionCode}-${r.commodityId}`;
    const existing = prevUnitMap.get(key) ?? 0;
    if (r.processingUnits > existing) prevUnitMap.set(key, r.processingUnits);
  }
  const prevUnits = Array.from(prevUnitMap.values()).reduce((a, b) => a + b, 0);

  const pctChange = (curr: number, prev: number, fallback: number) => {
    if (filters.year === 2024 || prev === 0) return fallback;
    return Number((((curr - prev) / prev) * 100).toFixed(1));
  };

  return {
    totalCommodities: uniqueCommodities,
    totalRawProductionTon: totalRaw,
    totalProcessedProductionTon: totalProcessed,
    totalFoodDemandTon: totalDemand,
    netSurplusDeficitTon: totalRaw - totalDemand,
    surplusRegionsCount,
    deficitRegionsCount,
    totalProcessingUnits: totalUnits,
    estimatedEconomicValueMiliar: Number(totalValue.toFixed(1)),
    hilirisasiRatePct: Number(weightedHilirisasi.toFixed(1)),
    growth: {
      rawProductionPct: pctChange(totalRaw, prevRaw, 4.2),
      processedProductionPct: pctChange(totalProcessed, prevProcessed, 8.6),
      economicValuePct: pctChange(totalValue, prevValue, 11.4),
      hilirisasiRateDeltaPct:
        filters.year === 2024
          ? 2.4
          : Number((weightedHilirisasi - prevWeightedHilirisasi).toFixed(1)),
      processingUnitsPct: pctChange(totalUnits, prevUnits, 5.8),
      demandPct: pctChange(totalDemand, prevDemand, 3.1),
    },
  };
}

export function getMonthlyTrendSeries(filters: DashboardFilters, dataset?: CmsDataset) {
  const yearRecords = filterProductionRecords(
    {
      ...filters,
      month: 'all',
    },
    dataset
  );

  return MONTH_SHORT.map((label, idx) => {
    const monthNum = idx + 1;
    const rows = yearRecords.filter((r) => r.month === monthNum);
    const rawTon = rows.reduce((s, r) => s + r.rawProductionTon, 0);
    const processedTon = rows.reduce((s, r) => s + r.processedVolumeTon, 0);
    const demandTon = rows.reduce((s, r) => s + r.foodDemandTon, 0);
    const economicMiliar = rows.reduce((s, r) => s + r.economicValueMiliar, 0);

    return {
      monthNum,
      label,
      rawTon,
      processedTon,
      demandTon,
      economicMiliar: Number(economicMiliar.toFixed(1)),
      isSelectedMonth: filters.month === monthNum,
    };
  });
}

export function getCommodityComparisonSeries(
  filters: DashboardFilters,
  dataset?: CmsDataset
) {
  const records = filterProductionRecords(filters, dataset);
  const commodities = resolveCommodities(dataset);

  return commodities
    .map((c) => {
      const rows = records.filter((r) => r.commodityId === c.id);
      const rawTon = rows.reduce((s, r) => s + r.rawProductionTon, 0);
      const processedTon = rows.reduce((s, r) => s + r.processedVolumeTon, 0);
      const demandTon = rows.reduce((s, r) => s + r.foodDemandTon, 0);
      const economicMiliar = Number(
        rows.reduce((s, r) => s + r.economicValueMiliar, 0).toFixed(1)
      );
      const weightedRate =
        rawTon > 0
          ? Number(
              (
                rows.reduce((s, r) => s + r.rawProductionTon * r.hilirisasiRatePct, 0) / rawTon
              ).toFixed(1)
            )
          : 0;

      return {
        id: c.id,
        name: c.name,
        category: c.category,
        rawTon,
        processedTon,
        demandTon,
        economicMiliar,
        hilirisasiRatePct: weightedRate,
        developmentPotential: c.developmentPotential,
      };
    })
    .filter((item) => item.rawTon > 0 || filters.commodityId === 'all');
}

export function getCategoryShareSeries(filters: DashboardFilters, dataset?: CmsDataset) {
  const records = filterProductionRecords(filters, dataset);
  const categories: FoodCategory[] = [
    'Serealia & Biji-bijian',
    'Umbi-umbian',
    'Buah & Perkebunan Pangan',
    'Hortikultura',
  ];

  return categories
    .map((category) => {
      const rows = records.filter((r) => r.category === category);
      const rawTon = rows.reduce((s, r) => s + r.rawProductionTon, 0);
      const processedTon = rows.reduce((s, r) => s + r.processedVolumeTon, 0);
      return {
        category,
        rawTon,
        processedTon,
      };
    })
    .filter((c) => c.rawTon > 0);
}

export interface RegionSummaryStat {
  code: RegionCode;
  name: string;
  shortName: string;
  rawTon: number;
  processedTon: number;
  demandTon: number;
  surplusDeficitTon: number;
  processingUnits: number;
  economicMiliar: number;
  hilirisasiRatePct: number;
  topCommodityName: string;
  potentialNote: string;
}

export function getRegionAggregates(
  filters: DashboardFilters,
  dataset?: CmsDataset
): RegionSummaryStat[] {
  const records = filterProductionRecords(
    {
      ...filters,
      regionCode: 'all',
    },
    dataset
  );
  const regions = resolveRegions(dataset);

  return regions.map((region) => {
    const rows = records.filter((r) => r.regionCode === region.code);
    const rawTon = rows.reduce((s, r) => s + r.rawProductionTon, 0);
    const processedTon = rows.reduce((s, r) => s + r.processedVolumeTon, 0);
    const demandTon = rows.reduce((s, r) => s + r.foodDemandTon, 0);
    const economicMiliar = Number(
      rows.reduce((s, r) => s + r.economicValueMiliar, 0).toFixed(1)
    );

    const unitMap = new Map<string, number>();
    const commTotals = new Map<string, number>();
    for (const r of rows) {
      const existing = unitMap.get(r.commodityId) ?? 0;
      if (r.processingUnits > existing) unitMap.set(r.commodityId, r.processingUnits);
      commTotals.set(r.commodityName, (commTotals.get(r.commodityName) ?? 0) + r.rawProductionTon);
    }

    const processingUnits = Array.from(unitMap.values()).reduce((a, b) => a + b, 0);
    const hilirisasiRatePct =
      rawTon > 0
        ? Number(
            (rows.reduce((s, r) => s + r.rawProductionTon * r.hilirisasiRatePct, 0) / rawTon).toFixed(
              1
            )
          )
        : 0;

    let topCommodityName = region.topCommodities[0] ?? 'Padi/Beras';
    let maxComm = -1;
    for (const [name, vol] of commTotals.entries()) {
      if (vol > maxComm) {
        maxComm = vol;
        topCommodityName = name;
      }
    }

    return {
      code: region.code,
      name: region.name,
      shortName: region.shortName,
      rawTon,
      processedTon,
      demandTon,
      surplusDeficitTon: rawTon - demandTon,
      processingUnits,
      economicMiliar,
      hilirisasiRatePct,
      topCommodityName,
      potentialNote: region.strategicNote,
    };
  });
}

export function getHilirisasiTableRows(
  filters: DashboardFilters,
  dataset?: CmsDataset
): HilirisasiTableRow[] {
  const records = filterProductionRecords(filters, dataset);
  const grouped = new Map<
    string,
    {
      regionCode: RegionCode;
      regionName: string;
      commodityId: CommodityId;
      commodityName: string;
      category: FoodCategory;
      rawTon: number;
      processedTon: number;
      economicMiliar: number;
      weightedRateSum: number;
      maxUnits: number;
      productFreq: Map<string, number>;
      potential: HilirisasiTableRow['developmentPotential'];
    }
  >();

  for (const r of records) {
    const key = `${r.regionCode}__${r.commodityId}`;
    let entry = grouped.get(key);
    if (!entry) {
      entry = {
        regionCode: r.regionCode,
        regionName: r.regionName,
        commodityId: r.commodityId,
        commodityName: r.commodityName,
        category: r.category,
        rawTon: 0,
        processedTon: 0,
        economicMiliar: 0,
        weightedRateSum: 0,
        maxUnits: 0,
        productFreq: new Map(),
        potential: r.developmentPotential,
      };
      grouped.set(key, entry);
    }

    entry.rawTon += r.rawProductionTon;
    entry.processedTon += r.processedVolumeTon;
    entry.economicMiliar += r.economicValueMiliar;
    entry.weightedRateSum += r.rawProductionTon * r.hilirisasiRatePct;
    if (r.processingUnits > entry.maxUnits) entry.maxUnits = r.processingUnits;
    entry.productFreq.set(
      r.processedProduct,
      (entry.productFreq.get(r.processedProduct) ?? 0) + r.processedVolumeTon
    );
  }

  const result: HilirisasiTableRow[] = [];
  for (const [key, item] of grouped.entries()) {
    let dominantProduct = '';
    let maxProd = -1;
    for (const [prod, vol] of item.productFreq.entries()) {
      if (vol > maxProd) {
        maxProd = vol;
        dominantProduct = prod;
      }
    }

    result.push({
      key,
      regionCode: item.regionCode,
      regionName: item.regionName,
      commodityId: item.commodityId,
      commodityName: item.commodityName,
      category: item.category,
      rawProductionTon: item.rawTon,
      processedProduct: dominantProduct,
      processedVolumeTon: item.processedTon,
      processingUnits: item.maxUnits,
      economicValueMiliar: Number(item.economicMiliar.toFixed(1)),
      hilirisasiRatePct:
        item.rawTon > 0 ? Number((item.weightedRateSum / item.rawTon).toFixed(1)) : 0,
      developmentPotential: item.potential,
    });
  }

  return result.sort((a, b) => b.economicValueMiliar - a.economicValueMiliar);
}

export function getFilteredIndustries(
  filters: DashboardFilters,
  dataset?: CmsDataset
): ProcessingIndustryUnit[] {
  return resolveIndustries(dataset).filter((ind) => {
    if (filters.regionCode !== 'all' && ind.regionCode !== filters.regionCode) return false;
    if (filters.commodityId !== 'all' && ind.commodityId !== filters.commodityId) return false;
    if (filters.processedProduct !== 'all' && ind.processedProduct !== filters.processedProduct)
      return false;
    return true;
  });
}
