import type { RegionSummaryStat } from '@/services/hilirisasiService';
import type { DashboardFilters, RegionCode, RegionMeta } from '@/types/hilirisasi';
import { formatCurrencyMiliar, formatNumber, formatPercent } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BantenMap } from '@/components/map/BantenMap';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface PetaViewProps {
  filters: DashboardFilters;
  regionStats: RegionSummaryStat[];
  inspectedRegion: RegionCode | 'all';
  onSelectMapRegion: (code: RegionCode) => void;
  onToggleRegionFilter: (code: RegionCode) => void;
  isDark: boolean;
  regions?: RegionMeta[];
}

export function PetaView({
  filters,
  regionStats,
  inspectedRegion,
  onSelectMapRegion,
  onToggleRegionFilter,
  isDark,
  regions,
}: PetaViewProps) {
  const sortedRegions = [...regionStats].sort((a, b) => b.rawTon - a.rawTon);
  const activeRegion = filters.regionCode !== 'all' ? filters.regionCode : inspectedRegion;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Peta Geospasial Produksi & Hilirisasi Pangan Provinsi Banten</CardTitle>
          <CardDescription>
            Visualisasi sebaran delapan kabupaten/kota dengan gradasi volume produksi pangan. Pilih wilayah untuk inspeksi detail atau sinkronisasi filter.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <BantenMap
            regionStats={regionStats}
            selectedRegion={activeRegion}
            onSelectRegion={onSelectMapRegion}
            onApplyRegionFilter={onToggleRegionFilter}
            isDark={isDark}
            height={480}
            regions={regions}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Komparasi Kinerja 8 Kabupaten / Kota</CardTitle>
          <CardDescription>
            Klik baris wilayah untuk menyorot kabupaten/kota pada peta di atas
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0 pb-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kabupaten / Kota</TableHead>
                <TableHead>Komoditas Unggulan</TableHead>
                <TableHead className="text-right">Produksi Bahan Baku</TableHead>
                <TableHead className="text-right">Hasil Olahan</TableHead>
                <TableHead className="text-right">Neraca Pangan</TableHead>
                <TableHead className="text-right">Unit Industri</TableHead>
                <TableHead className="text-right">Nilai Ekonomi</TableHead>
                <TableHead className="text-right">Tingkat Hilirisasi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedRegions.map((reg) => {
                const isSelected = reg.code === activeRegion;
                const isSurplus = reg.surplusDeficitTon >= 0;
                return (
                  <TableRow
                    key={reg.code}
                    onClick={() => onSelectMapRegion(reg.code)}
                    className={`cursor-pointer ${
                      isSelected ? 'bg-emerald-50/70 dark:bg-emerald-950/30' : ''
                    }`}
                  >
                    <TableCell className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {reg.name}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{reg.topCommodityName}</TableCell>
                    <TableCell className="text-right font-mono-num whitespace-nowrap">
                      {formatNumber(reg.rawTon)} ton
                    </TableCell>
                    <TableCell className="text-right font-mono-num font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                      {formatNumber(reg.processedTon)} ton
                    </TableCell>
                    <TableCell
                      className={`text-right font-mono-num font-medium whitespace-nowrap ${
                        isSurplus
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {isSurplus ? '+' : ''}
                      {formatNumber(reg.surplusDeficitTon)} ton
                    </TableCell>
                    <TableCell className="text-right font-mono-num whitespace-nowrap">
                      {formatNumber(reg.processingUnits)} unit
                    </TableCell>
                    <TableCell className="text-right font-mono-num font-semibold whitespace-nowrap">
                      {formatCurrencyMiliar(reg.economicMiliar)}
                    </TableCell>
                    <TableCell className="text-right font-mono-num whitespace-nowrap">
                      {formatPercent(reg.hilirisasiRatePct)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
