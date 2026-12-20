import { Calendar, MapPin, Package, RotateCcw, SlidersHorizontal, Wheat } from 'lucide-react';
import {
  AVAILABLE_YEARS,
  COMMODITIES,
  MONTH_NAMES,
  REGIONS,
} from '@/data/mockHilirisasiData';
import { getAvailableProcessedProducts } from '@/services/hilirisasiService';
import type {
  CommodityId,
  CommodityMeta,
  DashboardFilters,
  RegionCode,
  RegionMeta,
} from '@/types/hilirisasi';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';

interface GlobalFilterBarProps {
  filters: DashboardFilters;
  onChange: (next: DashboardFilters) => void;
  onReset: () => void;
  commodities?: CommodityMeta[];
  regions?: RegionMeta[];
}

export function GlobalFilterBar({
  filters,
  onChange,
  onReset,
  commodities = COMMODITIES,
  regions = REGIONS,
}: GlobalFilterBarProps) {
  const processedOptions = getAvailableProcessedProducts(filters.commodityId, commodities);

  const hasActiveFilter =
    filters.year !== 2025 ||
    filters.month !== 'all' ||
    filters.regionCode !== 'all' ||
    filters.commodityId !== 'all' ||
    filters.processedProduct !== 'all';

  return (
    <section
      aria-label="Filter Global Dashboard"
      className="rounded-2xl border border-slate-200/80 bg-white/90 p-3.5 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0B1728]/90 sm:px-5 sm:py-4"
    >
      <div className="flex flex-col gap-3.5 xl:flex-row xl:items-center xl:justify-between">
        {/* Left: Year Segmented Control + Context Icon */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-[#0F2942] dark:bg-slate-800 dark:text-emerald-400">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
            <span className="whitespace-nowrap">Parameter Data</span>
          </div>

          <div
            role="group"
            aria-label="Pilih Tahun"
            className="inline-flex items-center rounded-xl bg-slate-100 p-1 dark:bg-slate-900"
          >
            {AVAILABLE_YEARS.map((yr) => {
              const active = filters.year === yr;
              return (
                <button
                  key={yr}
                  type="button"
                  onClick={() => onChange({ ...filters, year: yr })}
                  className={`rounded-lg px-3 py-1.5 font-mono-num text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#0F2942] text-white shadow-xs dark:bg-emerald-600'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {yr}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: 4 Sleek Filter Dropdowns + Reset */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 xl:flex xl:flex-1 xl:items-center xl:justify-end">
          <div className="min-w-[155px] xl:max-w-[175px]">
            <label htmlFor="filter-bulan" className="sr-only">
              Bulan
            </label>
            <div className="relative">
              <Calendar
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 z-10"
                aria-hidden="true"
              />
              <Select
                id="filter-bulan"
                className="h-9 pl-8 text-xs rounded-xl bg-slate-50/70 dark:bg-slate-900/70"
                value={String(filters.month)}
                onChange={(e) =>
                  onChange({
                    ...filters,
                    month: e.target.value === 'all' ? 'all' : Number(e.target.value),
                  })
                }
              >
                <option value="all">Semua Bulan</option>
                {MONTH_NAMES.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="min-w-[175px] xl:max-w-[200px]">
            <label htmlFor="filter-wilayah" className="sr-only">
              Kabupaten / Kota
            </label>
            <div className="relative">
              <MapPin
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 z-10"
                aria-hidden="true"
              />
              <Select
                id="filter-wilayah"
                className="h-9 pl-8 text-xs rounded-xl bg-slate-50/70 dark:bg-slate-900/70"
                value={filters.regionCode}
                onChange={(e) =>
                  onChange({
                    ...filters,
                    regionCode: e.target.value as RegionCode | 'all',
                  })
                }
              >
                <option value="all">Seluruh Banten ({regions.length} Kab/Kota)</option>
                {regions.map((reg) => (
                  <option key={reg.code} value={reg.code}>
                    {reg.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="min-w-[165px] xl:max-w-[190px]">
            <label htmlFor="filter-komoditas" className="sr-only">
              Jenis Komoditas
            </label>
            <div className="relative">
              <Wheat
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 z-10"
                aria-hidden="true"
              />
              <Select
                id="filter-komoditas"
                className="h-9 pl-8 text-xs rounded-xl bg-slate-50/70 dark:bg-slate-900/70"
                value={filters.commodityId}
                onChange={(e) => {
                  const nextCommodity = e.target.value as CommodityId | 'all';
                  onChange({
                    ...filters,
                    commodityId: nextCommodity,
                    processedProduct: 'all',
                  });
                }}
              >
                <option value="all">Semua Komoditas</option>
                {commodities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="min-w-[175px] xl:max-w-[210px]">
            <label htmlFor="filter-olahan" className="sr-only">
              Jenis Produk Olahan
            </label>
            <div className="relative">
              <Package
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 z-10"
                aria-hidden="true"
              />
              <Select
                id="filter-olahan"
                className="h-9 pl-8 text-xs rounded-xl bg-slate-50/70 dark:bg-slate-900/70"
                value={filters.processedProduct}
                onChange={(e) =>
                  onChange({
                    ...filters,
                    processedProduct: e.target.value,
                  })
                }
              >
                <option value="all">Semua Produk Olahan</option>
                {processedOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {hasActiveFilter && (
            <Button
              variant="outline"
              size="sm"
              onClick={onReset}
              className="h-9 rounded-xl px-3 text-xs border-slate-200 dark:border-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
