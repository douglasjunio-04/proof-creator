"use client";

import dynamic from "next/dynamic";

// O estúdio depende de IndexedDB e Canvas: renderiza apenas no cliente.
const Studio = dynamic(() => import("@/components/editor/Studio").then((m) => m.Studio), {
  ssr: false,
  loading: () => (
    <div className="flex h-screen items-center justify-center text-muted">
      <span className="animate-pulse">Carregando Social Proof Studio…</span>
    </div>
  ),
});

export default function Page() {
  return <Studio />;
}
