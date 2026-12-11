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
import { registerSchema, type RegisterFormValues } from '../auth.schema';
import { getRedirectPath } from '../redirect';

const REGISTER_FIELDS = new Set<keyof RegisterFormValues>(['name', 'email', 'password']);

export function RegisterPage() {
  useDocumentTitle('Create account');
  const { register: registerAccount } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      await registerAccount(values);
      navigate(getRedirectPath(location), { replace: true });
    } catch (err) {
      setServerError(
        applyServerErrors(
          err,
          REGISTER_FIELDS,
          setError,
          'Unable to create account. Please try again.',
        ),
      );
    }
  };

  return (
    <AuthLayout
      title="Create your workspace"
      subtitle="One calm, private place to track every job application."
    >
      <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        {serverError && (
          <div
            role="alert"
            className="rounded-md border border-[rgba(235,87,87,0.35)] bg-danger-subtle p-3 text-[13px] text-danger"
          >
            {serverError}
          </div>
        )}

        <FormField id="register-name" label="Full name" required error={errors.name?.message}>
          <Input
            type="text"
            autoComplete="name"
            placeholder="Alex Rivera"
            error={Boolean(errors.name)}
            {...register('name')}
          />
        </FormField>

        <FormField id="register-email" label="Email" required error={errors.email?.message}>
          <Input
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            error={Boolean(errors.email)}
            {...register('email')}
          />
        </FormField>

        <FormField
          id="register-password"
          label="Password"
          required
          hint="8–72 characters, including at least one letter and one number."
          error={errors.password?.message}
        >
          <Input
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Create a password"
            error={Boolean(errors.password)}
            trailingAction={
              <button
                type="button"
                className="inline-flex h-7 w-7 items-center justify-center rounded border-none bg-transparent text-ink-tertiary hover:bg-hover hover:text-ink"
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

        <div className="mt-2">
          <Button type="submit" variant="primary" fullWidth loading={isSubmitting}>
            Create account
          </Button>
        </div>
      </form>

      <p className="mt-6 text-center text-[13px] text-ink-secondary">
        Already have an account?{' '}
        <Link
          to="/login"
          state={location.state}
          className="font-medium text-accent hover:underline"
        >
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
