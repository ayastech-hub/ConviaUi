import { useState } from 'react';
import { motion } from 'motion/react';
import { Heart } from 'lucide-react';
import { AppInfoHeader } from '../components/AppInfoHeader';
import { LegalAccordion } from '../components/LegalAccordion';
import { PageTop } from '../../../shared/components/PageTop';
import { BackButton } from '../../../shared/components/BackButton';
import { PageHeader } from '../../../shared/components/PageHeader';

interface AboutScreenProps {
  goBack: () => void;
}

export function AboutScreen({ goBack }: AboutScreenProps) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const toggle = (label: string) => setExpanded((prev) => (prev === label ? null : label));

  return (
    <div className="flex flex-col h-full overflow-y-auto" style={{ background: 'var(--background)' }}>
      <PageTop />

      <PageHeader
        title="About"
        leading={<BackButton onClick={goBack} />}
        className="mb-2"
      />

      <div className="px-5 flex-1">
        <AppInfoHeader />

        <p style={{ color: 'var(--muted-foreground)', fontSize: 12, marginBottom: 12, fontWeight: 600 }}>LEGAL</p>
        <LegalAccordion expanded={expanded} onToggle={toggle} />

        <div className="flex items-center justify-center gap-1.5 mb-8">
          <Heart size={14} style={{ color: 'var(--foreground)' }} />
          <p style={{ color: 'var(--muted-foreground)', fontSize: 12 }}>Made with love for Africa</p>
        </div>
      </div>
    </div>
  );
}
