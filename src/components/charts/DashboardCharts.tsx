import { useMemo } from 'react';
import * as echarts from 'echarts';
import type { EChartsOption } from 'echarts';
import { EChartBox } from '@/components/charts/EChartBox';
import { formatCurrencyMiliar, formatNumber } from '@/lib/utils';

interface MonthlyPoint {
  monthNum: number;
  label: string;
  rawTon: number;
  processedTon: number;
  demandTon: number;
  economicMiliar: number;
  isSelectedMonth?: boolean;
}

interface CommodityPoint {
  id: string;
  name: string;
  category: string;
  rawTon: number;
  processedTon: number;
  demandTon: number;
  economicMiliar: number;
  hilirisasiRatePct: number;
}

interface CategoryPoint {
  category: string;
  rawTon: number;
  processedTon: number;
}

export function MonthlyProductionLineChart({
  data,
  isDark,
  height = 310,
}: {
  data: MonthlyPoint[];
  isDark: boolean;
  height?: number;
}) {
  const option = useMemo<EChartsOption>(() => {
    const axisLabelColor = isDark ? '#94A3B8' : '#64748B';
    const splitLineColor = isDark ? 'rgba(148,163,184,0.10)' : 'rgba(15,23,42,0.06)';

    return {
      tooltip: {
        trigger: 'axis',
        formatter: (params: unknown) => {
          const items = Array.isArray(params) ? params : [];
          if (!items.length) return '';
          const title = (items[0] as { axisValueLabel?: string }).axisValueLabel ?? '';
          const lines = items
            .map((item) => {
              const it = item as { marker: string; seriesName: string; value: number };
              return `<div style="display:flex;justify-content:space-between;gap:16px;margin-top:5px;">
                <span>${it.marker} ${it.seriesName}</span>
                <strong style="font-family:'IBM Plex Mono',monospace;">${formatNumber(it.value)} ton</strong>
              </div>`;
            })
            .join('');
          return `<div style="font-weight:600;margin-bottom:4px;font-size:12px;">Bulan ${title}</div>${lines}`;
        },
      },
      legend: {
        top: 0,
        right: 0,
        textStyle: { color: axisLabelColor, fontSize: 12 },
        itemWidth: 12,
        itemHeight: 8,
        icon: 'roundRect',
      },
      grid: { top: 40, left: 12, right: 16, bottom: 8, containLabel: true },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: data.map((d) => d.label),
        axisLine: { lineStyle: { color: splitLineColor } },
        axisTick: { show: false },
        axisLabel: { color: axisLabelColor, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: splitLineColor, type: 'dashed' } },
        axisLabel: {
          color: axisLabelColor,
          fontSize: 11,
          formatter: (val: number) =>
            val >= 1000 ? `${formatNumber(val / 1000, 0)} rb` : `${val}`,
        },
      },
      series: [
        {
          name: 'Bahan Baku',
          type: 'line',
          smooth: 0.4,
          symbol: 'circle',
          symbolSize: 6,
          showSymbol: false,
          data: data.map((d) => d.rawTon),
          lineStyle: { width: 2.5, color: isDark ? '#60A5FA' : '#0F2942' },
          itemStyle: { color: isDark ? '#60A5FA' : '#0F2942' },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: isDark ? 'rgba(96, 165, 250, 0.24)' : 'rgba(15, 41, 66, 0.16)' },
              { offset: 1, color: 'rgba(15, 41, 66, 0.00)' },
            ]),
          },
        },
        {
          name: 'Hasil Olahan',
          type: 'line',
          smooth: 0.4,
          symbol: 'circle',
          symbolSize: 6,
          showSymbol: false,
          data: data.map((d) => d.processedTon),
          lineStyle: { width: 2.5, color: '#10B981' },
          itemStyle: { color: '#10B981' },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(16, 185, 129, 0.26)' },
              { offset: 1, color: 'rgba(16, 185, 129, 0.00)' },
            ]),
          },
        },
        {
          name: 'Kebutuhan Pangan',
          type: 'line',
          smooth: 0.4,
          symbol: 'none',
          data: data.map((d) => d.demandTon),
          lineStyle: { width: 2, type: 'dashed', color: '#F59E0B' },
          itemStyle: { color: '#F59E0B' },
        },
      ],
    };
  }, [data, isDark]);

  return <EChartBox option={option} isDark={isDark} height={height} />;
}

