import { FileSpreadsheet, Printer } from 'lucide-react';
import * as XLSX from 'xlsx';
import type { DashboardFilters, DashboardSummary, HilirisasiTableRow } from '@/types/hilirisasi';
import type { RegionSummaryStat } from '@/services/hilirisasiService';
import { formatCurrencyMiliar, formatNumber, formatPercent } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { HilirisasiDataTable } from '@/components/HilirisasiDataTable';

interface LaporanViewProps {
  filters: DashboardFilters;
  summary: DashboardSummary;
  regionStats: RegionSummaryStat[];
  commodityStats: ReturnType<typeof import('@/services/hilirisasiService').getCommodityComparisonSeries>;
  tableRows: HilirisasiTableRow[];
}

export function LaporanView({
  filters,
  summary,
  regionStats,
  commodityStats,
  tableRows,
}: LaporanViewProps) {
  const topRegion = [...regionStats].sort((a, b) => b.rawTon - a.rawTon)[0];
  const topValueCommodity = [...commodityStats].sort(
    (a, b) => b.economicMiliar - a.economicMiliar
  )[0];
  const lowestHilirisasiCommodity = [...commodityStats].sort(
    (a, b) => a.hilirisasiRatePct - b.hilirisasiRatePct
  )[0];

  const handleExportExecutiveWorkbook = () => {
    const wb = XLSX.utils.book_new();

    const summarySheet = XLSX.utils.json_to_sheet([
      { Indikator: 'Tahun Pelaporan', Nilai: filters.year },
      { Indikator: 'Total Komoditas Pangan', Nilai: `${summary.totalCommodities} Komoditas` },
      { Indikator: 'Total Produksi Bahan Baku (Ton)', Nilai: summary.totalRawProductionTon },
      { Indikator: 'Total Produksi Hasil Olahan (Ton)', Nilai: summary.totalProcessedProductionTon },
      { Indikator: 'Total Kebutuhan Pangan (Ton)', Nilai: summary.totalFoodDemandTon },
      { Indikator: 'Neraca Surplus / Defisit (Ton)', Nilai: summary.netSurplusDeficitTon },
      { Indikator: 'Total Industri Pengolahan (Unit)', Nilai: summary.totalProcessingUnits },
      { Indikator: 'Estimasi Nilai Ekonomi (Rp Miliar)', Nilai: summary.estimatedEconomicValueMiliar },
      { Indikator: 'Persentase Tingkat Hilirisasi (%)', Nilai: summary.hilirisasiRatePct },
    ]);
    XLSX.utils.book_append_sheet(wb, summarySheet, 'Ringkasan Eksekutif');

    const regionSheet = XLSX.utils.json_to_sheet(
      regionStats.map((r) => ({
        'Kabupaten/Kota': r.name,
        'Komoditas Unggulan': r.topCommodityName,
        'Produksi Bahan Baku (Ton)': r.rawTon,
        'Hasil Olahan (Ton)': r.processedTon,
        'Kebutuhan Pangan (Ton)': r.demandTon,
        'Surplus/Defisit (Ton)': r.surplusDeficitTon,
        'Unit Industri': r.processingUnits,
        'Nilai Ekonomi (Rp Miliar)': r.economicMiliar,
        'Tingkat Hilirisasi (%)': r.hilirisasiRatePct,
      }))
    );
    XLSX.utils.book_append_sheet(wb, regionSheet, 'Rekap Wilayah');

    const detailSheet = XLSX.utils.json_to_sheet(
      tableRows.map((r) => ({
        'Kabupaten/Kota': r.regionName,
        Komoditas: r.commodityName,
        'Produksi Bahan Baku (Ton)': r.rawProductionTon,
        'Jenis Produk Olahan': r.processedProduct,
        'Volume Hasil Olahan (Ton)': r.processedVolumeTon,
        'Jumlah Industri (Unit)': r.processingUnits,
        'Nilai Ekonomi (Rp Miliar)': r.economicValueMiliar,
        'Hilirisasi (%)': r.hilirisasiRatePct,
        'Potensi Pengembangan': r.developmentPotential,
      }))
    );
    XLSX.utils.book_append_sheet(wb, detailSheet, 'Detail Hilirisasi');

    XLSX.writeFile(wb, `Laporan_Eksekutif_Hilirisasi_Pangan_Banten_${filters.year}.xlsx`);
  };

  return (
    <div className="space-y-6">
      {/* Executive Brief Header */}
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Ringkasan Eksekutif Pimpinan · Pemerintah Provinsi Banten
            </div>
            <CardTitle className="mt-1 text-lg">
              Laporan Kinerja & Rekomendasi Kebijakan Hilirisasi Pangan {filters.year}
            </CardTitle>
            <CardDescription className="mt-0.5">
              Dokumen sintesis berbasis data simulasi lintas wilayah dan komoditas pangan strategis Banten.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Cetak Ringkasan</span>
            </Button>
            <Button variant="emerald" size="sm" onClick={handleExportExecutiveWorkbook}>
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Unduh Laporan Lengkap (.xlsx)</span>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                01. Lumbung Produksi Terbesar
              </div>
              <div className="mt-1.5 text-base font-bold text-slate-900 dark:text-white">
                {topRegion?.name ?? '-'}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Menghasilkan{' '}
                <strong className="font-mono-num">{formatNumber(topRegion?.rawTon ?? 0)} ton</strong>{' '}
                bahan baku dengan komoditas utama {topRegion?.topCommodityName} dan{' '}
                <strong className="font-mono-num">{topRegion?.processingUnits ?? 0}</strong> unit
                pengolahan aktif.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                02. Penggerak Nilai Ekonomi Tertinggi
              </div>
              <div className="mt-1.5 text-base font-bold text-emerald-700 dark:text-emerald-400">
                {topValueCommodity?.name ?? '-'}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Menyumbang{' '}
                <strong className="font-mono-num">
                  {formatCurrencyMiliar(topValueCommodity?.economicMiliar ?? 0)}
                </strong>{' '}
                nilai ekonomi dengan tingkat hilirisasi mencapai{' '}
                <strong className="font-mono-num">
                  {formatPercent(topValueCommodity?.hilirisasiRatePct ?? 0)}
                </strong>
                .
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                03. Prioritas Akselerasi Hilirisasi
              </div>
              <div className="mt-1.5 text-base font-bold text-[#0F2942] dark:text-sky-400">
                {lowestHilirisasiCommodity?.name ?? '-'}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Tingkat serapan industri saat ini{' '}
                <strong className="font-mono-num">
                  {formatPercent(lowestHilirisasiCommodity?.hilirisasiRatePct ?? 0)}
                </strong>
                . Berpotensi tinggi ditingkatkan melalui fasilitas pengeringan, cold storage, dan pasta olahan.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
            <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Rekomendasi Kebijakan Strategis Pemprov Banten
            </h4>
            <ul className="mt-2.5 grid grid-cols-1 gap-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300 md:grid-cols-2">
              <li>
                <strong>1. Konektivitas Hulu–Hilir Selatan–Utara:</strong> Mengintegrasikan surplus bahan baku dari Pandeglang dan Lebak dengan klaster industri pengolahan pangan di Serang dan Tangerang melalui kontrak pasokan berjangka.
              </li>
              <li>
                <strong>2. Modernisasi Sentra Tapioka, Mocaf, & VCO:</strong> Memberikan insentif mesin pengering dan sertifikasi ekspor bagi IKM singkong dan kelapa untuk melipatgandakan nilai tambah hingga 5x lipat.
              </li>
              <li>
                <strong>3. Pengendalian Inflasi Hortikultura:</strong> Membangun fasilitas cold storage dan pengolahan pasta/bubuk cabai serta bawang goreng di Kabupaten Serang untuk menyerap panen raya.
              </li>
              <li>
                <strong>4. Kesiapan Ekspansi Lintas Sektor:</strong> Arsitektur platform ini siap diperluas untuk memantau hilirisasi sektor perikanan tangkap/budidaya serta komoditas perkebunan Banten.
              </li>
            </ul>
          </div>
        </CardContent>
      </Card>

      <HilirisasiDataTable
        rows={tableRows}
        title="Lampiran Tabel Data Terpadu Hilirisasi Pangan"
        exportFileName={`Lampiran_Hilirisasi_Banten_${filters.year}`}
      />
    </div>
  );
}
