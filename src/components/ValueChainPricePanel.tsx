import { ArrowRight } from 'lucide-react';
import {
  computeCrossLevelMargins,
  computePadiValueChain,
} from '@/services/bapanasNormalizer';
import type { MarketPricesPayload } from '@/types/marketPrices';
import { formatNumber } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface ValueChainPricePanelProps {
  marketPrices: MarketPricesPayload | null;
}

function formatRp(value: number | null): string {
  if (value === null || value <= 0) return '—';
  return `Rp ${Math.round(value).toLocaleString('id-ID')}`;
}

export function ValueChainPricePanel({ marketPrices }: ValueChainPricePanelProps) {
  const produsenItems = marketPrices?.levels[1] ?? [];
  const padiStages = computePadiValueChain(produsenItems);
  const marginRows = marketPrices ? computeCrossLevelMargins(marketPrices.levels) : [];

  const hasPadiData = padiStages.some((s) => s.pricePerKg > 0);
  const hasGrosirOrKonsumen =
    (marketPrices?.levels[2]?.length ?? 0) > 0 || (marketPrices?.levels[3]?.length ?? 0) > 0;
  const dateLabel = marketPrices?.syncMeta[1]?.sourceDateLabel;

  if (!hasPadiData && marginRows.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Rantai Harga Riil & Margin Distribusi (Bapanas Banten)</CardTitle>
        <CardDescription>
          Bukti nilai tambah pengolahan Padi → Beras serta perbandingan harga lintas level (Produsen, Grosir, Konsumen)
          {dateLabel ? ` · Data ${dateLabel}` : ''}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Padi -> GKG -> Beras Medium -> Beras Premium */}
        {hasPadiData && (
          <div>
            <div className="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400">
              Nilai Tambah Penggilingan Padi (Tingkat Produsen)
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
              {padiStages.map((stage, idx) => (
                <div
                  key={stage.canonicalKey}
                  className="relative flex flex-col justify-between rounded-xl border border-slate-200/85 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/45"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-semibold uppercase tracking-wide text-[#0B6E52] dark:text-emerald-400">
                      {stage.roleLabel}
                    </span>
                    {stage.multiplierVsGkp > 0 && (
                      <span className="font-mono-num text-[11px] font-bold text-[#0F2942] dark:text-emerald-300">
                        {formatNumber(stage.multiplierVsGkp, 2)}× GKP
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {stage.label}
                  </div>
                  <div className="mt-3 font-mono-num text-lg font-bold text-[#0B1E30] dark:text-white">
                    {stage.pricePerKg > 0 ? (
                      <>
                        {formatRp(stage.pricePerKg)}
                        <span className="ml-1 text-[10.5px] font-medium text-slate-500 dark:text-slate-400">
                          /kg
                        </span>
                      </>
                    ) : (
                      <span className="text-xs font-medium text-slate-400">Belum tersedia</span>
                    )}
                  </div>
                  {stage.pricePerKg > 0 && (
                    <div className="mt-0.5 font-mono-num text-[10.5px] text-slate-500 dark:text-slate-400">
                      Rp {formatNumber(stage.pricePerTonMillion, 2)} jt/ton
                    </div>
                  )}

                  {idx < padiStages.length - 1 && (
                    <ArrowRight
                      className="pointer-events-none absolute top-1/2 -right-3 z-10 hidden h-4 w-4 -translate-y-1/2 text-slate-400 md:block"
                      aria-hidden="true"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Cross-level Margin Table */}
        {marginRows.length > 0 && (
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400">
                Perbandingan Harga Produsen · Grosir · Konsumen
              </div>
              {!hasGrosirOrKonsumen && (
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Margin lintas level otomatis terhitung setelah data Grosir & Konsumen disinkronkan dari server.
                </span>
              )}
            </div>
            <div className="overflow-hidden rounded-xl border border-slate-200/85 dark:border-slate-800">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Komoditas</TableHead>
                    <TableHead className="text-right">Produsen</TableHead>
                    <TableHead className="text-right">Grosir</TableHead>
                    <TableHead className="text-right">Konsumen</TableHead>
                    <TableHead className="text-right">Selisih Margin</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {marginRows.map((row) => (
                    <TableRow key={row.canonicalKey}>
                      <TableCell className="font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap">
                        {row.displayName}
                      </TableCell>
                      <TableCell className="text-right font-mono-num text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {formatRp(row.produsenPrice)}
                      </TableCell>
                      <TableCell className="text-right font-mono-num text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {formatRp(row.grosirPrice)}
                      </TableCell>
                      <TableCell className="text-right font-mono-num text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {formatRp(row.konsumenPrice)}
                      </TableCell>
                      <TableCell className="text-right font-mono-num text-xs whitespace-nowrap">
                        {row.totalSpreadRp !== null && row.totalSpreadPct !== null ? (
                          <span className="font-semibold text-[#0B6E52] dark:text-emerald-400">
                            {row.totalSpreadRp >= 0 ? '+' : ''}
                            {formatRp(row.totalSpreadRp)} ({row.totalSpreadPct >= 0 ? '+' : ''}
                            {formatNumber(row.totalSpreadPct, 1)}%)
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
