import { BRAND } from "../../metadata/brand.js";
import shellCss from "../../styles/shell.css?url";

// The loader renders before AuthLayout or Layout mounts, so it loads shell.css itself.
export default function SessionLoader() {
  return (
    <>
      <link rel="stylesheet" href={shellCss} precedence="shell" />
      <div className="glow pointer-events-none fixed inset-0 z-[-1] overflow-hidden" aria-hidden="true">
        <i className="glow__a absolute rounded-[50%] will-change-transform motion-reduce:will-change-auto w-[60vmax] h-[60vmax] top-[-26vmax] right-[-20vmax] bg-[radial-gradient(closest-side,var(--glow-a),transparent)]" />
        <i className="glow__b absolute rounded-[50%] will-change-transform motion-reduce:will-change-auto w-[54vmax] h-[54vmax] bottom-[-30vmax] left-[10vmax] bg-[radial-gradient(closest-side,var(--glow-b),transparent)]" />
      </div>
      <div className="min-h-[100dvh] px-[var(--gutter)] pb-[56px]">
        <main
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="card w-[min(440px,100%_-_32px)] mx-auto mt-[12vh] p-[28px]"
        >
          <div className="brand inline-flex items-center gap-[11px] mb-[22px]">
            <img src="/collabor8r.webp" alt="" aria-hidden="true" className="h-[38px] w-auto flex-none object-contain" />
            <span className="brand__name [font:700_19px/1_var(--display)] tracking-[-0.02em] whitespace-nowrap">{BRAND.name}</span>
          </div>
          <div className="grid gap-[18px]">
            <header className="grid gap-[10px]">
              <h1 className="[font:600_22px_var(--display)] tracking-[-0.015em] text-text">Checking your session</h1>
              <p className="text-muted text-[14px]">This only takes a moment.</p>
            </header>
            <div className="flex items-center gap-[14px]" aria-hidden="true">
              <svg
                viewBox="0 0 64 64"
                width="40"
                height="40"
                aria-hidden="true"
                focusable="false"
              >
                <circle cx="25" cy="32" r="14" fill="none" strokeWidth="4" className="stroke-[color:var(--line-2)]" />
                <circle cx="39" cy="32" r="14" fill="none" strokeWidth="4" className="stroke-[color:var(--line-2)]" />
                <g
                  style={{ transformOrigin: "39px 32px" }}
                  className="animate-[spin_1.6s_linear_infinite] motion-reduce:animate-none"
                >
                  <circle
                    cx="39"
                    cy="32"
                    r="14"
                    fill="none"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray="22 66"
                    className="stroke-ember"
                  />
                </g>
              </svg>
              <span className="inline-flex gap-[6px]" aria-hidden="true">
                <i
                  className="w-[6px] h-[6px] rounded-[50%] bg-faint animate-pulse motion-reduce:animate-none"
                  style={{ animationDelay: "0ms" }}
                  aria-hidden="true"
                />
                <i
                  className="w-[6px] h-[6px] rounded-[50%] bg-faint animate-pulse motion-reduce:animate-none"
                  style={{ animationDelay: "160ms" }}
                  aria-hidden="true"
                />
                <i
                  className="w-[6px] h-[6px] rounded-[50%] bg-faint animate-pulse motion-reduce:animate-none"
                  style={{ animationDelay: "320ms" }}
                  aria-hidden="true"
                />
              </span>
            </div>
            <span className="sr">Loading {BRAND.name}</span>
          </div>
        </main>
      </div>
    </>
  );
}
