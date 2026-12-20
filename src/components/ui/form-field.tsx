import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface FormSectionProps {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}

export function FormSection({
  title,
  description,
  children,
  className,
}: FormSectionProps) {
  return (
    <div className={cn('space-y-3.5', className)}>
      <div className="border-b border-slate-100 pb-2 dark:border-slate-800/80">
        <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#0F2942] dark:text-emerald-400">
          {title}
        </div>
        {description && (
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {description}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}

interface FormFieldProps {
  label: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
  className?: string;
}

export function FormField({
  label,
  required,
  hint,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
          {label}
          {required && <span className="ml-0.5 text-rose-500">*</span>}
        </label>
        {hint && (
          <span className="shrink-0 font-mono-num text-[10.5px] font-medium text-slate-400 dark:text-slate-500">
            {hint}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}

interface FormActionsProps {
  children: ReactNode;
  className?: string;
}

export function FormActions({ children, className }: FormActionsProps) {
  return (
    <div
      className={cn(
        'mt-5 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200/80 pt-4 dark:border-slate-800',
        className
      )}
    >
      {children}
    </div>
  );
}
