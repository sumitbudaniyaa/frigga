import { forwardRef, type TextareaHTMLAttributes } from 'react';
import styles from './Textarea.module.css';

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
      className={`${styles.textarea} ${error ? styles.error : ''} ${className}`.trim()}
      {...rest}
    />
  );
});