export function CommodityComparisonBarChart({
  data,
  isDark,
  height = 310,
}: {
  data: CommodityPoint[];
  isDark: boolean;
  height?: number;
}) {
  const option = useMemo<EChartsOption>(() => {
    const sorted = [...data].sort((a, b) => b.rawTon - a.rawTon);
    const axisLabelColor = isDark ? '#94A3B8' : '#64748B';
    const splitLineColor = isDark ? 'rgba(148,163,184,0.10)' : 'rgba(15,23,42,0.06)';

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: unknown) => {
          const items = Array.isArray(params) ? params : [];
          if (!items.length) return '';
          const idx = (items[0] as { dataIndex: number }).dataIndex;
          const row = sorted[idx];
          if (!row) return '';
          return `
            <div style="font-weight:600;margin-bottom:4px;">${row.name}</div>
            <div style="font-size:11px;color:#94A3B8;margin-bottom:6px;">${row.category}</div>
            <div style="display:flex;justify-content:space-between;gap:16px;">
              <span>Produksi Bahan Baku</span>
              <strong style="font-family:'IBM Plex Mono',monospace;">${formatNumber(row.rawTon)} ton</strong>
            </div>
            <div style="display:flex;justify-content:space-between;gap:16px;margin-top:3px;">
              <span>Hasil Olahan</span>
              <strong style="font-family:'IBM Plex Mono',monospace;color:#34D399;">${formatNumber(row.processedTon)} ton</strong>
            </div>
            <div style="display:flex;justify-content:space-between;gap:16px;margin-top:3px;">
              <span>Tingkat Hilirisasi</span>
              <strong style="font-family:'IBM Plex Mono',monospace;">${formatNumber(row.hilirisasiRatePct, 1)}%</strong>
            </div>
          `;
        },
      },
      legend: {
        top: 0,
        right: 0,
        textStyle: { color: axisLabelColor, fontSize: 12 },
        icon: 'roundRect',
        itemWidth: 12,
        itemHeight: 8,
      },
      grid: { top: 40, left: 12, right: 12, bottom: 10, containLabel: true },
      xAxis: {
        type: 'category',
        data: sorted.map((d) => d.name),
        axisLine: { lineStyle: { color: splitLineColor } },
        axisTick: { show: false },
        axisLabel: {
          color: axisLabelColor,
          fontSize: 11,
          interval: 0,
          rotate: sorted.length > 6 ? 18 : 0,
        },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: splitLineColor, type: 'dashed' } },
        axisLabel: {
          color: axisLabelColor,
          fontSize: 11,
          formatter: (val: number) =>
            val >= 1000 ? `${formatNumber(val / 1000, 0)} rb` : `${val}`,
        },
      },
      series: [
        {
          name: 'Bahan Baku',
          type: 'bar',
          barMaxWidth: 20,
          itemStyle: {
            color: isDark ? '#3B82F6' : '#0F2942',
            borderRadius: [6, 6, 0, 0],
          },
          data: sorted.map((d) => d.rawTon),
        },
        {
          name: 'Hasil Olahan',
          type: 'bar',
          barMaxWidth: 20,
          itemStyle: {
            color: '#10B981',
            borderRadius: [6, 6, 0, 0],
          },
          data: sorted.map((d) => d.processedTon),
        },
      ],
    };
  }, [data, isDark]);

  return <EChartBox option={option} isDark={isDark} height={height} />;
}

