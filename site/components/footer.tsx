"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { REPOS } from "@/lib/site";

export function Footer({ pin }: { pin: string }) {
  const { t } = useI18n();
  const short = pin.slice(0, 7);
  return (
    <footer className="mt-20 border-t border-line">
      <div className="shell grid gap-8 py-12 sm:grid-cols-[1.4fr_1fr]">
        <div>
          <p className="flex items-center gap-2 font-semibold">
            <img src="/brand/app_icon_128.png" alt="" width={28} height={28} className="size-7 rounded-full" />
            KonniBot
          </p>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">{t.footer.credit}</p>
        </div>
        <ul className="space-y-2 text-sm">
          <li><a className="text-accent hover:underline" href={REPOS.app}>{t.footer.source}</a></li>
          <li><a className="text-accent hover:underline" href={REPOS.templates}>{t.footer.templates}</a></li>
          <li><a className="text-accent hover:underline" href={REPOS.web}>{t.footer.catalog}</a></li>
          <li><a className="text-accent hover:underline" href={REPOS.license}>{t.footer.license}</a></li>
          <li><a className="text-accent hover:underline" href={`${REPOS.templates}/tree/${pin}`}>{t.footer.pin} {short}</a></li>
          <li><Link className="text-accent hover:underline" href="/#faq">{t.nav.faq}</Link></li>
        </ul>
      </div>
    </footer>
  );
}
