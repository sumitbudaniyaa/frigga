import { forwardRef, type TextareaHTMLAttributes } from 'react';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { error = false, className = '', ...rest },
  ref,
) {
  return (
    <textarea
      ref={ref}
      className={`min-h-24 w-full resize-y rounded border bg-page px-3 py-2 text-[15px] leading-normal text-ink transition-[border-color,box-shadow] duration-150 placeholder:text-ink-tertiary disabled:cursor-not-allowed disabled:bg-subtle disabled:text-ink-tertiary ${
        error
          ? 'border-danger focus:border-danger focus:shadow-[0_0_0_2px_rgba(235,87,87,0.1)] focus:outline-none'
          : 'border-line hover:not-disabled:border-line-hover focus:border-accent focus:shadow-[0_0_0_2px_rgba(35,131,226,0.1)] focus:outline-none'
      } ${className}`.trim()}
      {...rest}
    />
  );
});