export function CategoryShareDonutChart({
  data,
  isDark,
  height = 310,
}: {
  data: CategoryPoint[];
  isDark: boolean;
  height?: number;
}) {
  const option = useMemo<EChartsOption>(() => {
    const palette = isDark
      ? ['#3B82F6', '#10B981', '#F59E0B', '#38BDF8']
      : ['#0F2942', '#059669', '#0284C7', '#D97706'];
    const labelColor = isDark ? '#CBD5E1' : '#334155';
    const total = data.reduce((s, d) => s + d.rawTon, 0);

    return {
      tooltip: {
        trigger: 'item',
        formatter: (params: unknown) => {
          const p = params as { name: string; value: number; percent: number };
          return `
            <div style="font-weight:600;margin-bottom:4px;">${p.name}</div>
            <div>Volume: <strong style="font-family:'IBM Plex Mono',monospace;">${formatNumber(p.value)} ton</strong></div>
            <div>Kontribusi: <strong style="font-family:'IBM Plex Mono',monospace;">${p.percent}%</strong></div>
          `;
        },
      },
      legend: {
        bottom: 0,
        left: 'center',
        textStyle: { color: labelColor, fontSize: 11 },
        icon: 'circle',
        itemWidth: 9,
        itemHeight: 9,
      },
      series: [
        {
          name: 'Jenis Pangan',
          type: 'pie',
          radius: ['56%', '78%'],
          center: ['50%', '43%'],
          avoidLabelOverlap: true,
          itemStyle: {
            borderRadius: 8,
            borderColor: isDark ? '#0B1728' : '#FFFFFF',
            borderWidth: 3,
          },
          label: { show: false },
          color: palette,
          data: data.map((d) => ({
            name: d.category,
            value: d.rawTon,
          })),
        },
      ],
      graphic: [
        {
          type: 'text',
          left: 'center',
          top: '37%',
          style: {
            text:
              total >= 1000000
                ? `${formatNumber(total / 1000000, 2)} Jt`
                : `${formatNumber(total / 1000, 0)} rb`,
            fill: isDark ? '#F8FAFC' : '#0F2942',
            font: "700 22px 'IBM Plex Mono', monospace",
            textAlign: 'center',
          },
        },
        {
          type: 'text',
          left: 'center',
          top: '47%',
          style: {
            text: 'Ton Total',
            fill: isDark ? '#94A3B8' : '#64748B',
            font: "500 11px 'Plus Jakarta Sans', sans-serif",
            textAlign: 'center',
          },
        },
      ],
    };
  }, [data, isDark]);

  return <EChartBox option={option} isDark={isDark} height={height} />;
}

export function RawVsProcessedStackedChart({
  data,
  isDark,
  height = 310,
}: {
  data: CommodityPoint[];
  isDark: boolean;
  height?: number;
}) {
  const option = useMemo<EChartsOption>(() => {
    const sorted = [...data].sort((a, b) => b.rawTon - a.rawTon);
    const axisLabelColor = isDark ? '#94A3B8' : '#64748B';
    const splitLineColor = isDark ? 'rgba(148,163,184,0.10)' : 'rgba(15,23,42,0.06)';

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: unknown) => {
          const items = Array.isArray(params) ? params : [];
          if (!items.length) return '';
          const idx = (items[0] as { dataIndex: number }).dataIndex;
          const row = sorted[idx];
          if (!row) return '';
          const rawUnprocessed = Math.max(
            0,
            row.rawTon - Math.round(row.rawTon * (row.hilirisasiRatePct / 100))
          );
          return `
            <div style="font-weight:600;margin-bottom:6px;">${row.name}</div>
            <div style="display:flex;justify-content:space-between;gap:16px;">
              <span>Hasil Olahan Terproses</span>
              <strong style="font-family:'IBM Plex Mono',monospace;color:#34D399;">${formatNumber(row.processedTon)} ton</strong>
            </div>
            <div style="display:flex;justify-content:space-between;gap:16px;margin-top:3px;">
              <span>Bahan Baku Segar (Non-Olahan)</span>
              <strong style="font-family:'IBM Plex Mono',monospace;">${formatNumber(rawUnprocessed)} ton</strong>
            </div>
            <div style="display:flex;justify-content:space-between;gap:16px;margin-top:3px;">
              <span>Rasio Hilirisasi</span>
              <strong style="font-family:'IBM Plex Mono',monospace;">${formatNumber(row.hilirisasiRatePct, 1)}%</strong>
            </div>
          `;
        },
      },
      legend: {
        top: 0,
        right: 0,
        textStyle: { color: axisLabelColor, fontSize: 12 },
        icon: 'roundRect',
        itemWidth: 12,
        itemHeight: 8,
      },
      grid: { top: 40, left: 12, right: 12, bottom: 10, containLabel: true },
      xAxis: {
        type: 'category',
        data: sorted.map((d) => d.name),
        axisLine: { lineStyle: { color: splitLineColor } },
        axisTick: { show: false },
        axisLabel: {
          color: axisLabelColor,
          fontSize: 11,
          interval: 0,
          rotate: sorted.length > 6 ? 18 : 0,
        },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: splitLineColor, type: 'dashed' } },
        axisLabel: {
          color: axisLabelColor,
          fontSize: 11,
          formatter: (val: number) =>
            val >= 1000 ? `${formatNumber(val / 1000, 0)} rb` : `${val}`,
        },
      },
      series: [
        {
          name: 'Volume Hasil Olahan',
          type: 'bar',
          stack: 'total',
          barMaxWidth: 28,
          itemStyle: { color: '#059669' },
          data: sorted.map((d) => d.processedTon),
        },
        {
          name: 'Bahan Baku Segar',
          type: 'bar',
          stack: 'total',
          barMaxWidth: 28,
          itemStyle: {
            color: isDark ? '#253952' : '#DCE4EE',
            borderRadius: [6, 6, 0, 0],
          },
          data: sorted.map((d) =>
            Math.max(0, d.rawTon - Math.round(d.rawTon * (d.hilirisasiRatePct / 100)))
          ),
        },
      ],
    };
  }, [data, isDark]);

  return <EChartBox option={option} isDark={isDark} height={height} />;
}

