import { COMMODITIES } from '@/data/mockHilirisasiData';
import type { CommodityMeta, DashboardFilters, DashboardSummary, HilirisasiTableRow } from '@/types/hilirisasi';
import { formatCurrencyMiliar, formatNumber, formatPercent } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  EconomicPotentialHorizontalBarChart,
  RawVsProcessedStackedChart,
} from '@/components/charts/DashboardCharts';
import { SupplyChainDiagram } from '@/components/SupplyChainDiagram';
import { HilirisasiDataTable } from '@/components/HilirisasiDataTable';
import { ValueChainPricePanel } from '@/components/ValueChainPricePanel';
import type { MarketPricesPayload } from '@/types/marketPrices';

interface HilirisasiViewProps {
  filters: DashboardFilters;
  summary: DashboardSummary;
  commodityStats: ReturnType<typeof import('@/services/hilirisasiService').getCommodityComparisonSeries>;
  tableRows: HilirisasiTableRow[];
  isDark: boolean;
  commodities?: CommodityMeta[];
  marketPrices?: MarketPricesPayload | null;
}

export function HilirisasiView({
  filters,
  summary,
  commodityStats,
  tableRows,
  isDark,
  commodities = COMMODITIES,
  marketPrices = null,
}: HilirisasiViewProps) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Tingkat Hilirisasi Rata-rata
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {formatPercent(summary.hilirisasiRatePct)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            +{formatNumber(summary.growth.hilirisasiRateDeltaPct, 1)} poin % dibanding tahun lalu
          </div>
        </Card>
        <Card className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Volume Hasil Olahan
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {formatNumber(summary.totalProcessedProductionTon)} ton
          </div>
          <div className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
            +{summary.growth.processedProductionPct}% pertumbuhan output olahan
          </div>
        </Card>
        <Card className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Nilai Ekonomi Hilirisasi
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {formatCurrencyMiliar(summary.estimatedEconomicValueMiliar)}
          </div>
          <div className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
            +{summary.growth.economicValuePct}% peningkatan nilai tambah
          </div>
        </Card>
        <Card className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Peluang Ekspansi Hulu–Hilir
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-[#0F2942] dark:text-sky-400">
            {formatPercent(Math.max(0, 100 - summary.hilirisasiRatePct))}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Porsi bahan baku masih dipasarkan segar
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Rantai Nilai & Alur Transformasi Hilirisasi</CardTitle>
          <CardDescription>
            Simulasi nilai tambah ekonomi dari bahan baku pertanian hingga produk konsumen akhir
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

      <ValueChainPricePanel marketPrices={marketPrices} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Serapan Pengolahan vs Bahan Baku Segar</CardTitle>
            <CardDescription>
              Perbandingan volume komoditas yang telah diolah industri dengan bahan baku belum terolah
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RawVsProcessedStackedChart data={commodityStats} isDark={isDark} height={320} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Peringkat Nilai Ekonomi Hilirisasi</CardTitle>
            <CardDescription>
              Kontribusi nilai ekonomi produk olahan per komoditas (Rp Miliar)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <EconomicPotentialHorizontalBarChart data={commodityStats} isDark={isDark} height={320} />
          </CardContent>
        </Card>
      </div>

      {/* Ringkasan Jalur Konversi Produk */}
      <Card>
        <CardHeader>
          <CardTitle>Matriks Jalur Produk Olahan & Pengali Nilai Ekonomi</CardTitle>
          <CardDescription>
            Acuan arah investasi hilirisasi pangan Provinsi Banten per komoditas prioritas
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {commodities.map((c) => {
              const lastStage = c.valueChain[c.valueChain.length - 1];
              return (
                <div
                  key={c.id}
                  className="rounded-lg border border-slate-200 p-3.5 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {c.name}
                    </span>
                    <span className="font-mono-num text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      {lastStage.valueMultiplier.toFixed(1)}x Nilai Tambah
                    </span>
                  </div>
                  <div className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                    {c.valueChain.slice(0, 3).map((v) => v.product).join(' → ')}
                  </div>
                  <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                    {c.potentialNote}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <HilirisasiDataTable
        rows={tableRows}
        title="Rincian Realisasi Hilirisasi per Kabupaten/Kota & Komoditas"
      />
    </div>
  );
}
