import { useState } from 'react';
import { ArrowRight, CheckCircle2, Layers, TrendingUp } from 'lucide-react';
import { COMMODITIES } from '@/data/mockHilirisasiData';
import type { CommodityId, CommodityMeta } from '@/types/hilirisasi';
import { formatCurrencyMiliar, formatNumber, formatPercent } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface KomoditasViewProps {
  commodityStats: ReturnType<typeof import('@/services/hilirisasiService').getCommodityComparisonSeries>;
  activeCommodityId: CommodityId | 'all';
  onFilterByCommodity: (id: CommodityId | 'all') => void;
  commodities?: CommodityMeta[];
}

export function KomoditasView({
  commodityStats,
  activeCommodityId,
  onFilterByCommodity,
  commodities = COMMODITIES,
}: KomoditasViewProps) {
  const [selectedId, setSelectedId] = useState<CommodityId>(
    activeCommodityId === 'all' ? 'padi' : activeCommodityId
  );

  const focusedId = activeCommodityId === 'all' ? selectedId : activeCommodityId;
  const focusedMeta = commodities.find((c) => c.id === focusedId) ?? commodities[0];
  const focusedStat = commodityStats.find((s) => s.id === focusedId);

  return (
    <div className="space-y-6">
      {/* Focused Commodity Value Chain Spotlight */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Pohon Industri & Alur Hilirisasi Komoditas
            </div>
            <CardTitle className="mt-1 text-lg">
              {focusedMeta.name} — {focusedMeta.category}
            </CardTitle>
            <CardDescription className="mt-0.5">{focusedMeta.potentialNote}</CardDescription>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={activeCommodityId === focusedMeta.id ? 'emerald' : 'default'}
              onClick={() =>
                onFilterByCommodity(
                  activeCommodityId === focusedMeta.id ? 'all' : focusedMeta.id
                )
              }
            >
              {activeCommodityId === focusedMeta.id
                ? 'Tampilkan Semua Komoditas'
                : `Filter Global: ${focusedMeta.name}`}
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          {focusedStat && (
            <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50 sm:grid-cols-4">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Produksi Bahan Baku</div>
                <div className="mt-0.5 font-mono-num text-lg font-bold text-slate-900 dark:text-white">
                  {formatNumber(focusedStat.rawTon)} ton
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Volume Hasil Olahan</div>
                <div className="mt-0.5 font-mono-num text-lg font-bold text-emerald-600 dark:text-emerald-400">
                  {formatNumber(focusedStat.processedTon)} ton
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Estimasi Nilai Ekonomi</div>
                <div className="mt-0.5 font-mono-num text-lg font-bold text-slate-900 dark:text-white">
                  {formatCurrencyMiliar(focusedStat.economicMiliar)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Tingkat Hilirisasi</div>
                <div className="mt-0.5 font-mono-num text-lg font-bold text-[#0F2942] dark:text-sky-400">
                  {formatPercent(focusedStat.hilirisasiRatePct)}
                </div>
              </div>
            </div>
          )}

          {/* 4-Stage Transformation Flow */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
            {focusedMeta.valueChain.map((stage, idx) => (
              <div key={stage.stage} className="relative flex items-stretch">
                <div className="flex w-full flex-col justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <div>
                    <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                      {stage.stage}
                    </div>
                    <div className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
                      {stage.product}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {stage.description}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400">
                      Rendemen{' '}
                      <strong className="font-mono-num text-slate-800 dark:text-slate-200">
                        {stage.conversionRate}%
                      </strong>
                    </span>
                    <span className="font-mono-num font-semibold text-emerald-700 dark:text-emerald-400">
                      {stage.valueMultiplier.toFixed(1)}x Nilai
                    </span>
                  </div>
                </div>
                {idx < focusedMeta.valueChain.length - 1 && (
                  <div className="hidden md:flex items-center justify-center px-1 text-slate-300 dark:text-slate-700">
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Grid 9 Komoditas Pangan */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {commodities.map((item) => {
          const stat = commodityStats.find((s) => s.id === item.id);
          const isFocused = focusedMeta.id === item.id;

          return (
            <Card
              key={item.id}
              className={`flex flex-col justify-between transition-colors cursor-pointer ${
                isFocused
                  ? 'border-emerald-600 ring-1 ring-emerald-600/30 dark:border-emerald-500'
                  : 'hover:border-slate-300 dark:hover:border-slate-700'
              }`}
              onClick={() => setSelectedId(item.id)}
            >
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {item.category}
                    </div>
                    <CardTitle className="mt-0.5 text-base">{item.name}</CardTitle>
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      item.developmentPotential === 'Sangat Tinggi'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : item.developmentPotential === 'Tinggi'
                        ? 'text-[#0F2942] dark:text-sky-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    Potensi {item.developmentPotential}
                  </span>
                </div>
              </CardHeader>

              <CardContent className="space-y-3.5">
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-medium text-slate-800 dark:text-slate-200">Alur: </span>
                  {item.valueChain.slice(0, 3).map((v) => v.product).join(' → ')}
                </div>

                <div className="grid grid-cols-3 gap-2 border-y border-slate-100 py-2.5 dark:border-slate-800">
                  <div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Bahan Baku</div>
                    <div className="font-mono-num text-xs font-bold text-slate-900 dark:text-slate-100">
                      {stat ? formatNumber(stat.rawTon) : '0'} t
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Hasil Olahan</div>
                    <div className="font-mono-num text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      {stat ? formatNumber(stat.processedTon) : '0'} t
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Nilai Ekonomi</div>
                    <div className="font-mono-num text-xs font-bold text-slate-900 dark:text-slate-100">
                      {stat ? formatCurrencyMiliar(stat.economicMiliar) : 'Rp 0 M'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Layers className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    Hilirisasi {stat ? formatPercent(stat.hilirisasiRatePct) : '0%'}
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                    {isFocused ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Dipilih</span>
                      </>
                    ) : (
                      <>
                        <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Lihat Pohon Industri</span>
                      </>
                    )}
                  </span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
