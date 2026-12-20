import { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  Edit3,
  Factory,
  FileSpreadsheet,
  History,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  Wheat,
} from 'lucide-react';
import { AVAILABLE_YEARS, MONTH_NAMES } from '@/data/mockHilirisasiData';
import type { CmsDataset } from '@/services/cmsStore';
import { appendAuditLog, createInitialCmsDataset } from '@/services/cmsStore';
import type {
  CommodityId,
  CommodityMeta,
  DashboardFilters,
  DevelopmentPotential,
  MonthlyProductionRecord,
  ProcessingIndustryUnit,
  RegionCode,
  RegionMeta,
} from '@/types/hilirisasi';
import { formatCurrencyMiliar, formatNumber, formatPercent } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { FormActions, FormField, FormSection } from '@/components/ui/form-field';
import { ModalDialog } from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export interface CmsRbacPermissions {
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canExport: boolean;
}

const DEFAULT_CMS_PERMS: CmsRbacPermissions = {
  canCreate: true,
  canEdit: true,
  canDelete: true,
  canExport: true,
};

interface CmsViewProps {
  dataset: CmsDataset;
  filters: DashboardFilters;
  onUpdateDataset: (next: CmsDataset) => void;
  permissions?: CmsRbacPermissions;
}

type CmsTab = 'produksi' | 'komoditas' | 'industri' | 'wilayah';

