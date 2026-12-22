"use client";
import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";

const Toast = createContext<(text: string) => void>(() => {});

/** Shows a short message in the corner of the demo. */
export const useToast = () => useContext(Toast);

export function ToastArea({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);
  return (
    <Toast.Provider value={setToast}>
      {children}
      <div
        role="status"
        className="pointer-events-none absolute right-4 bottom-4 z-50"
      >
        {toast && (
          <p className="lp-pop rounded-lg bg-(--layer) px-3.5 py-2.5 text-sm shadow-[var(--ring),var(--float)]">
            {toast}
          </p>
        )}
      </div>
    </Toast.Provider>
  );
}
