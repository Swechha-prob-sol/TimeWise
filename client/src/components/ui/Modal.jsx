import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

// Native top-layer modal (<dialog>) with glassmorphic styling, bottom-sheet on phones and centered on larger screens.
export default function Modal({ open, onClose, title, children }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const onCloseEvent = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', onCloseEvent);

    // Light-dismiss fallback for browsers without native `closedby="any"` (e.g. Safari)
    let cleanupFallback;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      const onDown = (e) => {
        pressedOutside = outside(e);
      };
      const onUp = (e) => {
        if (pressedOutside && outside(e)) dialog.close();
      };
      dialog.addEventListener('pointerdown', onDown);
      dialog.addEventListener('pointerup', onUp);
      cleanupFallback = () => {
        dialog.removeEventListener('pointerdown', onDown);
        dialog.removeEventListener('pointerup', onUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', onCloseEvent);
      if (cleanupFallback) cleanupFallback();
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-hidden rounded-t-3xl border border-white/75 bg-white/85 p-0 text-ink shadow-pop backdrop-blur-xl open:flex open:flex-col open:animate-rise dark:border-white/10 dark:bg-surface/90 sm:m-auto sm:max-w-lg sm:rounded-3xl"
    >
      <div className="flex items-center justify-between border-b border-line/60 px-5 pb-3 pt-5">
        <h1 id={titleId} className="text-base font-bold tracking-tight">
          {title}
        </h1>
        <button
          type="button"
          className="btn-ghost -mr-2 h-9 w-9 !min-h-0 !px-0 rounded-xl"
          onClick={onClose}
          aria-label="Close dialog"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
        {open ? children : null}
      </div>
    </dialog>
  );
}

export { Modal };
