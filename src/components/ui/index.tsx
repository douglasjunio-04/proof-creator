"use client";

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { ChevronDown } from "lucide-react";
import { useEffect, useId, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes, type SelectHTMLAttributes } from "react";

export const cn = (...v: ClassValue[]) => twMerge(clsx(v));

type BtnVariant = "primary" | "secondary" | "ghost" | "danger" | "outline";

export function Button({ variant = "secondary", size = "md", className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: "sm" | "md" | "icon" }) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors disabled:opacity-40 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent select-none whitespace-nowrap",
        size === "sm" && "h-7 px-2 text-[12px]",
        size === "md" && "h-8 px-3 text-[12.5px]",
        size === "icon" && "h-7 w-7",
        variant === "primary" && "bg-accent text-white hover:bg-accent-2",
        variant === "secondary" && "bg-panel-2 text-fg border border-line hover:border-line-2 hover:bg-line",
        variant === "outline" && "border border-line text-fg hover:bg-panel-2",
        variant === "ghost" && "text-muted hover:text-fg hover:bg-panel-2",
        variant === "danger" && "text-danger hover:bg-danger/10",
        className
      )}
    />
  );
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        "h-8 w-full rounded-md border border-line bg-panel-2 px-2.5 text-[12.5px] text-fg placeholder:text-dim outline-none focus:border-accent transition-colors",
        className
      )}
    />
  );
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(
        "w-full rounded-md border border-line bg-panel-2 px-2.5 py-2 text-[12.5px] leading-relaxed text-fg placeholder:text-dim outline-none focus:border-accent resize-y min-h-[64px]",
        className
      )}
    />
  );
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select
        {...props}
        className={cn("h-8 w-full appearance-none rounded-md border border-line bg-panel-2 pl-2.5 pr-7 text-[12.5px] text-fg outline-none focus:border-accent", className)}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-dim" />
    </div>
  );
}

export function Toggle({ checked, onChange, label, hint, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; hint?: string; disabled?: boolean }) {
  const id = useId();
  return (
    <label htmlFor={id} className={cn("flex items-center justify-between gap-3 py-1 cursor-pointer", disabled && "opacity-40 cursor-not-allowed")} title={hint}>
      <span className="text-[12.5px] text-fg/90">{label}</span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn("relative h-[18px] w-8 shrink-0 rounded-full transition-colors", checked ? "bg-accent" : "bg-line-2")}
      >
        <span className={cn("absolute top-[2px] h-[14px] w-[14px] rounded-full bg-white shadow transition-transform", checked ? "translate-x-[16px]" : "translate-x-[2px]")} />
      </button>
    </label>
  );
}

export function Field({ label, children, hint, className }: { label: ReactNode; children: ReactNode; hint?: ReactNode; className?: string }) {
  return (
    <div className={cn("space-y-1", className)}>
      <div className="text-[11.5px] font-medium text-muted">{label}</div>
      {children}
      {hint && <div className="text-[11px] text-dim leading-snug">{hint}</div>}
    </div>
  );
}

export function Slider({ value, min, max, step = 1, onChange, suffix = "" }: { value: number; min: number; max: number; step?: number; onChange: (v: number) => void; suffix?: string }) {
  return (
    <div className="flex items-center gap-2">
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} className="h-1 flex-1" />
      <span className="w-12 text-right text-[11.5px] tabular-nums text-muted">
        {Number.isInteger(step) ? value : value.toFixed(2)}
        {suffix}
      </span>
    </div>
  );
}

export function Segmented<T extends string | number>({ value, options, onChange, size = "md" }: { value: T; options: { value: T; label: ReactNode; title?: string }[]; onChange: (v: T) => void; size?: "sm" | "md" }) {
  return (
    <div className="flex rounded-md border border-line bg-panel-2 p-0.5">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          title={o.title}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex-1 rounded-[5px] px-2 font-medium transition-colors inline-flex items-center justify-center gap-1",
            size === "sm" ? "h-6 text-[11.5px]" : "h-7 text-[12px]",
            value === o.value ? "bg-line-2 text-fg shadow-sm" : "text-muted hover:text-fg"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ColorInput({ value, onChange, allowEmpty, emptyLabel = "Auto" }: { value: string; onChange: (v: string) => void; allowEmpty?: boolean; emptyLabel?: string }) {
  return (
    <div className="flex items-center gap-2">
      <input type="color" value={value || "#000000"} onChange={(e) => onChange(e.target.value)} className="h-7 w-9 cursor-pointer" />
      <Input value={value} placeholder={allowEmpty ? emptyLabel : "#000000"} onChange={(e) => onChange(e.target.value)} className="h-7 font-mono text-[11.5px]" />
      {allowEmpty && value && (
        <Button size="sm" variant="ghost" onClick={() => onChange("")}>
          {emptyLabel}
        </Button>
      )}
    </div>
  );
}

export function Section({ title, icon, children, defaultOpen = true, right }: { title: string; icon?: ReactNode; children: ReactNode; defaultOpen?: boolean; right?: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="border-b border-line">
      <div className="flex items-center">
        <button type="button" onClick={() => setOpen(!open)} className="flex flex-1 items-center gap-2 px-3.5 py-2.5 text-[12px] font-semibold text-fg hover:bg-panel-2/50">
          {icon && <span className="text-muted">{icon}</span>}
          {title}
          <ChevronDown className={cn("ml-auto h-3.5 w-3.5 text-dim transition-transform", !open && "-rotate-90")} />
        </button>
        {right && <div className="pr-3">{right}</div>}
      </div>
      {open && <div className="space-y-3 px-3.5 pb-3.5 anim-in">{children}</div>}
    </section>
  );
}

export function Tabs<T extends string>({ value, tabs, onChange }: { value: T; tabs: { value: T; label: string; icon?: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-0.5 overflow-x-auto border-b border-line px-1.5">
      {tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          onClick={() => onChange(t.value)}
          className={cn("relative flex shrink-0 items-center gap-1 px-1.5 py-2.5 text-[11.5px] font-medium transition-colors", value === t.value ? "text-fg" : "text-dim hover:text-muted")}
        >
          {t.icon}
          {t.label}
          {value === t.value && <span className="absolute inset-x-1.5 -bottom-px h-0.5 rounded bg-accent" />}
        </button>
      ))}
    </div>
  );
}

export function Dialog({ open, onClose, title, children, wide, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean; footer?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6 backdrop-blur-[2px]" onMouseDown={onClose}>
      <div onMouseDown={(e) => e.stopPropagation()} className={cn("anim-in flex max-h-[90vh] w-full flex-col overflow-hidden rounded-xl border border-line bg-panel shadow-2xl", wide ? "max-w-3xl" : "max-w-md")}>
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="text-[13.5px] font-semibold">{title}</h2>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Fechar">
            ✕
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-4 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      <div className="mb-1 flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-panel-2 text-muted">{icon}</div>
      <div className="text-[13.5px] font-semibold">{title}</div>
      <div className="max-w-sm text-[12.5px] leading-relaxed text-muted">{text}</div>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "accent" | "ok" | "warn" | "danger" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide",
        tone === "neutral" && "bg-line text-muted",
        tone === "accent" && "bg-accent/15 text-accent-2",
        tone === "ok" && "bg-ok/15 text-ok",
        tone === "warn" && "bg-warn/15 text-warn",
        tone === "danger" && "bg-danger/15 text-danger"
      )}
    >
      {children}
    </span>
  );
}
