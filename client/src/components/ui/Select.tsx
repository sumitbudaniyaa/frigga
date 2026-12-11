import { forwardRef, type SelectHTMLAttributes } from 'react';
import styles from './Select.module.css';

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
      className={`${styles.select} ${error ? styles.error : ''} ${className}`.trim()}
      {...rest}
    >
      {children}
    </select>
  );
});
