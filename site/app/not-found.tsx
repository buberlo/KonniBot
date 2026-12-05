"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="shell py-24">
      <img src="/brand/surprised__eyes_open__mouth_closed.webp" alt="" width={120} height={120} className="size-28" />
      <h1 className="mt-6 text-4xl font-semibold tracking-tight">{t.notFound.title}</h1>
      <p className="mt-3 max-w-xl text-muted">{t.notFound.body}</p>
      <Link href="/" className="btn btn-primary mt-6">{t.notFound.home}</Link>
    </div>
  );
}
