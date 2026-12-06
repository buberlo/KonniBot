// Dev-only pages of the real gallery, for screenshots. Not part of the packaged app.
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { HarnessExport, harnessFromDetail } from "@/components/template-gallery/HarnessExport";
import { TemplateGallery } from "@/components/template-gallery/TemplateGallery";
import { TemplateProviderHome } from "@/components/template-gallery/TemplateProviderHome";
import { applySkinChoice } from "@/lib/skins";
import { StoreProvider } from "@/state/store";
import "./styles.css";

function fromUrl() {
  const params = new URLSearchParams(location.search);
  const shot = params.get("shot") ?? "gallery";
  return {
    shot: shot === "job" || shot === "provider" || shot === "export" || shot === "plan" ? shot : "gallery",
    ask: params.get("ask") ?? "",
    id: params.get("id") ?? "tech-docs-workflow",
    skin: "midnight" as const,
  };
}

function answerApis() {
  const real = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const path = new URL(url, location.href).pathname;
    if (!path.startsWith("/api/")) return real(input, init);
    const body = path === "/api/config" ? { features: { templateProvider: true }, onboarding: { hintsSeen: [] } } : {};
    return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
  };
}

function Shot() {
  const { shot, ask, id } = fromUrl();
  const [exporting, setExporting] = useState<ReturnType<typeof harnessFromDetail> | null>(null);
  useEffect(() => {
    if (shot !== "export") return;
    let live = true;
    void fetch(`/template-gallery/templates/${id}.json`).then((response) => response.json()).then((detail) => {
      if (live) setExporting(harnessFromDetail(detail));
    }).catch(() => { if (live) setExporting(null); });
    return () => { live = false; };
  }, [shot, id]);
  if (shot === "provider") return <TemplateProviderHome />;
  if (shot === "export") {
    return <div className="min-h-screen bg-app p-8 text-ink" data-shot-export="">
      <h1 className="mb-4 text-[20px] font-semibold">Export</h1>
      {exporting && <HarnessExport templates={[exporting]} onClose={() => {}} />}
    </div>;
  }
  return <div className="h-screen bg-app text-ink">
    <TemplateGallery page initialAsk={shot === "job" ? ask : ""} initialId={shot === "plan" ? id : undefined} planFirst={shot === "plan"} onClose={() => {}} />
  </div>;
}

const options = fromUrl();
applySkinChoice(options.skin);
document.documentElement.dataset.skin = options.skin;
answerApis();
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <StoreProvider>
      <Shot />
    </StoreProvider>
  </StrictMode>,
);
