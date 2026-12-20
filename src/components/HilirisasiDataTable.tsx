import { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Search,
} from 'lucide-react';
import type { HilirisasiTableRow } from '@/types/hilirisasi';
import { formatCurrencyMiliar, formatNumber, formatPercent } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface HilirisasiDataTableProps {
  rows: HilirisasiTableRow[];
  title?: string;
  subtitle?: string;
  exportFileName?: string;
}

type SortKey =
  | 'regionName'
  | 'commodityName'
  | 'rawProductionTon'
  | 'processedProduct'
  | 'processedVolumeTon'
  | 'processingUnits'
  | 'economicValueMiliar'
  | 'hilirisasiRatePct'
  | 'developmentPotential';

export function HilirisasiDataTable({
  rows,
  title = 'Detail Data Hilirisasi Pangan Provinsi Banten',
  subtitle = 'Rekapitulasi produksi bahan baku, produk olahan, kapasitas industri, dan potensi pengembangan wilayah.',
  exportFileName = 'Data_Hilirisasi_Pangan_Banten',
}: HilirisasiDataTableProps) {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('economicValueMiliar');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.regionName.toLowerCase().includes(q) ||
        r.commodityName.toLowerCase().includes(q) ||
        r.processedProduct.toLowerCase().includes(q) ||
        r.developmentPotential.toLowerCase().includes(q)
    );
  }, [rows, search]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    copy.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av;
      }
      return sortDir === 'asc'
        ? String(av).localeCompare(String(bv), 'id')
        : String(bv).localeCompare(String(av), 'id');
    });
    return copy;
  }, [filtered, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
    setPage(1);
  };

  const handleExportExcel = () => {
    const exportData = sorted.map((r, idx) => ({
      No: idx + 1,
      'Kabupaten/Kota': r.regionName,
      Komoditas: r.commodityName,
      'Produksi Bahan Baku (Ton)': r.rawProductionTon,
      'Jenis Produk Olahan': r.processedProduct,
      'Volume Hasil Olahan (Ton)': r.processedVolumeTon,
      'Jumlah Industri Pengolahan (Unit)': r.processingUnits,
      'Nilai Ekonomi (Rp Miliar)': r.economicValueMiliar,
      'Persentase Hilirisasi (%)': r.hilirisasiRatePct,
      'Potensi Pengembangan': r.developmentPotential,
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    ws['!cols'] = [
      { wch: 5 },
      { wch: 24 },
      { wch: 16 },
      { wch: 24 },
      { wch: 28 },
      { wch: 24 },
      { wch: 26 },
      { wch: 22 },
      { wch: 22 },
      { wch: 20 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Hilirisasi Pangan');
    XLSX.writeFile(wb, `${exportFileName}.xlsx`);
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="h-3 w-3 text-slate-400" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
    ) : (
      <ArrowDown className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
    );
  };

  const columns: Array<{ key: SortKey; label: string; align?: 'left' | 'right' }> = [
    { key: 'regionName', label: 'Kabupaten/Kota', align: 'left' },
    { key: 'commodityName', label: 'Komoditas', align: 'left' },
    { key: 'rawProductionTon', label: 'Produksi Bahan Baku', align: 'right' },
    { key: 'processedProduct', label: 'Jenis Produk Olahan', align: 'left' },
    { key: 'processedVolumeTon', label: 'Volume Hasil Olahan', align: 'right' },
    { key: 'processingUnits', label: 'Industri Pengolahan', align: 'right' },
    { key: 'economicValueMiliar', label: 'Nilai Ekonomi', align: 'right' },
    { key: 'hilirisasiRatePct', label: 'Hilirisasi (%)', align: 'right' },
    { key: 'developmentPotential', label: 'Potensi Pengembangan', align: 'left' },
  ];

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-[#0B1728]">
      <div className="flex flex-col gap-4 border-b border-slate-100 px-6 py-5 dark:border-slate-800/80 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
            {title}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari wilayah, komoditas, produk..."
              className="h-9 rounded-xl pl-9 text-xs bg-slate-50/70 dark:bg-slate-900/70"
            />
          </div>

          <Button
            variant="emerald"
            size="sm"
            className="h-9 rounded-xl"
            onClick={handleExportExcel}
            disabled={sorted.length === 0}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export Excel</span>
          </Button>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((col) => (
              <TableHead
                key={col.key}
                className={col.align === 'right' ? 'text-right' : 'text-left'}
              >
                <button
                  type="button"
                  onClick={() => toggleSort(col.key)}
                  className={`inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white cursor-pointer ${
                    col.align === 'right' ? 'flex-row-reverse' : ''
                  }`}
                >
                  <span>{col.label}</span>
                  {renderSortIcon(col.key)}
                </button>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {pageRows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={9} className="h-32 text-center text-slate-500 dark:text-slate-400">
                Tidak ada data yang sesuai dengan pencarian atau filter aktif.
              </TableCell>
            </TableRow>
          ) : (
            pageRows.map((row) => (
              <TableRow key={row.key}>
                <TableCell className="font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                  {row.regionName}
                </TableCell>
                <TableCell className="whitespace-nowrap">{row.commodityName}</TableCell>
                <TableCell className="text-right font-mono-num whitespace-nowrap">
                  {formatNumber(row.rawProductionTon)} ton
                </TableCell>
                <TableCell className="min-w-[175px]">{row.processedProduct}</TableCell>
                <TableCell className="text-right font-mono-num font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                  {formatNumber(row.processedVolumeTon)} ton
                </TableCell>
                <TableCell className="text-right font-mono-num whitespace-nowrap">
                  {formatNumber(row.processingUnits)} unit
                </TableCell>
                <TableCell className="text-right font-mono-num font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                  {formatCurrencyMiliar(row.economicValueMiliar)}
                </TableCell>
                <TableCell className="text-right font-mono-num whitespace-nowrap">
                  <div className="inline-flex items-center justify-end gap-2">
                    <div className="hidden sm:block h-1.5 w-14 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-emerald-600 dark:bg-emerald-400"
                        style={{ width: `${Math.min(100, row.hilirisasiRatePct)}%` }}
                      />
                    </div>
                    <span>{formatPercent(row.hilirisasiRatePct)}</span>
                  </div>
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  <span
                    className={`font-medium ${
                      row.developmentPotential === 'Sangat Tinggi'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : row.developmentPotential === 'Tinggi'
                        ? 'text-[#0F2942] dark:text-sky-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {row.developmentPotential}
                  </span>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {/* Pagination Footer */}
      <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-3.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span>
            Menampilkan{' '}
            <strong className="font-mono-num text-slate-800 dark:text-slate-200">
              {sorted.length === 0 ? 0 : (safePage - 1) * pageSize + 1}
            </strong>
            –
            <strong className="font-mono-num text-slate-800 dark:text-slate-200">
              {Math.min(safePage * pageSize, sorted.length)}
            </strong>{' '}
            dari{' '}
            <strong className="font-mono-num text-slate-800 dark:text-slate-200">
              {sorted.length}
            </strong>{' '}
            entri
          </span>
          <div className="w-24">
            <Select
              aria-label="Baris per halaman"
              className="h-8 text-xs"
              value={String(pageSize)}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
            >
              <option value="8">8 / hal</option>
              <option value="10">10 / hal</option>
              <option value="20">20 / hal</option>
              <option value="50">50 / hal</option>
            </Select>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            className="h-8 px-2.5"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sebelumnya</span>
          </Button>
          <span className="px-2 font-mono-num text-xs font-medium text-slate-700 dark:text-slate-200">
            Hal {safePage} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="h-8 px-2.5"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            <span>Berikutnya</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
