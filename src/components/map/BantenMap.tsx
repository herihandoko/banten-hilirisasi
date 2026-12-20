import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { BANTEN_GEOJSON, type BantenFeatureProperties } from '@/data/bantenGeoJson';
import { REGIONS } from '@/data/mockHilirisasiData';
import type { RegionSummaryStat } from '@/services/hilirisasiService';
import type { RegionCode, RegionMeta } from '@/types/hilirisasi';
import { formatCurrencyMiliar, formatNumber, formatPercent } from '@/lib/utils';
import { Crosshair, Factory, MapPin, Sprout, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface BantenMapProps {
  regionStats: RegionSummaryStat[];
  selectedRegion: RegionCode | 'all';
  onSelectRegion: (code: RegionCode) => void;
  onApplyRegionFilter?: (code: RegionCode) => void;
  isDark: boolean;
  height?: number;
  regions?: RegionMeta[];
}

type MapMetricMode = 'production' | 'hilirisasi' | 'balance';

function lerpHex(hexA: string, hexB: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const rA = (a >> 16) & 255;
  const gA = (a >> 8) & 255;
  const bA = a & 255;
  const rB = (b >> 16) & 255;
  const gB = (b >> 8) & 255;
  const bB = b & 255;
  const r = Math.round(rA + (rB - rA) * clamped);
  const g = Math.round(gA + (gB - gA) * clamped);
  const bl = Math.round(bA + (bB - bA) * clamped);
  return `#${((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1)}`;
}

function getEmeraldGradientColor(ratio: number): string {
  const stops: Array<[number, string]> = [
    [0.0, '#b9f3dc'],
    [0.2, '#78dbb6'],
    [0.45, '#19b380'],
    [0.72, '#058c64'],
    [1.0, '#04553f'],
  ];
  const clamped = Math.max(0, Math.min(1, ratio));
  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, c0] = stops[i];
    const [t1, c1] = stops[i + 1];
    if (clamped >= t0 && clamped <= t1) {
      return lerpHex(c0, c1, (clamped - t0) / (t1 - t0));
    }
  }
  return stops[stops.length - 1][1];
}

function getChoroplethColor(
  stat: RegionSummaryStat | undefined,
  maxRawTon: number,
  minHilirisasi: number,
  maxHilirisasi: number,
  mode: MapMetricMode
): string {
  if (!stat) return '#b9f3dc';
  if (mode === 'balance') {
    if (stat.surplusDeficitTon >= 150000) return '#04553f';
    if (stat.surplusDeficitTon >= 0) return '#19b380';
    if (stat.surplusDeficitTon >= -100000) return '#f59e0b';
    return '#e11d48';
  }
  if (mode === 'hilirisasi') {
    const span = Math.max(1, maxHilirisasi - minHilirisasi);
    const ratio = (stat.hilirisasiRatePct - minHilirisasi) / span;
    return getEmeraldGradientColor(ratio);
  }
  // Use gentle square-root curve so mid-volume Kab. Serang & Kab. Tangerang clearly differentiate from tiny cities
  const rawRatio = maxRawTon > 0 ? Math.max(0, stat.rawTon / maxRawTon) : 0;
  return getEmeraldGradientColor(Math.pow(rawRatio, 0.55));
}

