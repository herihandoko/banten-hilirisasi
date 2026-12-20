import { useEffect, useRef } from 'react';
import * as echarts from 'echarts';
import type { EChartsOption } from 'echarts';
import { cn } from '@/lib/utils';

interface EChartBoxProps {
  option: EChartsOption;
  isDark: boolean;
  height?: number | string;
  className?: string;
  onChartClick?: (params: unknown) => void;
}

export function EChartBox({
  option,
  isDark,
  height = 300,
  className,
  onChartClick,
}: EChartBoxProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const clickHandlerRef = useRef(onChartClick);
  clickHandlerRef.current = onChartClick;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const instance = echarts.init(el, undefined, { renderer: 'svg' });
    chartRef.current = instance;

    instance.on('click', (params) => {
      if (clickHandlerRef.current) {
        clickHandlerRef.current(params);
      }
    });

    const observer = new ResizeObserver(() => {
      instance.resize();
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
      instance.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    const instance = chartRef.current;
    if (!instance) return;

    const textColor = isDark ? '#CBD5E1' : '#475569';
    const borderColor = isDark ? '#1E3A5F' : '#E2E8F0';
    const tooltipBg = isDark ? '#0F2137' : '#0F2942';

    const themedOption: EChartsOption = {
      backgroundColor: 'transparent',
      textStyle: {
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        color: textColor,
      },
      tooltip: {
        backgroundColor: tooltipBg,
        borderColor: borderColor,
        borderWidth: 1,
        textStyle: {
          color: '#F8FAFC',
          fontSize: 12,
          fontFamily: "'Plus Jakarta Sans', sans-serif",
        },
        padding: [10, 12],
        ...(typeof option.tooltip === 'object' && !Array.isArray(option.tooltip)
          ? option.tooltip
          : {}),
      },
      ...option,
    };

    // Preserve merged tooltip styling when option provides custom tooltip fields
    if (option.tooltip && typeof option.tooltip === 'object' && !Array.isArray(option.tooltip)) {
      themedOption.tooltip = {
        backgroundColor: tooltipBg,
        borderColor: borderColor,
        borderWidth: 1,
        textStyle: {
          color: '#F8FAFC',
          fontSize: 12,
          fontFamily: "'Plus Jakarta Sans', sans-serif",
        },
        padding: [10, 12],
        ...option.tooltip,
      };
    }

    instance.setOption(themedOption, { notMerge: true });
  }, [option, isDark]);

  return (
    <div
      ref={containerRef}
      style={{ height: typeof height === 'number' ? `${height}px` : height }}
      className={cn('w-full min-h-[220px]', className)}
    />
  );
}
