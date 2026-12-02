"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { initials } from "@/lib/profile";

/* ---------------------------------- icons --------------------------------- */

const paths: Record<string, ReactNode> = {
  plus: <path d="M12 5v14M5 12h14" />,
  key: (
    <>
      <circle cx="8" cy="15" r="4" />
      <path d="M11 12l8-8M16 7l2 2M14 9l2 2" />
    </>
  ),
  spark: <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  cloudsun: (
    <>
      <path d="M12 3v1.5M5.6 5.6l1 1M3 12h1.5M18.4 5.6l-1 1" />
      <path d="M8 13a4 4 0 0 1 7.5-2" />
      <path d="M7 19h10a3 3 0 0 0 0-6 4.5 4.5 0 0 0-8.6 1A2.5 2.5 0 0 0 7 19z" />
    </>
  ),
  moon: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />,
  map: <path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" />,
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  wallet: (
    <>
      <rect x="3" y="6" width="18" height="14" rx="3" />
      <path d="M3 10h18M16 15h2" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6" />
    </>
  ),
  back: <path d="M15 5l-7 7 7 7" />,
  share: <path d="M12 3v13M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7.5v.5" />
    </>
  ),
  up: <path d="M6 15l6-6 6 6" />,
  down: <path d="M6 9l6 6 6-6" />,
  logout: <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11" />,
};

export function Icon({ name, size = 22, className = "" }: { name: string; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={className}
    >
      {paths[name]}
    </svg>
  );
}

/* --------------------------------- pieces --------------------------------- */

export type Tone = "teal" | "coral" | "peach" | "blue" | "ink";

export const TONE_BG: Record<Tone, string> = {
  teal: "bg-teal text-white",
  coral: "bg-coral text-white",
  peach: "bg-peach text-ink",
  blue: "bg-blue text-white",
  ink: "bg-ink text-white",
};

export const CARD_TONES: Tone[] = ["teal", "coral", "blue", "peach"];

export function IconDot({ icon, tone, size = 52 }: { icon: string; tone: Tone; size?: number }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full ${TONE_BG[tone]}`} style={{ width: size, height: size }}>
      <Icon name={icon} size={Math.round(size * 0.44)} />
    </span>
  );
}

export function Ring({
  value,
  size = 96,
  stroke = 7,
  color = "currentColor",
  track = "rgba(255,255,255,0.28)",
  children,
  label,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  children?: ReactNode;
  label: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        {v > 0 ? (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${(v / 100) * c} ${c}`}
            className="transition-[stroke-dasharray] duration-500"
          />
        ) : null}
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-center">{children}</div>
    </div>
  );
}

export function Avatar({ name, size = 84, ring = 0 }: { name: string; size?: number; ring?: number }) {
  return (
    <Ring value={ring} size={size + 22} stroke={5} color="#e46472" track="rgba(13,37,63,0.08)" label={name}>
      <span
        className="flex items-center justify-center rounded-full bg-blue font-bold text-white"
        style={{ width: size, height: size, fontSize: size * 0.36 }}
      >
        {initials(name)}
      </span>
    </Ring>
  );
}

export function Header({ children, back, right }: { children: ReactNode; back?: string; right?: ReactNode }) {
  return (
    <header className="rounded-b-[44px] bg-peach px-6 pb-8 pt-[calc(env(safe-area-inset-top)+16px)]">
      <div className="mx-auto max-w-xl">
        <div className="flex min-h-11 items-center justify-between">
          {back ? (
            <Link href={back} className="-ml-2 flex min-h-11 min-w-11 items-center justify-center rounded-full" aria-label="Back">
              <Icon name="back" size={26} />
            </Link>
          ) : (
            <span className="text-lg font-extrabold">TripSync</span>
          )}
          {right}
        </div>
        {children}
      </div>
    </header>
  );
}

export function Section({ title, hint, children, action }: { title: string; hint?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="mt-9">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[22px] font-bold leading-tight">{title}</h2>
        {action}
      </div>
      {hint ? <p className="mt-1 text-sm text-ink-2">{hint}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-[28px] bg-card p-5 ${className}`}>{children}</div>;
}

export function Row({
  icon,
  tone,
  title,
  sub,
  onClick,
  href,
}: {
  icon: string;
  tone: Tone;
  title: string;
  sub?: string;
  onClick?: () => void;
  href?: string;
}) {
  const inner = (
    <>
      <IconDot icon={icon} tone={tone} />
      <span className="min-w-0 flex-1">
        <span className="block text-[17px] font-semibold leading-snug">{title}</span>
        {sub ? <span className="block text-sm text-ink-2">{sub}</span> : null}
      </span>
    </>
  );
  const cls = "flex w-full items-center gap-4 rounded-3xl py-2 text-left transition-colors active:bg-peach-tint";
  if (href)
    return (
      <Link href={href} className={cls}>
        {inner}
      </Link>
    );
  return (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

export function Chip({
  on,
  children,
  onClick,
  tone = "teal",
}: {
  on?: boolean;
  children: ReactNode;
  onClick?: () => void;
  tone?: "teal" | "coral";
}) {
  const active = tone === "coral" ? "bg-coral text-white" : "bg-teal text-white";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`min-h-11 rounded-full px-4 text-sm font-medium transition-colors ${on ? active : "bg-card text-ink ring-1 ring-line"}`}
    >
      {children}
    </button>
  );
}

export function Button({
  children,
  onClick,
  disabled,
  variant = "primary",
  type = "button",
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "ghost" | "teal";
  type?: "button" | "submit";
  className?: string;
}) {
  const styles = {
    primary: "bg-ink text-white disabled:bg-line disabled:text-ink-2",
    teal: "bg-teal text-white disabled:bg-line disabled:text-ink-2",
    secondary: "bg-card text-ink ring-1 ring-line disabled:opacity-50",
    ghost: "text-teal-deep disabled:opacity-50",
  }[variant];
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`min-h-12 rounded-full px-6 py-3 font-semibold transition-transform active:scale-[0.98] ${styles} ${className}`}
    >
      {children}
    </button>
  );
}

export const inputCls =
  "min-h-12 w-full rounded-2xl bg-card px-4 py-3 text-base text-ink ring-1 ring-line placeholder:text-ink-2/60 focus:outline-none focus:ring-2 focus:ring-teal";

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint ? <span className="mt-1 block text-xs text-ink-2">{hint}</span> : null}
    </label>
  );
}

export function Splash() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-peach">
      <span className="text-3xl font-extrabold">TripSync</span>
    </main>
  );
}