export function CmsView({
  dataset,
  filters,
  onUpdateDataset,
  permissions = DEFAULT_CMS_PERMS,
}: CmsViewProps) {
  const { canCreate, canEdit, canDelete, canExport } = permissions;
  const isReadOnly = !canCreate && !canEdit && !canDelete;
  const [activeTab, setActiveTab] = useState<CmsTab>('produksi');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  // Production record modal state
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [prodForm, setProdForm] = useState({
    year: filters.year,
    month: filters.month === 'all' ? 1 : filters.month,
    regionCode: (filters.regionCode === 'all' ? 'KAB_PANDEGLANG' : filters.regionCode) as RegionCode,
    commodityId: (filters.commodityId === 'all' ? 'padi' : filters.commodityId) as CommodityId,
    processedProduct: 'Beras Premium & Medium',
    rawProductionTon: 12000,
    processedVolumeTon: 5200,
    foodDemandTon: 9500,
    processingUnits: 25,
    economicValueMiliar: 98.4,
    hilirisasiRatePct: 68.5,
    developmentPotential: 'Sangat Tinggi' as DevelopmentPotential,
  });

  // Commodity modal state
  const [commModalOpen, setCommModalOpen] = useState(false);
  const [editingComm, setEditingComm] = useState<CommodityMeta | null>(null);

  // Industry modal state
  const [indModalOpen, setIndModalOpen] = useState(false);
  const [editingIndId, setEditingIndId] = useState<string | null>(null);
  const [indForm, setIndForm] = useState<Omit<ProcessingIndustryUnit, 'id'>>({
    name: '',
    regionCode: 'KAB_SERANG',
    regionName: 'Kabupaten Serang',
    commodityId: 'padi',
    commodityName: 'Padi/Beras',
    processedProduct: 'Beras Premium & Medium',
    scale: 'Menengah',
    annualCapacityTon: 15000,
    utilizationPct: 78,
    workforce: 85,
    status: 'Beroperasi Optimal',
  });

  // Region modal state
  const [regModalOpen, setRegModalOpen] = useState(false);
  const [editingRegion, setEditingRegion] = useState<RegionMeta | null>(null);
  const [regTopCommoditiesText, setRegTopCommoditiesText] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  // Filtered production rows for Tab 1
  const filteredProduction = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dataset.productionRecords.filter((rec) => {
      if (rec.year !== filters.year) return false;
      if (filters.month !== 'all' && rec.month !== filters.month) return false;
      if (filters.regionCode !== 'all' && rec.regionCode !== filters.regionCode) return false;
      if (filters.commodityId !== 'all' && rec.commodityId !== filters.commodityId) return false;
      if (filters.processedProduct !== 'all' && rec.processedProduct !== filters.processedProduct)
        return false;
      if (
        q &&
        !rec.regionName.toLowerCase().includes(q) &&
        !rec.commodityName.toLowerCase().includes(q) &&
        !rec.processedProduct.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [dataset.productionRecords, filters, search]);

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(filteredProduction.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageProductionRows = filteredProduction.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  // Handlers: Production CRUD
  const openCreateProduction = () => {
    const defaultCommId = (filters.commodityId === 'all' ? 'padi' : filters.commodityId) as CommodityId;
    const commMeta = dataset.commodities.find((c) => c.id === defaultCommId) ?? dataset.commodities[0];
    setEditingProdId(null);
    setProdForm({
      year: filters.year,
      month: filters.month === 'all' ? 1 : filters.month,
      regionCode: (filters.regionCode === 'all' ? 'KAB_PANDEGLANG' : filters.regionCode) as RegionCode,
      commodityId: defaultCommId,
      processedProduct: commMeta.primaryProcessed,
      rawProductionTon: 12000,
      processedVolumeTon: 5200,
      foodDemandTon: 9500,
      processingUnits: 25,
      economicValueMiliar: 98.4,
      hilirisasiRatePct: 68.5,
      developmentPotential: commMeta.developmentPotential,
    });
    setProdModalOpen(true);
  };

  const openEditProduction = (rec: MonthlyProductionRecord) => {
    setEditingProdId(rec.id);
    setProdForm({
      year: rec.year,
      month: rec.month,
      regionCode: rec.regionCode,
      commodityId: rec.commodityId,
      processedProduct: rec.processedProduct,
      rawProductionTon: rec.rawProductionTon,
      processedVolumeTon: rec.processedVolumeTon,
      foodDemandTon: rec.foodDemandTon,
      processingUnits: rec.processingUnits,
      economicValueMiliar: rec.economicValueMiliar,
      hilirisasiRatePct: rec.hilirisasiRatePct,
      developmentPotential: rec.developmentPotential,
    });
    setProdModalOpen(true);
  };

  const saveProductionRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const regionMeta = dataset.regions.find((r) => r.code === prodForm.regionCode);
    const commMeta = dataset.commodities.find((c) => c.id === prodForm.commodityId);
    if (!regionMeta || !commMeta) return;

    const recordId =
      editingProdId ??
      `CMS-${prodForm.year}-${prodForm.month}-${prodForm.regionCode}-${prodForm.commodityId}-${Date.now()}`;

    const nextRecord: MonthlyProductionRecord = {
      id: recordId,
      year: Number(prodForm.year),
      month: Number(prodForm.month),
      regionCode: prodForm.regionCode,
      regionName: regionMeta.name,
      commodityId: prodForm.commodityId,
      commodityName: commMeta.name,
      category: commMeta.category,
      processedProduct: prodForm.processedProduct.trim() || commMeta.primaryProcessed,
      rawProductionTon: Math.max(0, Number(prodForm.rawProductionTon)),
      processedVolumeTon: Math.max(0, Number(prodForm.processedVolumeTon)),
      foodDemandTon: Math.max(0, Number(prodForm.foodDemandTon)),
      processingUnits: Math.max(0, Number(prodForm.processingUnits)),
      economicValueMiliar: Math.max(0, Number(prodForm.economicValueMiliar)),
      hilirisasiRatePct: Math.min(100, Math.max(0, Number(prodForm.hilirisasiRatePct))),
      developmentPotential: prodForm.developmentPotential,
    };

    const exists = dataset.productionRecords.some((r) => r.id === recordId);
    const updatedRecords = exists
      ? dataset.productionRecords.map((r) => (r.id === recordId ? nextRecord : r))
      : [nextRecord, ...dataset.productionRecords];

    onUpdateDataset({
      ...dataset,
      lastUpdatedAt: new Date().toISOString(),
      productionRecords: updatedRecords,
      auditLog: appendAuditLog(
        dataset.auditLog,
        'Produksi',
        exists ? 'Ubah' : 'Tambah',
        `${exists ? 'Memperbarui' : 'Menambahkan'} data ${commMeta.name} (${regionMeta.shortName}, ${MONTH_NAMES[nextRecord.month - 1]} ${nextRecord.year}).`
      ),
    });

    setProdModalOpen(false);
    showNotice(
      exists
        ? `Data produksi ${commMeta.name} di ${regionMeta.shortName} berhasil diperbarui.`
        : `Data produksi baru ${commMeta.name} berhasil ditambahkan dan langsung memperbarui grafik.`
    );
  };

  const deleteProductionRecord = (rec: MonthlyProductionRecord) => {
    const updatedRecords = dataset.productionRecords.filter((r) => r.id !== rec.id);
    onUpdateDataset({
      ...dataset,
      lastUpdatedAt: new Date().toISOString(),
      productionRecords: updatedRecords,
      auditLog: appendAuditLog(
        dataset.auditLog,
        'Produksi',
        'Hapus',
        `Menghapus entri ${rec.commodityName} (${rec.regionName}, ${MONTH_NAMES[rec.month - 1]} ${rec.year}).`
      ),
    });
    showNotice(`Entri produksi ${rec.commodityName} (${rec.regionName}) telah dihapus.`);
  };

  // Excel Template & Batch Import
  const handleDownloadTemplate = () => {
    const sample = [
      {
        Tahun: filters.year,
        Bulan: 1,
        Kode_Wilayah: 'KAB_PANDEGLANG',
        Kode_Komoditas: 'padi',
        Produk_Olahan: 'Beras Premium & Medium',
        Produksi_Bahan_Baku_Ton: 35000,
        Volume_Hasil_Olahan_Ton: 16200,
        Kebutuhan_Pangan_Ton: 11200,
        Unit_Industri: 42,
        Nilai_Ekonomi_Miliar: 295.5,
        Persentase_Hilirisasi: 70.5,
        Potensi_Pengembangan: 'Sangat Tinggi',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template Import');
    XLSX.writeFile(wb, 'Template_CMS_Produksi_Banten.xlsx');
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

      const imported: MonthlyProductionRecord[] = [];
      for (const row of rows) {
        const regCode = String(row.Kode_Wilayah ?? '') as RegionCode;
        const commId = String(row.Kode_Komoditas ?? '') as CommodityId;
        const regMeta = dataset.regions.find((r) => r.code === regCode);
        const commMeta = dataset.commodities.find((c) => c.id === commId);
        if (!regMeta || !commMeta) continue;

        const yr = Number(row.Tahun) || filters.year;
        const mo = Math.min(12, Math.max(1, Number(row.Bulan) || 1));

        imported.push({
          id: `IMP-${yr}-${mo}-${regCode}-${commId}-${Date.now()}-${imported.length}`,
          year: yr,
          month: mo,
          regionCode: regCode,
          regionName: regMeta.name,
          commodityId: commId,
          commodityName: commMeta.name,
          category: commMeta.category,
          processedProduct: String(row.Produk_Olahan ?? commMeta.primaryProcessed),
          rawProductionTon: Math.max(0, Number(row.Produksi_Bahan_Baku_Ton) || 0),
          processedVolumeTon: Math.max(0, Number(row.Volume_Hasil_Olahan_Ton) || 0),
          foodDemandTon: Math.max(0, Number(row.Kebutuhan_Pangan_Ton) || 0),
          processingUnits: Math.max(0, Number(row.Unit_Industri) || 1),
          economicValueMiliar: Math.max(0, Number(row.Nilai_Ekonomi_Miliar) || 0),
          hilirisasiRatePct: Math.min(100, Math.max(0, Number(row.Persentase_Hilirisasi) || 50)),
          developmentPotential:
            row.Potensi_Pengembangan === 'Tinggi' || row.Potensi_Pengembangan === 'Sedang'
              ? row.Potensi_Pengembangan
              : 'Sangat Tinggi',
        });
      }

      if (imported.length > 0) {
        onUpdateDataset({
          ...dataset,
          lastUpdatedAt: new Date().toISOString(),
          productionRecords: [...imported, ...dataset.productionRecords],
          auditLog: appendAuditLog(
            dataset.auditLog,
            'Produksi',
            'Impor',
            `Mengimpor ${imported.length} baris data produksi dari berkas ${file.name}.`
          ),
        });
        showNotice(`Berhasil mengimpor ${imported.length} entri produksi dari ${file.name}.`);
      } else {
        showNotice('Tidak ditemukan baris valid. Pastikan menggunakan kolom sesuai Template Excel.');
      }
    } catch {
      showNotice('Gagal membaca berkas Excel. Pastikan format .xlsx/.xls valid.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Handlers: Commodity Edit
  const saveCommodityEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingComm) return;
    const updatedComm: CommodityMeta = {
      ...editingComm,
      processedOptions: [editingComm.primaryProcessed, editingComm.secondaryProcessed].filter(
        Boolean
      ),
    };
    const updatedCommodities = dataset.commodities.map((c) =>
      c.id === updatedComm.id ? updatedComm : c
    );
    // Sync potential & product label changes safely
    onUpdateDataset({
      ...dataset,
      lastUpdatedAt: new Date().toISOString(),
      commodities: updatedCommodities,
      auditLog: appendAuditLog(
        dataset.auditLog,
        'Komoditas',
        'Ubah',
        `Memperbarui parameter master komoditas ${updatedComm.name}.`
      ),
    });
    setCommModalOpen(false);
    showNotice(`Master komoditas ${updatedComm.name} berhasil disimpan.`);
  };

  // Handlers: Industry CRUD
  const openCreateIndustry = () => {
    setEditingIndId(null);
    setIndForm({
      name: '',
      regionCode: 'KAB_SERANG',
      regionName: 'Kabupaten Serang',
      commodityId: 'padi',
      commodityName: 'Padi/Beras',
      processedProduct: 'Beras Premium & Medium',
      scale: 'Menengah',
      annualCapacityTon: 15000,
      utilizationPct: 78,
      workforce: 85,
      status: 'Beroperasi Optimal',
    });
    setIndModalOpen(true);
  };

  const openEditIndustry = (ind: ProcessingIndustryUnit) => {
    setEditingIndId(ind.id);
    setIndForm({
      name: ind.name,
      regionCode: ind.regionCode,
      regionName: ind.regionName,
      commodityId: ind.commodityId,
      commodityName: ind.commodityName,
      processedProduct: ind.processedProduct,
      scale: ind.scale,
      annualCapacityTon: ind.annualCapacityTon,
      utilizationPct: ind.utilizationPct,
      workforce: ind.workforce,
      status: ind.status,
    });
    setIndModalOpen(true);
  };

  const saveIndustry = (e: React.FormEvent) => {
    e.preventDefault();
    const regionMeta = dataset.regions.find((r) => r.code === indForm.regionCode);
    const commMeta = dataset.commodities.find((c) => c.id === indForm.commodityId);
    if (!regionMeta || !commMeta || !indForm.name.trim()) return;

    const id = editingIndId ?? `IND-${Date.now()}`;
    const entry: ProcessingIndustryUnit = {
      id,
      name: indForm.name.trim(),
      regionCode: indForm.regionCode,
      regionName: regionMeta.name,
      commodityId: indForm.commodityId,
      commodityName: commMeta.name,
      processedProduct: indForm.processedProduct.trim() || commMeta.primaryProcessed,
      scale: indForm.scale,
      annualCapacityTon: Math.max(0, Number(indForm.annualCapacityTon)),
      utilizationPct: Math.min(100, Math.max(0, Number(indForm.utilizationPct))),
      workforce: Math.max(0, Number(indForm.workforce)),
      status: indForm.status,
    };

    const exists = dataset.industries.some((i) => i.id === id);
    const nextIndustries = exists
      ? dataset.industries.map((i) => (i.id === id ? entry : i))
      : [entry, ...dataset.industries];

    onUpdateDataset({
      ...dataset,
      lastUpdatedAt: new Date().toISOString(),
      industries: nextIndustries,
      auditLog: appendAuditLog(
        dataset.auditLog,
        'Industri',
        exists ? 'Ubah' : 'Tambah',
        `${exists ? 'Memperbarui' : 'Menambahkan'} industri ${entry.name} (${regionMeta.shortName}).`
      ),
    });
    setIndModalOpen(false);
    showNotice(`Data industri ${entry.name} berhasil disimpan.`);
  };

  const deleteIndustry = (ind: ProcessingIndustryUnit) => {
    onUpdateDataset({
      ...dataset,
      lastUpdatedAt: new Date().toISOString(),
      industries: dataset.industries.filter((i) => i.id !== ind.id),
      auditLog: appendAuditLog(
        dataset.auditLog,
        'Industri',
        'Hapus',
        `Menghapus unit industri ${ind.name} (${ind.regionName}).`
      ),
    });
    showNotice(`Industri ${ind.name} telah dihapus dari direktori.`);
  };

  // Handlers: Region Profile Edit
  const openEditRegion = (reg: RegionMeta) => {
    setEditingRegion({ ...reg });
    setRegTopCommoditiesText(reg.topCommodities.join(', '));
    setRegModalOpen(true);
  };

  const saveRegionEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRegion) return;
    const parsedTop = regTopCommoditiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const updatedRegion: RegionMeta = {
      ...editingRegion,
      topCommodities: parsedTop.length > 0 ? parsedTop : editingRegion.topCommodities,
    };

    onUpdateDataset({
      ...dataset,
      lastUpdatedAt: new Date().toISOString(),
      regions: dataset.regions.map((r) => (r.code === updatedRegion.code ? updatedRegion : r)),
      auditLog: appendAuditLog(
        dataset.auditLog,
        'Wilayah',
        'Ubah',
        `Memperbarui profil strategis & sentra industri ${updatedRegion.name}.`
      ),
    });
    setRegModalOpen(false);
    showNotice(`Profil wilayah ${updatedRegion.name} diperbarui dan tersinkron ke Peta Banten.`);
  };

  // Backup & Reset
  const handleExportJsonBackup = () => {
    const blob = new Blob([JSON.stringify(dataset, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CMS_Hilirisasi_Pangan_Banten_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirmReset = () => {
    const fresh = createInitialCmsDataset();
    onUpdateDataset(fresh);
    setConfirmResetOpen(false);
    showNotice('Seluruh dataset CMS berhasil dikembalikan ke data simulasi awal.');
  };

  const activeProdCommodity = dataset.commodities.find((c) => c.id === prodForm.commodityId);

  return (
    <div className="space-y-6">
      {/* Notification Banner */}
      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-5 py-3 text-xs font-medium text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200"
        >
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-emerald-700 hover:underline dark:text-emerald-300 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* CMS Executive Header & System Controls */}
      <Card>
        <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sistem Pengelolaan Data Terpadu (CMS) · Penyimpanan Lokal Browser</span>
            </div>
            <CardTitle className="mt-1 text-lg">
              Manajemen Data Produksi, Komoditas, Industri & Profil Wilayah Banten
            </CardTitle>
            <CardDescription className="mt-0.5">
              Setiap penambahan, perubahan, atau penghapusan data langsung tersimpan otomatis dan memperbarui seluruh grafik, peta, serta laporan dashboard.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canExport && (
              <Button variant="outline" size="sm" className="rounded-lg" onClick={handleExportJsonBackup}>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Backup JSON</span>
              </Button>
            )}
            {canDelete && (
              <Button
                variant="outline"
                size="sm"
                className="rounded-lg text-rose-700 hover:bg-rose-50 hover:text-rose-800 dark:text-rose-400 dark:hover:bg-rose-950/40"
                onClick={() => setConfirmResetOpen(true)}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Simulasi Awal</span>
              </Button>
            )}
            {isReadOnly && (
              <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                Mode Baca Saja (RBAC)
              </span>
            )}
          </div>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 dark:border-slate-800/80 sm:grid-cols-4">
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Entri Produksi Bulanan</div>
              <div className="font-mono-num text-lg font-bold text-slate-900 dark:text-white">
                {formatNumber(dataset.productionRecords.length)} baris
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Master Komoditas</div>
              <div className="font-mono-num text-lg font-bold text-emerald-600 dark:text-emerald-400">
                {dataset.commodities.length} komoditas
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Direktori Industri</div>
              <div className="font-mono-num text-lg font-bold text-slate-900 dark:text-white">
                {dataset.industries.length} unit
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Pembaruan Terakhir</div>
              <div className="font-mono-num text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1">
                {new Date(dataset.lastUpdatedAt).toLocaleString('id-ID', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* CMS Segmented Tab Bar */}
      <div
        role="tablist"
        aria-label="Modul CMS"
        className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200/80 bg-white p-1.5 dark:border-slate-800/80 dark:bg-[#0B1728]"
      >
        {[
          { id: 'produksi' as CmsTab, label: 'Data Produksi & Hilirisasi', icon: FileSpreadsheet },
          { id: 'komoditas' as CmsTab, label: 'Master Komoditas', icon: Wheat },
          { id: 'industri' as CmsTab, label: 'Direktori Industri', icon: Factory },
          { id: 'wilayah' as CmsTab, label: 'Profil Wilayah & Riwayat', icon: MapPin },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#0F2942] text-white dark:bg-emerald-600'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: PRODUKSI & HILIRISASI CRUD */}
      {activeTab === 'produksi' && (
        <Card>
          <CardHeader className="flex flex-col gap-3 border-b border-slate-100 pb-4 dark:border-slate-800/80 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>Kelola Data Produksi & Realisasi Hilirisasi ({filters.year})</CardTitle>
              <CardDescription>
                Menampilkan {formatNumber(filteredProduction.length)} baris sesuai filter global aktif. Anda dapat menambah, mengubah, menghapus, atau mengimpor Excel.
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-56">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <Input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Cari wilayah/komoditas..."
                  className="h-9 rounded-xl pl-8 text-xs"
                />
              </div>

              {canExport && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-lg"
                  onClick={handleDownloadTemplate}
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Template Excel</span>
                </Button>
              )}
              {canCreate && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={handleImportExcel}
                    className="hidden"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-9 rounded-lg"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Import Excel</span>
                  </Button>
                  <Button variant="emerald" size="sm" className="h-9 rounded-lg" onClick={openCreateProduction}>
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Tambah Data</span>
                  </Button>
                </>
              )}
            </div>
          </CardHeader>

          <CardContent className="px-0 pb-2">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Periode</TableHead>
                  <TableHead>Kabupaten / Kota</TableHead>
                  <TableHead>Komoditas</TableHead>
                  <TableHead>Produk Olahan</TableHead>
                  <TableHead className="text-right">Bahan Baku</TableHead>
                  <TableHead className="text-right">Hasil Olahan</TableHead>
                  <TableHead className="text-right">Nilai Ekonomi</TableHead>
                  <TableHead className="text-right">Hilirisasi</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageProductionRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-28 text-center text-slate-500">
                      Tidak ada entri produksi untuk filter saat ini. Klik &ldquo;Tambah Data&rdquo; untuk menambahkan baris baru.
                    </TableCell>
                  </TableRow>
                ) : (
                  pageProductionRows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="font-mono-num text-xs whitespace-nowrap">
                        {MONTH_NAMES[row.month - 1]?.slice(0, 3)} {row.year}
                      </TableCell>
                      <TableCell className="font-medium whitespace-nowrap">{row.regionName}</TableCell>
                      <TableCell className="whitespace-nowrap">{row.commodityName}</TableCell>
                      <TableCell className="min-w-[165px]">{row.processedProduct}</TableCell>
                      <TableCell className="text-right font-mono-num whitespace-nowrap">
                        {formatNumber(row.rawProductionTon)} t
                      </TableCell>
                      <TableCell className="text-right font-mono-num text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {formatNumber(row.processedVolumeTon)} t
                      </TableCell>
                      <TableCell className="text-right font-mono-num whitespace-nowrap">
                        {formatCurrencyMiliar(row.economicValueMiliar)}
                      </TableCell>
                      <TableCell className="text-right font-mono-num whitespace-nowrap">
                        {formatPercent(row.hilirisasiRatePct)}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => openEditProduction(row)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F2942] dark:hover:bg-slate-800 dark:hover:text-sky-400 cursor-pointer"
                              title="Edit data"
                              aria-label={`Edit ${row.commodityName} ${row.regionName}`}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => deleteProductionRecord(row)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 cursor-pointer"
                              title="Hapus data"
                              aria-label={`Hapus ${row.commodityName} ${row.regionName}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {!canEdit && !canDelete && (
                            <span className="text-[11px] text-slate-400">—</span>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>

            <div className="flex items-center justify-between border-t border-slate-100 px-6 py-3.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <span>
                Halaman <strong className="font-mono-num">{safePage}</strong> dari{' '}
                <strong className="font-mono-num">{totalPages}</strong>
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 px-2.5"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Sebelumnya</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 px-2.5"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  <span>Berikutnya</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 2: MASTER KOMODITAS */}
      {activeTab === 'komoditas' && (
        <Card>
          <CardHeader>
            <CardTitle>Master Komoditas Pangan & Parameter Ekonomi</CardTitle>
            <CardDescription>
              Kelola produk olahan primer/sekunder, harga acuan, dan tingkat potensi pengembangan masing-masing komoditas
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0 pb-2">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Komoditas</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead>Olahan Primer & Sekunder</TableHead>
                  <TableHead className="text-right">Harga Bahan Baku</TableHead>
                  <TableHead className="text-right">Harga Produk Olahan</TableHead>
                  <TableHead>Potensi</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dataset.commodities.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {c.name}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs">{c.category}</TableCell>
                    <TableCell>
                      <div className="text-xs font-medium">{c.primaryProcessed}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Lanjutan: {c.secondaryProcessed}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono-num whitespace-nowrap">
                      Rp {formatNumber(c.basePricePerTonMillion, 1)} Jt/t
                    </TableCell>
                    <TableCell className="text-right font-mono-num font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                      Rp {formatNumber(c.processedPricePerTonMillion, 1)} Jt/t
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-medium">
                      {c.developmentPotential}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      {canEdit ? (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 rounded-lg px-2.5 text-xs"
                          onClick={() => {
                            setEditingComm({ ...c });
                            setCommModalOpen(true);
                          }}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Ubah</span>
                        </Button>
                      ) : (
                        <span className="text-[11px] text-slate-400">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* TAB 3: DIREKTORI INDUSTRI CRUD */}
      {activeTab === 'industri' && (
        <Card>
          <CardHeader className="flex flex-col gap-3 border-b border-slate-100 pb-4 dark:border-slate-800/80 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Kelola Direktori Industri & Sentra Pengolahan</CardTitle>
              <CardDescription>
                Tambahkan atau perbarui profil pabrik, RMU, dan sentra IKM pangan di Provinsi Banten
              </CardDescription>
            </div>
            {canCreate && (
              <Button variant="emerald" size="sm" className="h-9 rounded-lg" onClick={openCreateIndustry}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tambah Industri</span>
              </Button>
            )}
          </CardHeader>

          <CardContent className="px-0 pb-2">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama Industri / Sentra</TableHead>
                  <TableHead>Kabupaten / Kota</TableHead>
                  <TableHead>Komoditas & Produk</TableHead>
                  <TableHead>Skala</TableHead>
                  <TableHead className="text-right">Kapasitas/Thn</TableHead>
                  <TableHead className="text-right">Utilisasi</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dataset.industries.map((ind) => (
                  <TableRow key={ind.id}>
                    <TableCell className="font-semibold text-slate-900 dark:text-slate-100">
                      {ind.name}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{ind.regionName}</TableCell>
                    <TableCell>
                      <div className="text-xs font-medium">{ind.processedProduct}</div>
                      <div className="text-[11px] text-slate-500">{ind.commodityName}</div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{ind.scale}</TableCell>
                    <TableCell className="text-right font-mono-num whitespace-nowrap">
                      {formatNumber(ind.annualCapacityTon)} t
                    </TableCell>
                    <TableCell className="text-right font-mono-num whitespace-nowrap">
                      {ind.utilizationPct}%
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs font-medium">
                      {ind.status}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => openEditIndustry(ind)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F2942] dark:hover:bg-slate-800 dark:hover:text-sky-400 cursor-pointer"
                            title="Edit industri"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => deleteIndustry(ind)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 cursor-pointer"
                            title="Hapus industri"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {!canEdit && !canDelete && (
                          <span className="text-[11px] text-slate-400">—</span>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* TAB 4: PROFIL WILAYAH & RIWAYAT PERUBAHAN */}
      {activeTab === 'wilayah' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>Profil Strategis 8 Kabupaten / Kota</CardTitle>
              <CardDescription>
                Ubah catatan strategis, klaster industri, dan komoditas unggulan yang tampil pada peta Banten
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {dataset.regions.map((reg) => (
                <div
                  key={reg.code}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 p-4 dark:border-slate-800 sm:flex-row sm:items-start"
                >
                  <div className="space-y-1">
                    <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {reg.name}
                    </div>
                    <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      {reg.industrialHubName}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Unggulan: {reg.topCommodities.join(' · ')}
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 pt-1">
                      {reg.strategicNote}
                    </p>
                  </div>
                  {canEdit && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 rounded-lg shrink-0"
                      onClick={() => openEditRegion(reg)}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Edit Profil</span>
                    </Button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader>
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <CardTitle>Riwayat Aktivitas CMS</CardTitle>
              </div>
              <CardDescription>
                Catatan perubahan data terbaru pada sesi dan penyimpanan lokal
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {dataset.auditLog.slice(0, 14).map((log) => (
                  <div key={log.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-[#0F2942] dark:text-emerald-400">
                        {log.module} · {log.action}
                      </span>
                      <span className="font-mono-num text-slate-400">
                        {new Date(log.timestamp).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {log.summary}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* MODAL: TAMBAH / EDIT PRODUKSI */}
      <ModalDialog
        open={prodModalOpen}
        onClose={() => setProdModalOpen(false)}
        title={editingProdId ? 'Edit Data Produksi & Hilirisasi' : 'Tambah Data Produksi & Hilirisasi'}
        description="Perubahan akan langsung memperbarui ringkasan KPI, grafik, peta, dan tabel laporan."
      >
        <form onSubmit={saveProductionRecord} className="space-y-5">
          <FormSection title="Periode, Wilayah & Komoditas">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <FormField label="Tahun" required>
                <Select
                  value={String(prodForm.year)}
                  onChange={(e) => setProdForm({ ...prodForm, year: Number(e.target.value) })}
                >
                  {AVAILABLE_YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Bulan" required>
                <Select
                  value={String(prodForm.month)}
                  onChange={(e) => setProdForm({ ...prodForm, month: Number(e.target.value) })}
                >
                  {MONTH_NAMES.map((m, i) => (
                    <option key={m} value={i + 1}>
                      {m}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Kabupaten / Kota" required>
                <Select
                  value={prodForm.regionCode}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, regionCode: e.target.value as RegionCode })
                  }
                >
                  {dataset.regions.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Komoditas Pangan" required>
                <Select
                  value={prodForm.commodityId}
                  onChange={(e) => {
                    const nextId = e.target.value as CommodityId;
                    const meta = dataset.commodities.find((c) => c.id === nextId);
                    setProdForm({
                      ...prodForm,
                      commodityId: nextId,
                      processedProduct: meta?.primaryProcessed ?? prodForm.processedProduct,
                    });
                  }}
                >
                  {dataset.commodities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Jenis Produk Olahan" required className="sm:col-span-2">
                <Input
                  value={prodForm.processedProduct}
                  list="cms-processed-options"
                  onChange={(e) => setProdForm({ ...prodForm, processedProduct: e.target.value })}
                  required
                />
                <datalist id="cms-processed-options">
                  {activeProdCommodity?.processedOptions.map((opt) => (
                    <option key={opt} value={opt} />
                  ))}
                </datalist>
              </FormField>
            </div>
          </FormSection>

          <FormSection title="Volume Produksi & Kapasitas">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <FormField label="Produksi Bahan Baku" hint="Ton" required>
                <Input
                  type="number"
                  min={0}
                  className="font-mono-num"
                  value={prodForm.rawProductionTon}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, rawProductionTon: Number(e.target.value) })
                  }
                  required
                />
              </FormField>
              <FormField label="Volume Hasil Olahan" hint="Ton" required>
                <Input
                  type="number"
                  min={0}
                  className="font-mono-num"
                  value={prodForm.processedVolumeTon}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, processedVolumeTon: Number(e.target.value) })
                  }
                  required
                />
              </FormField>
              <FormField label="Kebutuhan Pangan" hint="Ton" required>
                <Input
                  type="number"
                  min={0}
                  className="font-mono-num"
                  value={prodForm.foodDemandTon}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, foodDemandTon: Number(e.target.value) })
                  }
                  required
                />
              </FormField>
              <FormField label="Industri Pengolahan" hint="Unit" required>
                <Input
                  type="number"
                  min={0}
                  className="font-mono-num"
                  value={prodForm.processingUnits}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, processingUnits: Number(e.target.value) })
                  }
                  required
                />
              </FormField>
            </div>
          </FormSection>

          <FormSection title="Nilai Ekonomi & Potensi Hilirisasi">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <FormField label="Estimasi Nilai Ekonomi" hint="Rp Miliar" required>
                <Input
                  type="number"
                  step="0.1"
                  min={0}
                  className="font-mono-num"
                  value={prodForm.economicValueMiliar}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, economicValueMiliar: Number(e.target.value) })
                  }
                  required
                />
              </FormField>
              <FormField label="Tingkat Hilirisasi" hint="%" required>
                <Input
                  type="number"
                  step="0.1"
                  min={0}
                  max={100}
                  className="font-mono-num"
                  value={prodForm.hilirisasiRatePct}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, hilirisasiRatePct: Number(e.target.value) })
                  }
                  required
                />
              </FormField>
              <FormField label="Potensi Pengembangan" className="sm:col-span-2">
                <Select
                  value={prodForm.developmentPotential}
                  onChange={(e) =>
                    setProdForm({
                      ...prodForm,
                      developmentPotential: e.target.value as DevelopmentPotential,
                    })
                  }
                >
                  <option value="Sangat Tinggi">Sangat Tinggi</option>
                  <option value="Tinggi">Tinggi</option>
                  <option value="Sedang">Sedang</option>
                </Select>
              </FormField>
            </div>
          </FormSection>

          <FormActions>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-xl"
              onClick={() => setProdModalOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" variant="emerald" size="sm" className="rounded-xl px-5">
              {editingProdId ? 'Simpan Perubahan' : 'Tambahkan ke Dashboard'}
            </Button>
          </FormActions>
        </form>
      </ModalDialog>

      {/* MODAL: EDIT MASTER KOMODITAS */}
      <ModalDialog
        open={commModalOpen}
        onClose={() => setCommModalOpen(false)}
        title={`Edit Komoditas: ${editingComm?.name ?? ''}`}
        description="Sesuaikan parameter produk olahan, harga acuan, serta catatan potensi pengembangan."
      >
        {editingComm && (
          <form onSubmit={saveCommodityEdit} className="space-y-5">
            <FormSection title="Produk Olahan Utama">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <FormField label="Produk Olahan Primer" required>
                  <Input
                    value={editingComm.primaryProcessed}
                    onChange={(e) =>
                      setEditingComm({ ...editingComm, primaryProcessed: e.target.value })
                    }
                    required
                  />
                </FormField>
                <FormField label="Produk Olahan Sekunder" required>
                  <Input
                    value={editingComm.secondaryProcessed}
                    onChange={(e) =>
                      setEditingComm({ ...editingComm, secondaryProcessed: e.target.value })
                    }
                    required
                  />
                </FormField>
              </div>
            </FormSection>

            <FormSection title="Harga Acuan & Potensi">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <FormField label="Harga Bahan Baku" hint="Rp Juta/Ton" required>
                  <Input
                    type="number"
                    step="0.1"
                    min={0}
                    className="font-mono-num"
                    value={editingComm.basePricePerTonMillion}
                    onChange={(e) =>
                      setEditingComm({
                        ...editingComm,
                        basePricePerTonMillion: Number(e.target.value),
                      })
                    }
                    required
                  />
                </FormField>
                <FormField label="Harga Hasil Olahan" hint="Rp Juta/Ton" required>
                  <Input
                    type="number"
                    step="0.1"
                    min={0}
                    className="font-mono-num"
                    value={editingComm.processedPricePerTonMillion}
                    onChange={(e) =>
                      setEditingComm({
                        ...editingComm,
                        processedPricePerTonMillion: Number(e.target.value),
                      })
                    }
                    required
                  />
                </FormField>
                <FormField label="Potensi Pengembangan" className="sm:col-span-2">
                  <Select
                    value={editingComm.developmentPotential}
                    onChange={(e) =>
                      setEditingComm({
                        ...editingComm,
                        developmentPotential: e.target.value as DevelopmentPotential,
                      })
                    }
                  >
                    <option value="Sangat Tinggi">Sangat Tinggi</option>
                    <option value="Tinggi">Tinggi</option>
                    <option value="Sedang">Sedang</option>
                  </Select>
                </FormField>
                <FormField label="Catatan Strategis Pengembangan" className="sm:col-span-2">
                  <Textarea
                    rows={3}
                    value={editingComm.potentialNote}
                    onChange={(e) =>
                      setEditingComm({ ...editingComm, potentialNote: e.target.value })
                    }
                  />
                </FormField>
              </div>
            </FormSection>

            <FormActions>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-xl"
                onClick={() => setCommModalOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" variant="emerald" size="sm" className="rounded-xl px-5">
                Simpan Komoditas
              </Button>
            </FormActions>
          </form>
        )}
      </ModalDialog>

      {/* MODAL: TAMBAH / EDIT INDUSTRI */}
      <ModalDialog
        open={indModalOpen}
        onClose={() => setIndModalOpen(false)}
        title={editingIndId ? 'Edit Industri Pengolahan' : 'Tambah Industri Pengolahan Baru'}
        description="Lengkapi profil lokasi, komoditas olahan, kapasitas tahunan, dan status operasional unit."
      >
        <form onSubmit={saveIndustry} className="space-y-5">
          <FormSection title="Identitas & Lokasi Industri">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <FormField label="Nama Industri / Sentra IKM" required className="sm:col-span-2">
                <Input
                  value={indForm.name}
                  onChange={(e) => setIndForm({ ...indForm, name: e.target.value })}
                  placeholder="Contoh: PT Banten Agro Industri"
                  required
                />
              </FormField>
              <FormField label="Kabupaten / Kota" required>
                <Select
                  value={indForm.regionCode}
                  onChange={(e) =>
                    setIndForm({ ...indForm, regionCode: e.target.value as RegionCode })
                  }
                >
                  {dataset.regions.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Komoditas Utama" required>
                <Select
                  value={indForm.commodityId}
                  onChange={(e) => {
                    const cid = e.target.value as CommodityId;
                    const meta = dataset.commodities.find((c) => c.id === cid);
                    setIndForm({
                      ...indForm,
                      commodityId: cid,
                      processedProduct: meta?.primaryProcessed ?? indForm.processedProduct,
                    });
                  }}
                >
                  {dataset.commodities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Produk Olahan" required>
                <Input
                  value={indForm.processedProduct}
                  onChange={(e) => setIndForm({ ...indForm, processedProduct: e.target.value })}
                  required
                />
              </FormField>
              <FormField label="Skala Usaha">
                <Select
                  value={indForm.scale}
                  onChange={(e) =>
                    setIndForm({
                      ...indForm,
                      scale: e.target.value as ProcessingIndustryUnit['scale'],
                    })
                  }
                >
                  <option value="Besar">Besar</option>
                  <option value="Menengah">Menengah</option>
                  <option value="IKM / Sentra">IKM / Sentra</option>
                </Select>
              </FormField>
            </div>
          </FormSection>

          <FormSection title="Kapasitas & Operasional">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <FormField label="Kapasitas Tahunan" hint="Ton" required>
                <Input
                  type="number"
                  min={0}
                  className="font-mono-num"
                  value={indForm.annualCapacityTon}
                  onChange={(e) =>
                    setIndForm({ ...indForm, annualCapacityTon: Number(e.target.value) })
                  }
                  required
                />
              </FormField>
              <FormField label="Utilisasi" hint="%" required>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  className="font-mono-num"
                  value={indForm.utilizationPct}
                  onChange={(e) =>
                    setIndForm({ ...indForm, utilizationPct: Number(e.target.value) })
                  }
                  required
                />
              </FormField>
              <FormField label="Tenaga Kerja" hint="Orang" required>
                <Input
                  type="number"
                  min={0}
                  className="font-mono-num"
                  value={indForm.workforce}
                  onChange={(e) => setIndForm({ ...indForm, workforce: Number(e.target.value) })}
                  required
                />
              </FormField>
              <FormField label="Status Operasional">
                <Select
                  value={indForm.status}
                  onChange={(e) =>
                    setIndForm({
                      ...indForm,
                      status: e.target.value as ProcessingIndustryUnit['status'],
                    })
                  }
                >
                  <option value="Beroperasi Optimal">Beroperasi Optimal</option>
                  <option value="Ekspansi Kapasitas">Ekspansi Kapasitas</option>
                  <option value="Perlu Kemitraan Hulu">Perlu Kemitraan Hulu</option>
                </Select>
              </FormField>
            </div>
          </FormSection>

          <FormActions>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-xl"
              onClick={() => setIndModalOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" variant="emerald" size="sm" className="rounded-xl px-5">
              {editingIndId ? 'Simpan Industri' : 'Tambahkan Industri'}
            </Button>
          </FormActions>
        </form>
      </ModalDialog>

      {/* MODAL: EDIT PROFIL WILAYAH */}
      <ModalDialog
        open={regModalOpen}
        onClose={() => setRegModalOpen(false)}
        title={`Edit Profil Wilayah: ${editingRegion?.name ?? ''}`}
        description="Informasi ini ditampilkan pada panel detail Peta Persebaran Provinsi Banten."
        maxWidthClass="max-w-lg"
      >
        {editingRegion && (
          <form onSubmit={saveRegionEdit} className="space-y-4">
            <FormSection title="Profil Sentra Hilirisasi">
              <FormField label="Nama Klaster / Sentra Industri Wilayah" required>
                <Input
                  value={editingRegion.industrialHubName}
                  onChange={(e) =>
                    setEditingRegion({ ...editingRegion, industrialHubName: e.target.value })
                  }
                  required
                />
              </FormField>
              <FormField label="Komoditas Unggulan" hint="Pisah koma" required>
                <Input
                  value={regTopCommoditiesText}
                  onChange={(e) => setRegTopCommoditiesText(e.target.value)}
                  required
                />
              </FormField>
              <FormField label="Catatan Strategis Wilayah">
                <Textarea
                  rows={3}
                  value={editingRegion.strategicNote}
                  onChange={(e) =>
                    setEditingRegion({ ...editingRegion, strategicNote: e.target.value })
                  }
                />
              </FormField>
            </FormSection>
            <FormActions>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-xl"
                onClick={() => setRegModalOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" variant="emerald" size="sm" className="rounded-xl px-5">
                Simpan Profil
              </Button>
            </FormActions>
          </form>
        )}
      </ModalDialog>

      {/* MODAL: KONFIRMASI RESET */}
      <ModalDialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Konfirmasi Reset Data Simulasi"
        description="Tindakan ini akan mengembalikan seluruh data produksi, komoditas, industri, dan profil wilayah ke dataset simulasi awal."
        maxWidthClass="max-w-md"
      >
        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setConfirmResetOpen(false)}>
            Batal
          </Button>
          <Button
            variant="default"
            className="bg-rose-600 hover:bg-rose-700 dark:bg-rose-600 dark:hover:bg-rose-500"
            onClick={handleConfirmReset}
          >
            Ya, Reset Data Awal
          </Button>
        </div>
      </ModalDialog>
    </div>
  );
}
