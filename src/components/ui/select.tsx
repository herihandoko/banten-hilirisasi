import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div className="relative">
        <select
          ref={ref}
          className={cn(
            'h-10 w-full appearance-none rounded-lg border border-slate-300/85 bg-white pl-3.5 pr-9 text-[13px] font-medium text-slate-900 shadow-[0_1px_1px_rgba(15,23,42,0.03)] transition-colors duration-150 hover:border-slate-400 focus-visible:border-[#0B6E52] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E52]/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100 dark:hover:border-slate-600 dark:focus-visible:border-emerald-500 cursor-pointer',
            className
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
      </div>
    );
  }
);
Select.displayName = 'Select';
