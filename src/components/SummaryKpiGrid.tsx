import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  Factory,
  Layers,
  PackageCheck,
  Percent,
  Scale,
  ShoppingBasket,
  Wheat,
} from 'lucide-react';
import type { DashboardSummary } from '@/types/hilirisasi';
import { formatCurrencyMiliar, formatNumber, formatPercent } from '@/lib/utils';
import { Card } from '@/components/ui/card';

interface MonthlyTrendPoint {
  label: string;
  economicMiliar: number;
  rawTon: number;
  processedTon: number;
}

interface SummaryKpiGridProps {
  summary: DashboardSummary;
  year: number;
  monthlyTrend?: MonthlyTrendPoint[];
}

function MiniSparkline({ values }: { values: number[] }) {
  if (!values.length) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(1, max - min);
  const width = 180;
  const height = 46;

  const points = values.map((v, i) => {
    const x = values.length === 1 ? width / 2 : (i / (values.length - 1)) * width;
    const y = height - 6 - ((v - min) / range) * (height - 14);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const areaPath = `M 0,${height} L ${points.join(' L ')} L ${width},${height} Z`;
  const linePath = `M ${points.join(' L ')}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-12 w-40 shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="kpi-spark-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#34D399" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#34D399" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill="url(#kpi-spark-fill)" />
      <path
        d={linePath}
        fill="none"
        stroke="#34D399"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SummaryKpiGrid({ summary, year, monthlyTrend = [] }: SummaryKpiGridProps) {
  const isSurplus = summary.netSurplusDeficitTon >= 0;
  const sparkValues = monthlyTrend.map((m) => m.economicMiliar);

  const secondaryCards = [
    {
      label: 'Total Komoditas Pangan',
      value: `${summary.totalCommodities} Komoditas`,
      subtext: 'Padi, palawija, hortikultura & buah',
      growthLabel: 'Cakupan PoC Aktif',
      positive: true,
      icon: Wheat,
    },
    {
      label: 'Total Produksi Pangan',
      value: `${formatNumber(summary.totalRawProductionTon)} ton`,
      subtext: `Bahan baku segar tahun ${year}`,
      growthLabel: `${summary.growth.rawProductionPct >= 0 ? '+' : ''}${formatPercent(summary.growth.rawProductionPct)} vs ${year === 2024 ? 'baseline' : year - 1}`,
      positive: summary.growth.rawProductionPct >= 0,
      icon: Layers,
    },
    {
      label: 'Produksi Hasil Olahan',
      value: `${formatNumber(summary.totalProcessedProductionTon)} ton`,
      subtext: 'Produk pangan bernilai tambah',
      growthLabel: `${summary.growth.processedProductionPct >= 0 ? '+' : ''}${formatPercent(summary.growth.processedProductionPct)} vs ${year === 2024 ? 'baseline' : year - 1}`,
      positive: summary.growth.processedProductionPct >= 0,
      icon: PackageCheck,
    },
    {
      label: 'Total Kebutuhan Pangan',
      value: `${formatNumber(summary.totalFoodDemandTon)} ton`,
      subtext: 'Konsumsi rumah tangga & industri',
      growthLabel: `${summary.growth.demandPct >= 0 ? '+' : ''}${formatPercent(summary.growth.demandPct)} kebutuhan`,
      positive: true,
      icon: ShoppingBasket,
    },
    {
      label: 'Surplus & Defisit Pangan',
      value: `${isSurplus ? '+' : ''}${formatNumber(summary.netSurplusDeficitTon)} ton`,
      subtext: `${summary.surplusRegionsCount} wilayah surplus · ${summary.deficitRegionsCount} wilayah defisit`,
      growthLabel: isSurplus ? 'Neraca Surplus' : 'Neraca Defisit',
      positive: isSurplus,
      icon: Scale,
    },
    {
      label: 'Industri Pengolahan Pangan',
      value: `${formatNumber(summary.totalProcessingUnits)} unit`,
      subtext: 'RMU, pabrik tepung, & sentra IKM',
      growthLabel: `${summary.growth.processingUnitsPct >= 0 ? '+' : ''}${formatPercent(summary.growth.processingUnitsPct)} ekspansi unit`,
      positive: summary.growth.processingUnitsPct >= 0,
      icon: Factory,
    },
  ];

  return (
    <section aria-label="Ringkasan Indikator Utama" className="space-y-4">
      {/* Top Tier: 2 Asymmetric Executive Spotlight Panels */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Hero Card 1: Nilai Ekonomi Hilirisasi */}
        <div className="lg:col-span-7 relative overflow-hidden rounded-2xl border border-[#143454] bg-gradient-to-br from-[#0A1F38] via-[#0F2942] to-[#0D324D] p-6 text-white">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-300">
                <Banknote className="h-4 w-4" aria-hidden="true" />
                <span>Estimasi Nilai Ekonomi Hilirisasi · Tahun {year}</span>
              </div>
              <div className="font-display font-mono-num text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {formatCurrencyMiliar(summary.estimatedEconomicValueMiliar)}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  +{formatPercent(summary.growth.economicValuePct)} YoY
                </span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span>Akumulasi nilai tambah produk olahan & komersialisasi hulu</span>
              </div>
            </div>

            {sparkValues.length > 0 && (
              <div className="flex flex-col items-end">
                <MiniSparkline values={sparkValues} />
                <span className="mt-1 text-[10px] text-slate-400">
                  Tren bulanan Jan–Des {year}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Hero Card 2: Persentase Tingkat Hilirisasi Pangan */}
        <Card className="lg:col-span-5 flex flex-col justify-between p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <Percent className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>Persentase Tingkat Hilirisasi Pangan</span>
              </div>
              <div className="mt-2 font-display font-mono-num text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                {formatPercent(summary.hilirisasiRatePct)}
              </div>
            </div>

            <div className="text-right">
              <div className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                +{formatNumber(summary.growth.hilirisasiRateDeltaPct, 1)} poin %
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                vs periode sebelumnya
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0F2942] to-emerald-500 dark:from-sky-500 dark:to-emerald-400 transition-all duration-300"
                style={{ width: `${Math.min(100, summary.hilirisasiRatePct)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>Terserap Industri Pengolahan ({formatPercent(summary.hilirisasiRatePct)})</span>
              <span>Segar ({formatPercent(Math.max(0, 100 - summary.hilirisasiRatePct))})</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Bottom Tier: 6 Architectural Bento Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {secondaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card
              key={card.label}
              className="flex flex-col justify-between p-4.5 hover:border-slate-300 dark:hover:border-slate-700"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-tight">
                    {card.label}
                  </span>
                  <Icon
                    className="h-4 w-4 shrink-0 text-[#0F2942]/70 dark:text-emerald-400/80"
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-2.5 font-mono-num text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {card.value}
                </div>
                <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                  {card.subtext}
                </div>
              </div>

              <div className="mt-3 flex items-center gap-1 border-t border-slate-100 pt-2.5 text-[11px] font-semibold dark:border-slate-800/80">
                {card.positive ? (
                  <ArrowUpRight className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400 shrink-0" aria-hidden="true" />
                )}
                <span
                  className={
                    card.positive
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-rose-700 dark:text-rose-400'
                  }
                >
                  {card.growthLabel}
                </span>
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
