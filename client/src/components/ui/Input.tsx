import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import styles from './Input.module.css';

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
    <div className={styles.wrapper}>
      {leadingIcon && <span className={styles.leadingIcon}>{leadingIcon}</span>}
      <input
        ref={ref}
        className={`${styles.input} ${leadingIcon ? styles.hasLeadingIcon : ''} ${
          trailingAction ? styles.hasTrailingAction : ''
        } ${error ? styles.error : ''} ${className}`.trim()}
        {...rest}
      />
      {trailingAction && <span className={styles.trailingAction}>{trailingAction}</span>}
    </div>
  );
});