export function EconomicPotentialHorizontalBarChart({
  data,
  isDark,
  height = 310,
}: {
  data: CommodityPoint[];
  isDark: boolean;
  height?: number;
}) {
  const option = useMemo<EChartsOption>(() => {
    const sorted = [...data].sort((a, b) => a.economicMiliar - b.economicMiliar);
    const axisLabelColor = isDark ? '#94A3B8' : '#64748B';
    const splitLineColor = isDark ? 'rgba(148,163,184,0.10)' : 'rgba(15,23,42,0.06)';

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: unknown) => {
          const items = Array.isArray(params) ? params : [];
          if (!items.length) return '';
          const idx = (items[0] as { dataIndex: number }).dataIndex;
          const row = sorted[idx];
          if (!row) return '';
          return `
            <div style="font-weight:600;margin-bottom:4px;">${row.name}</div>
            <div>Estimasi Nilai Ekonomi: <strong style="font-family:'IBM Plex Mono',monospace;color:#34D399;">${formatCurrencyMiliar(row.economicMiliar)}</strong></div>
            <div>Hasil Olahan: <strong style="font-family:'IBM Plex Mono',monospace;">${formatNumber(row.processedTon)} ton</strong></div>
          `;
        },
      },
      grid: { top: 10, left: 10, right: 24, bottom: 8, containLabel: true },
      xAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: splitLineColor, type: 'dashed' } },
        axisLabel: {
          color: axisLabelColor,
          fontSize: 11,
          formatter: (val: number) =>
            val >= 1000 ? `${formatNumber(val / 1000, 1)} T` : `${formatNumber(val)} M`,
        },
      },
      yAxis: {
        type: 'category',
        data: sorted.map((d) => d.name),
        axisLine: { lineStyle: { color: splitLineColor } },
        axisTick: { show: false },
        axisLabel: { color: isDark ? '#E2E8F0' : '#1E293B', fontSize: 11.5, fontWeight: 500 },
      },
      series: [
        {
          name: 'Nilai Ekonomi (Rp Miliar)',
          type: 'bar',
          barMaxWidth: 16,
          itemStyle: {
            borderRadius: [0, 8, 8, 0],
            color: (params: { dataIndex: number }) => {
              const ratio = (params.dataIndex + 1) / Math.max(1, sorted.length);
              if (ratio > 0.65) {
                return new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                  { offset: 0, color: '#059669' },
                  { offset: 1, color: '#34D399' },
                ]);
              }
              if (ratio > 0.35) {
                return new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                  { offset: 0, color: '#0F2942' },
                  { offset: 1, color: isDark ? '#3B82F6' : '#1D4ED8' },
                ]);
              }
              return isDark ? '#475569' : '#64748B';
            },
          },
          data: sorted.map((d) => d.economicMiliar),
        },
      ],
    };
  }, [data, isDark]);

  return <EChartBox option={option} isDark={isDark} height={height} />;
}
