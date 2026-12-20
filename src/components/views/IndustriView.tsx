import { useMemo, useState } from 'react';
import { Factory, Search, Users, Gauge } from 'lucide-react';
import type { ProcessingIndustryUnit } from '@/types/hilirisasi';
import type { RegionSummaryStat } from '@/services/hilirisasiService';
import { formatNumber, formatPercent } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface IndustriViewProps {
  industries: ProcessingIndustryUnit[];
  regionStats: RegionSummaryStat[];
  totalUnitsAll: number;
}

export function IndustriView({
  industries,
  regionStats,
  totalUnitsAll,
}: IndustriViewProps) {
  const [scaleFilter, setScaleFilter] = useState<'Semua' | 'Besar' | 'Menengah' | 'IKM / Sentra'>('Semua');
  const [search, setSearch] = useState('');

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return industries.filter((ind) => {
      if (scaleFilter !== 'Semua' && ind.scale !== scaleFilter) return false;
      if (
        q &&
        !ind.name.toLowerCase().includes(q) &&
        !ind.regionName.toLowerCase().includes(q) &&
        !ind.processedProduct.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [industries, scaleFilter, search]);

  const totalCapacity = industries.reduce((s, i) => s + i.annualCapacityTon, 0);
  const totalWorkforce = industries.reduce((s, i) => s + i.workforce, 0);
  const avgUtil =
    industries.length > 0
      ? industries.reduce((s, i) => s + i.utilizationPct, 0) / industries.length
      : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total Unit Pengolahan (IKM & Pabrik)</span>
            <Factory className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {formatNumber(totalUnitsAll)} unit
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Termasuk RMU, sentra tepung & UMKM olahan
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Kapasitas Klaster Terpantau</span>
            <Gauge className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {formatNumber(totalCapacity)} ton/thn
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Dari {industries.length} sentra industri utama terverifikasi
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Rata-rata Utilisasi Mesin</span>
            <Gauge className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-[#0F2942] dark:text-sky-400">
            {formatPercent(avgUtil)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Peluang peningkatan shift & pasokan hulu
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Serapan Tenaga Kerja Inti</span>
            <Users className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {formatNumber(totalWorkforce)} orang
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Pada klaster pengolahan sampel
          </div>
        </Card>
      </div>

      {/* Distribusi Unit Pengolahan per Wilayah */}
      <Card>
        <CardHeader>
          <CardTitle>Sebaran Unit Pengolahan Pangan di 8 Kabupaten/Kota</CardTitle>
          <CardDescription>
            Perbandingan jumlah fasilitas pengolahan dan kapasitas serapan komoditas antar wilayah
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {regionStats.map((reg) => (
              <div
                key={reg.code}
                className="rounded-lg border border-slate-200 p-3.5 dark:border-slate-800"
              >
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {reg.name}
                </div>
                <div className="mt-1.5 flex items-baseline justify-between">
                  <span className="font-mono-num text-lg font-bold text-[#0F2942] dark:text-sky-400">
                    {formatNumber(reg.processingUnits)} unit
                  </span>
                  <span className="font-mono-num text-xs text-emerald-700 dark:text-emerald-400">
                    {formatPercent(reg.hilirisasiRatePct)} terolah
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-emerald-600"
                    style={{ width: `${Math.min(100, reg.hilirisasiRatePct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Direktori Industri Pengolahan */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Direktori Industri & Sentra Pengolahan Pangan Utama</CardTitle>
            <CardDescription>
              Profil unit pengolahan representatif berskala besar, menengah, dan sentra IKM di Banten
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
              {(['Semua', 'Besar', 'Menengah', 'IKM / Sentra'] as const).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => setScaleFilter(sc)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    scaleFilter === sc
                      ? 'bg-[#0F2942] text-white dark:bg-emerald-600'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {sc}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-56">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari industri / produk..."
                className="h-9 pl-8 text-xs"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="px-0 pb-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Industri / Sentra</TableHead>
                <TableHead>Kabupaten / Kota</TableHead>
                <TableHead>Komoditas & Produk Olahan</TableHead>
                <TableHead>Skala Usaha</TableHead>
                <TableHead className="text-right">Kapasitas / Tahun</TableHead>
                <TableHead className="text-right">Utilisasi</TableHead>
                <TableHead className="text-right">Tenaga Kerja</TableHead>
                <TableHead>Status Operasional</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredList.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-28 text-center text-slate-500">
                    Tidak ada unit industri yang sesuai dengan filter saat ini.
                  </TableCell>
                </TableRow>
              ) : (
                filteredList.map((ind) => (
                  <TableRow key={ind.id}>
                    <TableCell className="font-semibold text-slate-900 dark:text-slate-100">
                      {ind.name}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{ind.regionName}</TableCell>
                    <TableCell>
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {ind.processedProduct}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Bahan baku: {ind.commodityName}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{ind.scale}</TableCell>
                    <TableCell className="text-right font-mono-num whitespace-nowrap">
                      {formatNumber(ind.annualCapacityTon)} ton
                    </TableCell>
                    <TableCell className="text-right font-mono-num whitespace-nowrap">
                      {ind.utilizationPct}%
                    </TableCell>
                    <TableCell className="text-right font-mono-num whitespace-nowrap">
                      {formatNumber(ind.workforce)} org
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <span
                        className={`text-xs font-medium ${
                          ind.status === 'Beroperasi Optimal'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : ind.status === 'Ekspansi Kapasitas'
                            ? 'text-[#0F2942] dark:text-sky-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {ind.status}
                      </span>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
