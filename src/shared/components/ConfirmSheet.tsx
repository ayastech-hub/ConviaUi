import { useState } from 'react';
import type { ReactNode } from 'react';
import { AppButton } from './AppButton';
import { InlineAlert } from './InlineAlert';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from './ui/sheet';

interface ConfirmSheetProps {
  open: boolean;
  title: string;
  body?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
}

export function ConfirmSheet({
  open,
  title,
  body,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onClose,
}: ConfirmSheetProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await onConfirm();
      onClose();
    } catch {
      setError('Unable to complete this action. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !busy) onClose();
      }}
    >
      <SheetContent
        side="bottom"
        className="mx-auto w-full max-w-[480px] rounded-t-[28px] border px-5 pt-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
        onEscapeKeyDown={(event) => {
          if (busy) event.preventDefault();
        }}
        onInteractOutside={(event) => {
          if (busy) event.preventDefault();
        }}
      >
        <SheetHeader className="px-0 pt-0 text-center">
          <SheetTitle className="text-[18px] font-extrabold text-foreground">
            {title}
          </SheetTitle>
          {body && (
            <SheetDescription asChild>
              <div className="text-sm leading-relaxed text-muted-foreground">
                {body}
              </div>
            </SheetDescription>
          )}
        </SheetHeader>

        {error && (
          <div className="mt-3">
            <InlineAlert tone="error">{error}</InlineAlert>
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <AppButton
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={onClose}
            className="rounded-full"
          >
            {cancelLabel}
          </AppButton>
          <AppButton
            type="button"
            variant={destructive ? 'destructive' : 'primary'}
            loading={busy}
            loadingLabel="Please wait…"
            onClick={() => void confirm()}
            className="rounded-full"
          >
            {confirmLabel}
          </AppButton>
        </div>
      </SheetContent>
    </Sheet>
  );
}
