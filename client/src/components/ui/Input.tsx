import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
  leadingIcon?: ReactNode;
  trailingAction?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { error = false, leadingIcon, trailingAction, className = '', ...rest },
  ref,
) {
  return (
    <div className="relative flex w-full items-center">
      {leadingIcon && (
        <span className="pointer-events-none absolute left-2.5 inline-flex items-center text-ink-tertiary">
          {leadingIcon}
        </span>
      )}
      <input
        ref={ref}
        className={`h-9 w-full rounded border bg-page px-3 text-[15px] text-ink transition-[border-color,box-shadow] duration-150 placeholder:text-ink-tertiary disabled:cursor-not-allowed disabled:bg-subtle disabled:text-ink-tertiary ${
          error
            ? 'border-danger focus:border-danger focus:shadow-[0_0_0_2px_rgba(235,87,87,0.1)] focus:outline-none'
            : 'border-line hover:not-disabled:border-line-hover focus:border-accent focus:shadow-[0_0_0_2px_rgba(35,131,226,0.1)] focus:outline-none'
        } ${leadingIcon ? 'pl-[34px]' : ''} ${trailingAction ? 'pr-[38px]' : ''} ${className}`.trim()}
        {...rest}
      />
      {trailingAction && (
        <span className="absolute right-1.5 inline-flex items-center">{trailingAction}</span>
      )}
    </div>
  );
});
