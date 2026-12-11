import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button, FormField, Input } from '../../../components/ui';
import { useAuth } from '../../../context/useAuth';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { AuthLayout } from '../../../layouts/AuthLayout';
import { applyServerErrors } from '../../../lib/formErrors';
import { loginSchema, type LoginFormValues } from '../auth.schema';
import { getRedirectPath } from '../redirect';
import styles from './AuthPages.module.css';

const LOGIN_FIELDS = new Set<keyof LoginFormValues>(['email', 'password']);

export function LoginPage() {
  useDocumentTitle('Sign in');
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await login(values);
      navigate(getRedirectPath(location), { replace: true });
    } catch (err) {
      setServerError(
        applyServerErrors(err, LOGIN_FIELDS, setError, 'Unable to sign in. Please try again.'),
      );
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to track your job applications and follow-ups."
    >
      <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
        {serverError && (
          <div role="alert" className={styles.bannerError}>
            {serverError}
          </div>
        )}

        <FormField id="login-email" label="Email" required error={errors.email?.message}>
          <Input
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            error={Boolean(errors.email)}
            {...register('email')}
          />
        </FormField>

        <FormField id="login-password" label="Password" required error={errors.password?.message}>
          <Input
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Enter your password"
            error={Boolean(errors.password)}
            trailingAction={
              <button
                type="button"
                className={styles.passwordToggle}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? (
                  <EyeOff size={16} aria-hidden="true" />
                ) : (
                  <Eye size={16} aria-hidden="true" />
                )}
              </button>
            }
            {...register('password')}
          />
        </FormField>

        <div className={styles.submitRow}>
          <Button type="submit" variant="primary" fullWidth loading={isSubmitting}>
            Sign in
          </Button>
        </div>
      </form>

      <p className={styles.footerText}>
        New to ApplyTrack?{' '}
        <Link to="/register" state={location.state} className={styles.link}>
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
