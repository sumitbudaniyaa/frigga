import { forwardRef, type SelectHTMLAttributes } from 'react';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  error?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { error = false, className = '', children, ...rest },
  ref,
) {
  return (
    <select
      ref={ref}
      className={`h-9 w-full rounded border bg-page px-3 text-[13px] text-ink transition-[border-color,box-shadow] duration-150 disabled:cursor-not-allowed disabled:bg-subtle disabled:text-ink-tertiary ${
        error
          ? 'border-danger focus:border-danger focus:shadow-[0_0_0_2px_rgba(235,87,87,0.1)] focus:outline-none'
          : 'border-line hover:not-disabled:border-line-hover focus:border-accent focus:shadow-[0_0_0_2px_rgba(35,131,226,0.1)] focus:outline-none'
      } ${className}`.trim()}
      {...rest}
    >
      {children}
    </select>
  );
});
