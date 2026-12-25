import type { ComponentProps } from 'react';
import { LoaderCircle } from 'lucide-react';
import { Button } from './ui/button';
import { cn } from './ui/utils';

type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'destructive';

interface AppButtonProps extends Omit<ComponentProps<typeof Button>, 'variant'> {
  variant?: ButtonVariant;
  loading?: boolean;
  loadingLabel?: string;
}

const VARIANT_MAP: Record<ButtonVariant, ComponentProps<typeof Button>['variant']> = {
  primary: 'default',
  secondary: 'outline',
  tertiary: 'ghost',
  destructive: 'destructive',
};

export function AppButton({
  variant = 'primary',
  loading = false,
  loadingLabel = 'Please wait…',
  disabled,
  children,
  className,
  ...props
}: AppButtonProps) {
  return (
    <Button
      {...props}
      variant={VARIANT_MAP[variant]}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn('h-12 rounded-2xl px-5 font-semibold', className)}
    >
      {loading && <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />}
      {loading ? loadingLabel : children}
    </Button>
  );
}
