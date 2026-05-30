import { Outlet } from "react-router-dom";
import { BRAND } from "../../metadata/brand.js";
import AuthHero from "../auth/AuthHero.jsx";
import shellCss from "../../styles/shell.css?url";

// hero: optional split-panel config from components/auth/AuthHero. Desktop only;
// without it the layout stays the single centred card.
export default function AuthLayout({ hero, children }) {
  const split = Boolean(hero);

  return (
    <>
      <link rel="stylesheet" href={shellCss} precedence="shell" />
      <div className="glow pointer-events-none fixed inset-0 z-[-1] overflow-hidden" aria-hidden="true">
        <i className="glow__a absolute rounded-[50%] will-change-transform motion-reduce:will-change-auto w-[60vmax] h-[60vmax] top-[-26vmax] right-[-20vmax] bg-[radial-gradient(closest-side,var(--glow-a),transparent)]" />
        <i className="glow__b absolute rounded-[50%] will-change-transform motion-reduce:will-change-auto w-[54vmax] h-[54vmax] bottom-[-30vmax] left-[10vmax] bg-[radial-gradient(closest-side,var(--glow-b),transparent)]" />
      </div>
      <div className={split ? "min-h-[100dvh]" : "min-h-[100dvh] px-[var(--gutter)] pb-[56px]"}>
        <main
          id="main"
          className={
            split
              ? "card w-full min-h-[100dvh] m-0 rounded-none p-0! grid lg:grid-cols-2 overflow-hidden"
              : "card w-[min(440px,100%_-_32px)] mx-auto mt-[12vh] p-[28px]"
          }
        >
          <div className={split ? "p-[28px] lg:p-[40px] min-w-0 flex flex-col items-center justify-center" : undefined}>
            <div className="brand inline-flex items-center gap-[11px] mb-[22px]">
              <img src="/collabor8r.webp" alt="" aria-hidden="true" className="h-[38px] w-auto flex-none object-contain" />
              <span className="brand__name [font:700_19px/1_var(--display)] tracking-[-0.02em] whitespace-nowrap">{BRAND.name}</span>
            </div>
            <div className={split ? "w-full max-w-[480px]" : undefined}>{children ?? <Outlet />}</div>
          </div>
          {split && <AuthHero {...hero} />}
        </main>
      </div>
    </>
  );
}
