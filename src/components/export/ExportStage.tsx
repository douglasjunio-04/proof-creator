"use client";

import { useEffect, useRef, useState } from "react";
import type { ExportSettings, MediaItem, SocialProofDoc } from "@/types";
import { Composition } from "@/components/preview/Composition";
import { getDevice } from "@/lib/devices";
import { renderNode, type RenderedImage } from "./export-engine";

interface Job {
  doc: SocialProofDoc;
  settings: ExportSettings;
  onlyIds: string[] | null;
  resolve: (r: RenderedImage) => void;
  reject: (e: unknown) => void;
}

let enqueue: ((j: Job) => void) | null = null;

/** Captura um documento numa área fora da tela, isolada do editor. */
export function captureDoc(doc: SocialProofDoc, settings: ExportSettings, onlyIds: string[] | null = null): Promise<RenderedImage> {
  return new Promise((resolve, reject) => {
    if (!enqueue) return reject(new Error("Motor de exportação não inicializado."));
    enqueue({ doc, settings, onlyIds, resolve, reject });
  });
}

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

export function ExportStage({ media }: { media: Record<string, MediaItem> }) {
  const [queue, setQueue] = useState<Job[]>([]);
  const ref = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const job = queue[0];

  useEffect(() => {
    enqueue = (j) => setQueue((q) => [...q, j]);
    return () => {
      enqueue = null;
    };
  }, []);

  useEffect(() => {
    if (!job || busy.current) return;
    busy.current = true;
    (async () => {
      try {
        await nextFrame();
        const node = ref.current?.firstElementChild as HTMLElement | null;
        if (!node) throw new Error("Nada para exportar.");
        const r = await renderNode(node, job.settings, getDevice(job.doc.device.model).nativeScale);
        job.resolve(r);
      } catch (e) {
        job.reject(e);
      } finally {
        busy.current = false;
        setQueue((q) => q.slice(1));
      }
    })();
  }, [job]);

  return (
    <div aria-hidden style={{ position: "fixed", left: -100000, top: 0, pointerEvents: "none", opacity: 1 }}>
      <div ref={ref} style={{ display: "inline-block" }}>
        {job && (
          <div style={{ display: "inline-block", width: "fit-content" }}>
            <Composition doc={job.doc} media={media} scope={job.settings.scope} withFrame={job.settings.withFrame} ctx={{ onlyIds: job.onlyIds }} />
          </div>
        )}
      </div>
    </div>
  );
}
