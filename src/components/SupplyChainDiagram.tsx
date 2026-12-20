import { useState } from 'react';
import { ArrowRight, Factory, Sprout, Store, Truck } from 'lucide-react';
import { COMMODITIES } from '@/data/mockHilirisasiData';
import type { CommodityId, CommodityMeta, DashboardSummary } from '@/types/hilirisasi';
import { formatCurrencyMiliar, formatNumber, formatPercent } from '@/lib/utils';

interface SupplyChainDiagramProps {
  summary: DashboardSummary;
  activeCommodityId: CommodityId | 'all';
  commodities?: CommodityMeta[];
}

export function SupplyChainDiagram({
  summary,
  activeCommodityId,
  commodities = COMMODITIES,
}: SupplyChainDiagramProps) {
  const [selectedChainId, setSelectedChainId] = useState<CommodityId>(
    activeCommodityId === 'all' ? 'padi' : activeCommodityId
  );

  const effectiveId = activeCommodityId === 'all' ? selectedChainId : activeCommodityId;
  const commodity = commodities.find((c) => c.id === effectiveId) ?? commodities[0];

  const stages = [
    {
      step: '01',
      title: 'Produksi Hulu',
      subtitle: 'Petani & Gapoktan Sentra',
      metric: `${formatNumber(summary.totalRawProductionTon)} ton`,
      meta: `${summary.totalCommodities} komoditas terpantau`,
      icon: Sprout,
      stageDetail: commodity.valueChain[0],
      isEmerald: true,
    },
    {
      step: '02',
      title: 'Pengolahan',
      subtitle: 'RMU & Sentra IKM',
      metric: `${formatNumber(summary.totalProcessedProductionTon)} ton`,
      meta: `${formatNumber(summary.totalProcessingUnits)} unit · ${formatPercent(summary.hilirisasiRatePct)} terolah`,
      icon: Factory,
      stageDetail: commodity.valueChain[1],
      isEmerald: false,
    },
    {
      step: '03',
      title: 'Distribusi',
      subtitle: 'Gudang & Logistik Banten',
      metric:
        summary.netSurplusDeficitTon >= 0
          ? `+${formatNumber(summary.netSurplusDeficitTon)} ton`
          : `${formatNumber(summary.netSurplusDeficitTon)} ton`,
      meta: `${summary.surplusRegionsCount} surplus · ${summary.deficitRegionsCount} defisit`,
      icon: Truck,
      stageDetail: commodity.valueChain[2],
      isEmerald: false,
    },
    {
      step: '04',
      title: 'Pemasaran',
      subtitle: 'Ritel Modern & Ekspor',
      metric: formatCurrencyMiliar(summary.estimatedEconomicValueMiliar),
      meta: `${commodity.valueChain[3].valueMultiplier.toFixed(1)}x nilai bahan mentah`,
      icon: Store,
      stageDetail: commodity.valueChain[3],
      isEmerald: true,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Simulasi rantai nilai:{' '}
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {commodity.name}
          </span>
        </div>

        {activeCommodityId === 'all' && (
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
            {(['padi', 'jagung', 'singkong', 'kelapa', 'pisang'] as CommodityId[]).map((cid) => {
              const item = commodities.find((c) => c.id === cid);
              if (!item) return null;
              const active = effectiveId === cid;
              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => setSelectedChainId(cid)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#0F2942] text-white dark:bg-emerald-600'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {item.name.split('/')[0]}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        {stages.map((st, idx) => {
          const Icon = st.icon;
          return (
            <div key={st.step} className="relative flex items-stretch">
              <div className="group flex w-full flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 transition-transform duration-150 hover:-translate-y-0.5 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/40 dark:hover:border-slate-700">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                      Tahap {st.step}
                    </span>
                    <div
                      className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                        st.isEmerald
                          ? 'bg-emerald-100/80 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400'
                          : 'bg-slate-200/70 text-[#0F2942] dark:bg-slate-800 dark:text-sky-400'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                  </div>
                  <h4 className="mt-2 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {st.title}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{st.subtitle}</p>
                </div>

                <div className="my-3 border-t border-slate-200/70 pt-3 dark:border-slate-800">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {st.stageDetail.product}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                    {st.stageDetail.description}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                    <span>Rendemen Tahap</span>
                    <span className="font-mono-num font-semibold text-slate-700 dark:text-slate-300">
                      {st.stageDetail.conversionRate}%
                    </span>
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full ${
                        st.isEmerald ? 'bg-emerald-500' : 'bg-[#0F2942] dark:bg-sky-400'
                      }`}
                      style={{ width: `${st.stageDetail.conversionRate}%` }}
                    />
                  </div>
                  <div
                    className={`pt-1 font-mono-num text-sm font-bold ${
                      st.isEmerald
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-[#0F2942] dark:text-sky-400'
                    }`}
                  >
                    {st.metric}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{st.meta}</div>
                </div>
              </div>

              {idx < stages.length - 1 && (
                <div className="hidden xl:flex items-center justify-center px-0.5 text-slate-300 dark:text-slate-700">
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