export function BantenMap({
  regionStats,
  selectedRegion,
  onSelectRegion,
  onApplyRegionFilter,
  isDark,
  height = 420,
  regions = REGIONS,
}: BantenMapProps) {
  const [metricMode, setMetricMode] = useState<MapMetricMode>('production');
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const geoLayerRef = useRef<L.GeoJSON | null>(null);
  const labelLayerRef = useRef<L.LayerGroup | null>(null);
  const hasFittedInitialRef = useRef(false);
  const onSelectRef = useRef(onSelectRegion);
  onSelectRef.current = onSelectRegion;

  const statsByCode = useMemo(() => {
    const map = new Map<RegionCode, RegionSummaryStat>();
    for (const s of regionStats) map.set(s.code, s);
    return map;
  }, [regionStats]);

  const maxRawTon = useMemo(
    () => Math.max(1, ...regionStats.map((s) => s.rawTon)),
    [regionStats]
  );

  const { minHilirisasi, maxHilirisasi } = useMemo(() => {
    if (regionStats.length === 0) return { minHilirisasi: 0, maxHilirisasi: 100 };
    const vals = regionStats.map((s) => s.hilirisasiRatePct);
    return { minHilirisasi: Math.min(...vals), maxHilirisasi: Math.max(...vals) };
  }, [regionStats]);

  const inspectedCode: RegionCode =
    selectedRegion === 'all' ? 'KAB_PANDEGLANG' : selectedRegion;
  const inspectedStat = statsByCode.get(inspectedCode) ?? regionStats[0];
  const inspectedMeta = regions.find((r) => r.code === inspectedCode) ?? regions[0];

  const fitBantenBounds = () => {
    const map = mapInstanceRef.current;
    const layer = geoLayerRef.current;
    if (!map || !layer) return;
    const bounds = layer.getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [26, 26], animate: true });
    }
  };

  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el) return;

    const map = L.map(el, {
      center: [-6.45, 106.0],
      zoom: 9,
      minZoom: 7.5,
      maxZoom: 12,
      zoomSnap: 0.1,
      zoomDelta: 0.5,
      zoomControl: true,
      scrollWheelZoom: false,
      attributionControl: false,
    });

    mapInstanceRef.current = map;

    const settleTimer = window.setTimeout(() => {
      map.invalidateSize();
      const layer = geoLayerRef.current;
      if (layer) {
        const bounds = layer.getBounds();
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [26, 26], animate: false });
        }
      }
    }, 150);

    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });
    observer.observe(el);

    return () => {
      window.clearTimeout(settleTimer);
      observer.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      hasFittedInitialRef.current = false;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (geoLayerRef.current) {
      geoLayerRef.current.remove();
      geoLayerRef.current = null;
    }
    if (labelLayerRef.current) {
      labelLayerRef.current.remove();
      labelLayerRef.current = null;
    }

    const labelsGroup = L.layerGroup();

    const layer = L.geoJSON(BANTEN_GEOJSON as unknown as GeoJSON.GeoJsonObject, {
      style: (feature) => {
        const props = feature?.properties as BantenFeatureProperties | undefined;
        const code = props?.code;
        const stat = code ? statsByCode.get(code) : undefined;
        const isSelected = code === inspectedCode;

        return {
          fillColor: getChoroplethColor(stat, maxRawTon, minHilirisasi, maxHilirisasi, metricMode),
          weight: isSelected ? 2.4 : 1.5,
          opacity: 1,
          color: isSelected
            ? isDark
              ? '#34D399'
              : '#0F2942'
            : isDark
            ? '#0B1D33'
            : '#FFFFFF',
          fillOpacity: 1,
          lineJoin: 'round',
        };
      },
      onEachFeature: (feature, featureLayer) => {
        const props = feature.properties as BantenFeatureProperties;
        const stat = statsByCode.get(props.code);
        const isSelected = props.code === inspectedCode;

        if (stat) {
          const isSurplus = stat.surplusDeficitTon >= 0;
          featureLayer.bindTooltip(
            `<div style="min-width:185px;">
              <div style="font-weight:700;font-size:12px;margin-bottom:4px;">${stat.name}</div>
              <div style="display:flex;justify-content:space-between;gap:12px;font-size:11px;opacity:0.95;">
                <span>Produksi:</span>
                <strong style="font-family:'IBM Plex Mono',monospace;">${formatNumber(stat.rawTon)} t</strong>
              </div>
              <div style="display:flex;justify-content:space-between;gap:12px;font-size:11px;opacity:0.95;margin-top:2px;">
                <span>Hasil Olahan:</span>
                <strong style="font-family:'IBM Plex Mono',monospace;color:#34D399;">${formatNumber(stat.processedTon)} t</strong>
              </div>
              <div style="display:flex;justify-content:space-between;gap:12px;font-size:11px;opacity:0.95;margin-top:2px;">
                <span>Hilirisasi:</span>
                <strong style="font-family:'IBM Plex Mono',monospace;">${formatPercent(stat.hilirisasiRatePct)}</strong>
              </div>
              <div style="display:flex;justify-content:space-between;gap:12px;font-size:11px;opacity:0.95;margin-top:2px;">
                <span>Neraca:</span>
                <strong style="font-family:'IBM Plex Mono',monospace;color:${isSurplus ? '#34D399' : '#FDA4AF'};">${isSurplus ? '+' : ''}${formatNumber(stat.surplusDeficitTon)} t</strong>
              </div>
            </div>`,
            {
              sticky: true,
              direction: 'top',
              className: 'banten-map-tooltip',
            }
          );
        }

        featureLayer.on({
          click: () => {
            onSelectRef.current(props.code);
          },
          mouseover: (e) => {
            const target = e.target as L.Path;
            target.setStyle({
              weight: 2.6,
              color: isDark ? '#34D399' : '#0F2942',
            });
            target.bringToFront();
          },
          mouseout: () => {
            layer.resetStyle(featureLayer as L.Path);
            // Keep selected border on top after hover out
            if (isSelected) {
              (featureLayer as L.Path).bringToFront();
            }
          },
        });

        // Permanent crisp haloed label matching executive choropleth style
        const halo = isDark
          ? '-1.5px -1.5px 0 rgba(7,23,38,0.92), 1.5px -1.5px 0 rgba(7,23,38,0.92), -1.5px 1.5px 0 rgba(7,23,38,0.92), 1.5px 1.5px 0 rgba(7,23,38,0.92), 0 0 4px rgba(7,23,38,0.85)'
          : '-1.5px -1.5px 0 rgba(255,255,255,0.95), 1.5px -1.5px 0 rgba(255,255,255,0.95), -1.5px 1.5px 0 rgba(255,255,255,0.95), 1.5px 1.5px 0 rgba(255,255,255,0.95), 0 0 4px rgba(255,255,255,0.9)';

        const labelIcon = L.divIcon({
          className: 'banten-region-label-icon',
          iconSize: [120, 20],
          iconAnchor: [60, 10],
          html: `<div style="
            text-align:center;
            font-size:10.5px;
            font-weight:${isSelected ? '800' : '700'};
            letter-spacing:-0.01em;
            line-height:1.1;
            color:${isDark ? (isSelected ? '#6EE7B7' : '#F8FAFC') : '#0F2942'};
            text-shadow:${halo};
            pointer-events:auto;
            cursor:pointer;
            white-space:nowrap;
          ">${props.shortName}</div>`,
        });

        const labelMarker = L.marker(props.labelCenter, {
          icon: labelIcon,
          zIndexOffset: isSelected ? 600 : 100,
        });
        labelMarker.on('click', () => {
          onSelectRef.current(props.code);
        });
        labelMarker.addTo(labelsGroup);
      },
    });

    layer.addTo(map);
    // Bring selected feature polygon to top so its outline is never clipped by neighbor borders
    layer.eachLayer((fl) => {
      const feature = (fl as L.Path & { feature?: { properties?: BantenFeatureProperties } }).feature;
      if (feature?.properties?.code === inspectedCode) {
        (fl as L.Path).bringToFront();
      }
    });
    labelsGroup.addTo(map);
    geoLayerRef.current = layer;
    labelLayerRef.current = labelsGroup;

    if (!hasFittedInitialRef.current) {
      const bounds = layer.getBounds();
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [26, 26], animate: false });
        hasFittedInitialRef.current = true;
      }
    }
  }, [statsByCode, maxRawTon, minHilirisasi, maxHilirisasi, inspectedCode, metricMode, isDark]);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch">
      <div className="lg:col-span-7 flex flex-col">
        <div
          className="relative w-full overflow-hidden rounded-2xl border border-slate-200/70 bg-[#EDF5F7] dark:border-slate-800 dark:bg-[#071726]"
          style={{ height }}
        >
          <div ref={mapContainerRef} className="h-full w-full" />

          {/* Floating Top-Right Map Metric Switcher & Reset View */}
          <div className="absolute top-2.5 right-2.5 z-[400] flex flex-wrap items-center gap-1.5">
            <div className="inline-flex items-center rounded-xl border border-slate-200/80 bg-white/90 p-0.5 shadow-xs backdrop-blur-md dark:border-slate-700 dark:bg-[#0B1728]/90">
              {[
                { id: 'production' as MapMetricMode, label: 'Produksi' },
                { id: 'hilirisasi' as MapMetricMode, label: 'Hilirisasi %' },
                { id: 'balance' as MapMetricMode, label: 'Neraca' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMetricMode(m.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    metricMode === m.id
                      ? 'bg-[#0F2942] text-white dark:bg-emerald-600'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={fitBantenBounds}
              title="Pusatkan Peta Provinsi Banten"
              className="inline-flex h-7 items-center gap-1 rounded-xl border border-slate-200/80 bg-white/90 px-2.5 text-[11px] font-semibold text-slate-700 shadow-xs backdrop-blur-md transition-colors hover:bg-white dark:border-slate-700 dark:bg-[#0B1728]/90 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Pusatkan</span>
            </button>
          </div>
        </div>

        {/* Clean Bottom Legend Strip matching GADM 4.1 Choropleth Layout */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-0.5 text-xs text-slate-600 dark:text-slate-400">
          {metricMode === 'balance' ? (
            <div className="flex flex-wrap items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-3.5 rounded-full bg-[#04553f]" /> Surplus Tinggi
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-3.5 rounded-full bg-[#19b380]" /> Surplus
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-3.5 rounded-full bg-[#f59e0b]" /> Defisit Ringan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-3.5 rounded-full bg-[#e11d48]" /> Defisit
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <span className="font-medium text-slate-600 dark:text-slate-300">Rendah</span>
              <span
                className="inline-block h-2.5 w-40 rounded-full sm:w-52"
                style={{
                  background:
                    'linear-gradient(90deg, #b9f3dc 0%, #78dbb6 25%, #19b380 52%, #058c64 78%, #04553f 100%)',
                }}
              />
              <span className="font-medium text-slate-600 dark:text-slate-300">Tinggi</span>
            </div>
          )}

          <span className="text-[11px] font-medium tracking-wide text-slate-500 dark:text-slate-400">
            GADM 4.1
          </span>
        </div>

        {/* Region Selector Buttons */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {regions.map((reg) => {
            const active = reg.code === inspectedCode;
            return (
              <button
                key={reg.code}
                type="button"
                onClick={() => onSelectRegion(reg.code)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#0F2942] bg-[#0F2942] text-white dark:border-emerald-500 dark:bg-emerald-600'
                    : 'border-slate-200/80 bg-slate-50/70 text-slate-600 hover:bg-white hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {reg.shortName}
              </button>
            );
          })}
        </div>
      </div>

      {/* Region Detail Panel */}
      <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/60 p-5 dark:border-slate-800 dark:bg-slate-900/40">
        {inspectedStat && (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Profil Wilayah Terpilih</span>
                </div>
                <h4 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
                  {inspectedStat.name}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {inspectedMeta.industrialHubName}
                </p>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Hilirisasi</div>
                <div className="font-mono-num text-xl font-bold text-emerald-600 dark:text-emerald-400">
                  {formatPercent(inspectedStat.hilirisasiRatePct)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5 border-y border-slate-200/80 py-3.5 dark:border-slate-800">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Produksi Bahan Baku</div>
                <div className="mt-0.5 font-mono-num text-base font-bold text-slate-900 dark:text-slate-100">
                  {formatNumber(inspectedStat.rawTon)} ton
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Produksi Hasil Olahan</div>
                <div className="mt-0.5 font-mono-num text-base font-bold text-emerald-600 dark:text-emerald-400">
                  {formatNumber(inspectedStat.processedTon)} ton
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Industri Pengolahan</div>
                <div className="mt-0.5 flex items-center gap-1.5 font-mono-num text-base font-bold text-slate-900 dark:text-slate-100">
                  <Factory className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span>{formatNumber(inspectedStat.processingUnits)} unit</span>
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Nilai Ekonomi</div>
                <div className="mt-0.5 font-mono-num text-base font-bold text-slate-900 dark:text-slate-100">
                  {formatCurrencyMiliar(inspectedStat.economicMiliar)}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <Sprout className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>Komoditas Unggulan</span>
                </div>
                <div className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  {inspectedMeta.topCommodities.join(' · ')}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <TrendingUp className="h-3.5 w-3.5 text-[#0F2942] dark:text-sky-400" aria-hidden="true" />
                  <span>Neraca & Potensi Hilirisasi</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {inspectedStat.surplusDeficitTon >= 0
                    ? `Surplus pasokan hulu +${formatNumber(inspectedStat.surplusDeficitTon)} ton. `
                    : `Defisit pasokan hulu ${formatNumber(inspectedStat.surplusDeficitTon)} ton (dipasok dari kabupaten sentra). `}
                  {inspectedStat.potentialNote}
                </p>
              </div>
            </div>
          </div>
        )}

        {onApplyRegionFilter && (
          <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-200/80 pt-3.5 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {selectedRegion === inspectedCode
                ? 'Filter wilayah aktif di seluruh grafik'
                : 'Sinkronkan wilayah ini ke dashboard'}
            </span>
            <Button
              size="sm"
              className="rounded-xl"
              variant={selectedRegion === inspectedCode ? 'emerald' : 'default'}
              onClick={() => onApplyRegionFilter(inspectedCode)}
            >
              {selectedRegion === inspectedCode ? 'Tampilkan Semua' : 'Filter Wilayah Ini'}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
