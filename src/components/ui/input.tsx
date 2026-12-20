import * as React from 'react';
import { cn } from '@/lib/utils';

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-10 w-full rounded-lg border border-slate-300/85 bg-white px-3.5 py-2 text-[13px] font-medium text-slate-900 shadow-[0_1px_1px_rgba(15,23,42,0.03)] placeholder:font-normal placeholder:text-slate-400 transition-colors duration-150 hover:border-slate-400 focus-visible:border-[#0B6E52] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E52]/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-slate-600 dark:focus-visible:border-emerald-500',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          'flex w-full rounded-lg border border-slate-300/85 bg-white px-3.5 py-2.5 text-[13px] leading-relaxed text-slate-900 shadow-[0_1px_1px_rgba(15,23,42,0.03)] placeholder:text-slate-400 transition-colors duration-150 hover:border-slate-400 focus-visible:border-[#0B6E52] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E52]/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-slate-600 dark:focus-visible:border-emerald-500 resize-y',
          className
        )}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';
