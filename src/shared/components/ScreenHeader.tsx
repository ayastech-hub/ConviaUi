import type { ReactNode } from 'react';
import { LAYOUT } from '../layout/spacing';
import { BackButton } from './BackButton';
import { PageTop } from './PageTop';
import { PageHeader } from './PageHeader';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  onBack: () => void;
  right?: ReactNode;
  marginBottom?: number;
  includeTopInset?: boolean;
}

export function ScreenHeader({
  title,
  subtitle,
  onBack,
  right,
  marginBottom = LAYOUT.headerBottom,
  includeTopInset = true,
}: ScreenHeaderProps) {
  return (
    <>
      {includeTopInset && <PageTop />}
      <PageHeader
        title={title}
        subtitle={subtitle}
        leading={<BackButton onClick={onBack} />}
        trailing={right}
        style={{ paddingBottom: 0, marginBottom }}
      />
    </>
  );
}
