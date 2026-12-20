import { useMemo } from 'react';
import type { EChartsOption } from 'echarts';
import type { DashboardFilters, DashboardSummary } from '@/types/hilirisasi';
import type { RegionSummaryStat } from '@/services/hilirisasiService';
import { formatNumber } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  CategoryShareDonutChart,
  CommodityComparisonBarChart,
  MonthlyProductionLineChart,
} from '@/components/charts/DashboardCharts';
import { EChartBox } from '@/components/charts/EChartBox';

interface ProduksiViewProps {
  filters: DashboardFilters;
  summary: DashboardSummary;
  monthlyTrend: ReturnType<typeof import('@/services/hilirisasiService').getMonthlyTrendSeries>;
  commodityStats: ReturnType<typeof import('@/services/hilirisasiService').getCommodityComparisonSeries>;
  categoryStats: ReturnType<typeof import('@/services/hilirisasiService').getCategoryShareSeries>;
  regionStats: RegionSummaryStat[];
  isDark: boolean;
}

export function ProduksiView({
  filters,
  summary,
  monthlyTrend,
  commodityStats,
  categoryStats,
  regionStats,
  isDark,
}: ProduksiViewProps) {
  const balanceOption = useMemo<EChartsOption>(() => {
    const sorted = [...regionStats].sort((a, b) => b.surplusDeficitTon - a.surplusDeficitTon);
    const axisColor = isDark ? '#94A3B8' : '#64748B';
    const splitLine = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.07)';

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: unknown) => {
          const items = Array.isArray(params) ? params : [];
          if (!items.length) return '';
          const idx = (items[0] as { dataIndex: number }).dataIndex;
          const reg = sorted[idx];
          if (!reg) return '';
          const isSurplus = reg.surplusDeficitTon >= 0;
          return `
            <div style="font-weight:600;margin-bottom:4px;">${reg.name}</div>
            <div>Produksi: <strong style="font-family:'IBM Plex Mono',monospace;">${formatNumber(reg.rawTon)} ton</strong></div>
            <div>Kebutuhan: <strong style="font-family:'IBM Plex Mono',monospace;">${formatNumber(reg.demandTon)} ton</strong></div>
            <div style="margin-top:4px;">Neraca: <strong style="font-family:'IBM Plex Mono',monospace;color:${
              isSurplus ? '#34D399' : '#FB7185'
            };">${isSurplus ? '+' : ''}${formatNumber(reg.surplusDeficitTon)} ton</strong></div>
          `;
        },
      },
      grid: { top: 18, left: 12, right: 16, bottom: 12, containLabel: true },
      xAxis: {
        type: 'category',
        data: sorted.map((s) => s.shortName),
        axisLine: { lineStyle: { color: splitLine } },
        axisLabel: { color: axisColor, fontSize: 11, rotate: 18 },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: splitLine, type: 'dashed' } },
        axisLabel: {
          color: axisColor,
          fontSize: 11,
          formatter: (val: number) => `${formatNumber(val / 1000, 0)} rb`,
        },
      },
      series: [
        {
          name: 'Surplus / Defisit (Ton)',
          type: 'bar',
          barMaxWidth: 32,
          data: sorted.map((s) => ({
            value: s.surplusDeficitTon,
            itemStyle: {
              color: s.surplusDeficitTon >= 0 ? '#059669' : '#E11D48',
              borderRadius: s.surplusDeficitTon >= 0 ? [4, 4, 0, 0] : [0, 0, 4, 4],
            },
          })),
        },
      ],
    };
  }, [regionStats, isDark]);

  return (
    <div className="space-y-6">
      {/* Top 4 Production Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Produksi Bahan Baku
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {formatNumber(summary.totalRawProductionTon)} ton
          </div>
          <div className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
            +{summary.growth.rawProductionPct}% YoY
          </div>
        </Card>
        <Card className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Kebutuhan Pangan
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {formatNumber(summary.totalFoodDemandTon)} ton
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Konsumsi regional & bahan baku industri
          </div>
        </Card>
        <Card className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Neraca Pangan Agregat
          </div>
          <div
            className={`mt-2 font-mono-num text-2xl font-bold ${
              summary.netSurplusDeficitTon >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {summary.netSurplusDeficitTon >= 0 ? '+' : ''}
            {formatNumber(summary.netSurplusDeficitTon)} ton
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {summary.surplusRegionsCount} kab/kota surplus · {summary.deficitRegionsCount} defisit
          </div>
        </Card>
        <Card className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Rasio Pemenuhan Mandiri
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-[#0F2942] dark:text-sky-400">
            {summary.totalFoodDemandTon > 0
              ? `${formatNumber((summary.totalRawProductionTon / summary.totalFoodDemandTon) * 100, 1)}%`
              : '0%'}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Ketersediaan terhadap total kebutuhan
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle>Dinamika Musiman Produksi vs Kebutuhan ({filters.year})</CardTitle>
            <CardDescription>
              Pemantauan puncak masa panen dan kebutuhan pangan bulanan untuk perencanaan cadangan pangan
            </CardDescription>
          </CardHeader>
          <CardContent>
            <MonthlyProductionLineChart data={monthlyTrend} isDark={isDark} height={320} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Struktur Kelompok Pangan</CardTitle>
            <CardDescription>Distribusi produksi menurut kategori komoditas</CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryShareDonutChart data={categoryStats} isDark={isDark} height={320} />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Neraca Surplus & Defisit per Kabupaten/Kota</CardTitle>
            <CardDescription>
              Selisih produksi hulu dan kebutuhan konsumsi wilayah (ton) sebagai dasar distribusi antar-daerah
            </CardDescription>
          </CardHeader>
          <CardContent>
            <EChartBox option={balanceOption} isDark={isDark} height={320} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Produksi per Komoditas Unggulan</CardTitle>
            <CardDescription>Perbandingan kapasitas hulu dan serapan produk olahan</CardDescription>
          </CardHeader>
          <CardContent>
            <CommodityComparisonBarChart data={commodityStats} isDark={isDark} height={320} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
