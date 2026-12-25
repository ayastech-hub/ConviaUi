import type { ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '../../shared/query/queryClient';
import { ToastProvider } from '../../shared/context/ToastContext';
import { AuthProvider } from '../../shared/context/AuthContext';
import { LanguageProvider } from '../../shared/context/LanguageContext';
import { CurrencyProvider } from '../../shared/context/CurrencyContext';
import { PaymentMethodsProvider } from '../../shared/context/PaymentMethodsContext';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <LanguageProvider>
            <CurrencyProvider>
              <PaymentMethodsProvider>{children}</PaymentMethodsProvider>
            </CurrencyProvider>
          </LanguageProvider>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
