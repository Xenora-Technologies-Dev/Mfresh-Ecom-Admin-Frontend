"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

export interface ConfirmOptions {
  /** Names the thing that will change, e.g. Delete "Frozen Dorab"? */
  title: string;
  description?: string;
  confirmLabel: string;
  /** Safer choice, offered first. Resolves to "alternative". */
  alternativeLabel?: string;
}

export type ConfirmAnswer = "confirm" | "alternative" | null;

type Ask = (options: ConfirmOptions) => Promise<ConfirmAnswer>;

const ConfirmContext = createContext<Ask | null>(null);

/** Asks before something is deleted or overwritten. Closing it means no. */
export function useConfirm(): Ask {
  const ask = useContext(ConfirmContext);
  if (!ask) throw new Error("useConfirm needs ConfirmProvider");
  return ask;
}

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [open, setOpen] = useState(false);
  const resolver = useRef<((answer: ConfirmAnswer) => void) | null>(null);

  const ask = useCallback<Ask>((next) => {
    resolver.current?.(null);
    setOptions(next);
    setOpen(true);
    return new Promise((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const answer = (value: ConfirmAnswer) => {
    setOpen(false);
    resolver.current?.(value);
    resolver.current = null;
  };

  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      <Dialog.Root open={open} onOpenChange={(next) => !next && answer(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[60] bg-black/50" />
          <Dialog.Content
            role="alertdialog"
            className="fixed left-1/2 top-1/2 z-[61] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-6 shadow-xl focus:outline-none"
          >
            <Dialog.Title className="break-words text-lg font-bold">
              {options?.title}
            </Dialog.Title>
            <Dialog.Description className="mt-2 text-sm leading-relaxed text-muted">
              {options?.description ?? "This cannot be undone."}
            </Dialog.Description>
            <div className="mt-6 flex flex-col gap-2">
              {options?.alternativeLabel && (
                <Button onClick={() => answer("alternative")}>
                  {options.alternativeLabel}
                </Button>
              )}
              <Button
                variant={options?.alternativeLabel ? "outline" : "destructive"}
                className={
                  options?.alternativeLabel
                    ? "border-red-200 text-red-700 hover:bg-red-50"
                    : undefined
                }
                onClick={() => answer("confirm")}
              >
                {options?.confirmLabel}
              </Button>
              <Button variant="ghost" onClick={() => answer(null)}>
                Cancel
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </ConfirmContext.Provider>
  );
}
