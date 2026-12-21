import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus, RefreshCw } from 'lucide-react';
import {
  ALL_PRICE_LEVELS,
  PRICE_LEVEL_LABELS,
  PRICE_LEVEL_SHORT_LABELS,
  type MarketPriceItem,
  type MarketPricesPayload,
  type PriceLevelId,
} from '@/types/marketPrices';
import { formatNumber } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface MarketPricesWidgetProps {
  marketPrices: MarketPricesPayload | null;
  isServerMode: boolean;
  canSync: boolean;
  isSyncing: boolean;
  onSync?: () => Promise<void> | void;
  syncFeedback?: string | null;
}

function formatRupiah(value: number): string {
  return `Rp ${Math.round(value).toLocaleString('id-ID')}`;
}

function formatPerTonMillion(valuePerKg: number): string {
  const jutaPerTon = valuePerKg / 1000;
  return `Rp ${formatNumber(jutaPerTon, 2)} jt/ton`;
}

function PriceItemCard({ item }: { item: MarketPriceItem }) {
  const isUnavailable = item.status === 'unavailable';
  const isNew = item.status === 'newly_reported';

  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200/85 bg-white/90 p-3.5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-[#0D1827]/90 dark:hover:border-slate-700">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100" title={item.name}>
            {item.name}
          </div>
          <div className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">
            {item.sectorGroup === 'pangan'
              ? 'Sektor Pangan'
              : item.sectorGroup === 'peternakan'
              ? 'Sektor Peternakan'
              : 'Komoditas Strategis'}
          </div>
        </div>
      </div>

      <div className="mt-3">
        {isUnavailable ? (
          <div className="text-xs font-medium text-slate-400 dark:text-slate-500">
            Belum tersedia
          </div>
        ) : (
          <>
            <div className="font-mono-num text-[17px] font-bold tracking-tight text-[#0B1E30] dark:text-white">
              {formatRupiah(item.today)}
              <span className="ml-1 text-[10.5px] font-medium text-slate-500 dark:text-slate-400">
                /{item.unit.replace(/^Rp\//i, '')}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between gap-2">
              <span className="font-mono-num text-[10.5px] text-slate-500 dark:text-slate-400">
                {formatPerTonMillion(item.today)}
              </span>

              {isNew ? (
                <span className="text-[10.5px] font-medium text-sky-700 dark:text-sky-400 whitespace-nowrap">
                  Baru dilaporkan
                </span>
              ) : item.gapChange === 'up' ? (
                <span className="inline-flex items-center gap-0.5 font-mono-num text-[10.5px] font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap">
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  +{formatNumber(Math.abs(item.gapPercentage), 2)}%
                </span>
              ) : item.gapChange === 'down' ? (
                <span className="inline-flex items-center gap-0.5 font-mono-num text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                  <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
                  -{formatNumber(Math.abs(item.gapPercentage), 2)}%
                </span>
              ) : (
                <span className="inline-flex items-center gap-0.5 text-[10.5px] font-medium text-slate-400 whitespace-nowrap">
                  <Minus className="h-3 w-3" aria-hidden="true" />
                  Tetap
                </span>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function MarketPricesWidget({
  marketPrices,
  isServerMode,
  canSync,
  isSyncing,
  onSync,
  syncFeedback,
}: MarketPricesWidgetProps) {
  const [selectedLevel, setSelectedLevel] = useState<PriceLevelId>(1);
  const [sectorFilter, setSectorFilter] = useState<'pangan' | 'all'>('pangan');

  const items = marketPrices?.levels[selectedLevel] ?? [];
  const meta = marketPrices?.syncMeta[selectedLevel];
  const filteredItems =
    sectorFilter === 'pangan'
      ? items.filter((item) => item.sectorGroup === 'pangan')
      : items;

  const activeCount = filteredItems.filter((i) => i.status !== 'unavailable').length;

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <CardTitle>
            Harga Pangan Provinsi Banten — {PRICE_LEVEL_LABELS[selectedLevel]}
          </CardTitle>
          <CardDescription className="mt-1">
            Sumber: Panel Harga Bapanas
            {meta?.sourceDateLabel ? ` · Data ${meta.sourceDateLabel}` : ''}
            {meta?.lastStatus === 'snapshot' ? ' · Snapshot cadangan' : ''}
            {meta?.lastStatus === 'fallback' ? ' · Cache terakhir' : ''}
            {activeCount > 0 ? ` · ${activeCount}/${filteredItems.length} komoditas terlaporkan` : ''}
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Segmented Level Switcher: Produsen | Grosir | Konsumen */}
          <div className="inline-flex items-center rounded-lg border border-slate-200/90 bg-slate-50/90 p-0.5 dark:border-slate-800 dark:bg-slate-900/70">
            {ALL_PRICE_LEVELS.map((levelId) => {
              const isActive = selectedLevel === levelId;
              return (
                <button
                  key={levelId}
                  type="button"
                  onClick={() => setSelectedLevel(levelId)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[#0F2942] text-white dark:bg-[#0B6E52]'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {PRICE_LEVEL_SHORT_LABELS[levelId]}
                </button>
              );
            })}
          </div>

          {/* Sector Filter */}
          <button
            type="button"
            onClick={() => setSectorFilter((prev) => (prev === 'pangan' ? 'all' : 'pangan'))}
            className="inline-flex h-8 items-center rounded-lg border border-slate-200/90 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
          >
            {sectorFilter === 'pangan' ? 'Tampilkan Semua' : 'Hanya Pangan'}
          </button>

          {/* Manual Sync Trigger (RBAC + Server Mode only) */}
          {isServerMode && canSync && onSync && (
            <button
              type="button"
              onClick={() => void onSync()}
              disabled={isSyncing}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#0B6E52] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#095C44] disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isSyncing ? 'Menyinkronkan...' : 'Sinkronkan'}</span>
            </button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {syncFeedback && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
            {syncFeedback}
          </div>
        )}

        {filteredItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/30 dark:text-slate-400">
            {isServerMode
              ? `Data tingkat ${PRICE_LEVEL_LABELS[selectedLevel]} belum tersedia di cache database. Gunakan tombol Sinkronkan untuk menarik data terbaru dari Bapanas.`
              : `Data tingkat ${PRICE_LEVEL_LABELS[selectedLevel]} hanya tersedia saat terhubung ke backend PostgreSQL dan API Bapanas.`}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
            {filteredItems.map((item) => (
              <PriceItemCard key={`${item.levelHargaId}-${item.bapanasId}`} item={item} />
            ))}
          </div>
        )}

        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Keterangan: Perubahan harian ditampilkan netral dari sisi konsumen/inflasi pangan (↑ naik, ↓ turun). Nilai Rp 0 dari sumber ditampilkan sebagai <em>Belum tersedia</em>.
        </p>
      </CardContent>
    </Card>
  );
}
