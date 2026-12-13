"use client";

import { createContext, useContext, useRef, type ReactNode } from "react";
import { REPOS } from "@/lib/site";
import { useI18n } from "@/lib/i18n";

const NotifyContext = createContext<() => void>(() => {});

export function useNotify(): () => void {
  return useContext(NotifyContext);
}

export function NotifyProvider({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useI18n();
  const open = () => ref.current?.showModal();

  return (
    <NotifyContext.Provider value={open}>
      {children}
      <dialog ref={ref} className="notify" aria-labelledby="notify-title">
        <h2 id="notify-title" className="text-2xl font-semibold tracking-tight">{t.notify.title}</h2>
        <p className="mt-3 leading-relaxed text-muted">{t.notify.body}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a className="btn btn-primary" href={REPOS.app} rel="noreferrer">{t.notify.watch}</a>
          <button type="button" className="btn" onClick={() => ref.current?.close()}>{t.notify.close}</button>
        </div>
      </dialog>
    </NotifyContext.Provider>
  );
}

export function NotifyButton({ className = "btn" }: { className?: string }) {
  const open = useNotify();
  const { t } = useI18n();
  return <button type="button" className={className} onClick={open}>{t.notify.button}</button>;
}
