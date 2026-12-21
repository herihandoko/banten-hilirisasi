import { ArrowUpRight } from 'lucide-react';
import type {
  CommodityMeta,
  DashboardFilters,
  DashboardSummary,
  HilirisasiTableRow,
  RegionCode,
  RegionMeta,
} from '@/types/hilirisasi';
import type { RegionSummaryStat } from '@/services/hilirisasiService';
import { SummaryKpiGrid } from '@/components/SummaryKpiGrid';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  CategoryShareDonutChart,
  CommodityComparisonBarChart,
  EconomicPotentialHorizontalBarChart,
  MonthlyProductionLineChart,
  RawVsProcessedStackedChart,
} from '@/components/charts/DashboardCharts';
import { SupplyChainDiagram } from '@/components/SupplyChainDiagram';
import { BantenMap } from '@/components/map/BantenMap';
import { HilirisasiDataTable } from '@/components/HilirisasiDataTable';
import { MarketPricesWidget } from '@/components/MarketPricesWidget';
import type { MarketPricesPayload } from '@/types/marketPrices';

interface OverviewViewProps {
  filters: DashboardFilters;
  summary: DashboardSummary;
  monthlyTrend: ReturnType<typeof import('@/services/hilirisasiService').getMonthlyTrendSeries>;
  commodityStats: ReturnType<typeof import('@/services/hilirisasiService').getCommodityComparisonSeries>;
  categoryStats: ReturnType<typeof import('@/services/hilirisasiService').getCategoryShareSeries>;
  regionStats: RegionSummaryStat[];
  tableRows: HilirisasiTableRow[];
  inspectedRegion: RegionCode | 'all';
  onSelectMapRegion: (code: RegionCode) => void;
  onToggleRegionFilter: (code: RegionCode) => void;
  onNavigateToMap?: () => void;
  isDark: boolean;
  commodities?: CommodityMeta[];
  regions?: RegionMeta[];
  marketPrices?: MarketPricesPayload | null;
  isServerMode?: boolean;
  canSyncMarketPrices?: boolean;
  isSyncingMarketPrices?: boolean;
  onSyncMarketPrices?: () => Promise<void> | void;
  marketSyncFeedback?: string | null;
}

export function OverviewView({
  filters,
  summary,
  monthlyTrend,
  commodityStats,
  categoryStats,
  regionStats,
  tableRows,
  inspectedRegion,
  onSelectMapRegion,
  onToggleRegionFilter,
  onNavigateToMap,
  isDark,
  commodities,
  regions,
  marketPrices = null,
  isServerMode = false,
  canSyncMarketPrices = false,
  isSyncingMarketPrices = false,
  onSyncMarketPrices,
  marketSyncFeedback = null,
}: OverviewViewProps) {
  return (
    <div className="space-y-6">
      <SummaryKpiGrid summary={summary} year={filters.year} monthlyTrend={monthlyTrend} />

      <MarketPricesWidget
        marketPrices={marketPrices}
        isServerMode={isServerMode}
        canSync={canSyncMarketPrices}
        isSyncing={isSyncingMarketPrices}
        onSync={onSyncMarketPrices}
        syncFeedback={marketSyncFeedback}
      />

      {/* Row 1: Tren Bulanan + Distribusi Jenis Pangan */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle>Tren Produksi Pangan Bulanan ({filters.year})</CardTitle>
            <CardDescription>
              Perbandingan volume bahan baku segar, hasil olahan industri, dan kebutuhan pangan bulanan (ton)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <MonthlyProductionLineChart data={monthlyTrend} isDark={isDark} height={300} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Proporsi Jenis Pangan</CardTitle>
            <CardDescription>
              Kontribusi volume produksi berdasarkan kelompok komoditas pangan
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryShareDonutChart data={categoryStats} isDark={isDark} height={300} />
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Peta Persebaran Interaktif */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
          <div className="min-w-0">
            <CardTitle>Persebaran Produksi</CardTitle>
            <CardDescription className="mt-1">
              Peta sebaran 8 kabupaten/kota Provinsi Banten — klik wilayah untuk melihat detail hilirisasi & neraca pangan
            </CardDescription>
          </div>
          {onNavigateToMap && (
            <button
              type="button"
              onClick={onNavigateToMap}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 hover:text-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950/40 whitespace-nowrap cursor-pointer"
            >
              <span>Lihat peta</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </CardHeader>
        <CardContent>
          <BantenMap
            regionStats={regionStats}
            selectedRegion={filters.regionCode !== 'all' ? filters.regionCode : inspectedRegion}
            onSelectRegion={onSelectMapRegion}
            onApplyRegionFilter={onToggleRegionFilter}
            isDark={isDark}
            height={390}
            regions={regions}
          />
        </CardContent>
      </Card>

      {/* Row 3: Bar Chart Komoditas + Stacked Bahan Baku vs Hasil Olahan */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Perbandingan Produksi Berdasarkan Komoditas</CardTitle>
            <CardDescription>
              Volume produksi bahan baku vs hasil olahan pada sembilan komoditas prioritas (ton)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CommodityComparisonBarChart data={commodityStats} isDark={isDark} height={300} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Komposisi Bahan Baku & Hasil Olahan</CardTitle>
            <CardDescription>
              Proporsi komoditas yang telah masuk rantai pengolahan dibanding bahan baku segar
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RawVsProcessedStackedChart data={commodityStats} isDark={isDark} height={300} />
          </CardContent>
        </Card>
      </div>

      {/* Row 4: Potensi Nilai Ekonomi + Supply Chain Diagram */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Potensi Nilai Ekonomi Hilirisasi</CardTitle>
            <CardDescription>
              Estimasi nilai tambah ekonomi per komoditas pangan (Rp Miliar)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <EconomicPotentialHorizontalBarChart data={commodityStats} isDark={isDark} height={310} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Diagram Rantai Pasok Hilirisasi Pangan</CardTitle>
            <CardDescription>
              Alur nilai tambah dari hulu pertanian, industri pengolahan, logistik distribusi hingga pemasaran akhir
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SupplyChainDiagram
              summary={summary}
              activeCommodityId={filters.commodityId}
              commodities={commodities}
            />
          </CardContent>
        </Card>
      </div>

      {/* Row 5: Detail Data Table */}
      <HilirisasiDataTable rows={tableRows} />
    </div>
  );
}
