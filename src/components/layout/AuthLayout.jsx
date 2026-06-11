import { Outlet } from "react-router-dom";
import { BRAND } from "../../metadata/brand.js";
import AuthHero from "../auth/AuthHero.jsx";
import shellCss from "../../styles/shell.css?url";

// hero: optional split-panel config from components/auth/AuthHero. Desktop only;
// without it the layout stays the single centred card.
export default function AuthLayout({ hero, children, brand = true }) {
  const split = Boolean(hero);

  return (
    <>
      <link rel="stylesheet" href={shellCss} precedence="shell" />
      <div className="glow pointer-events-none fixed inset-0 z-[-1] overflow-hidden" aria-hidden="true">
        <i className="glow__a absolute rounded-[50%] will-change-transform motion-reduce:will-change-auto w-[60vmax] h-[60vmax] top-[-26vmax] right-[-20vmax] bg-[radial-gradient(closest-side,var(--glow-a),transparent)]" />
        <i className="glow__b absolute rounded-[50%] will-change-transform motion-reduce:will-change-auto w-[54vmax] h-[54vmax] bottom-[-30vmax] left-[10vmax] bg-[radial-gradient(closest-side,var(--glow-b),transparent)]" />
      </div>
      <div className={split ? "min-h-[100dvh] lg:h-[100dvh]" : "min-h-[100dvh] px-[var(--gutter)] pb-[56px]"}>
        <main
          id="main"
          className={
            split
              ? "card w-full min-h-[100dvh] lg:h-[100dvh] m-0 rounded-none p-0 lg:p-[12px] grid lg:grid-cols-2 lg:gap-[12px] overflow-hidden"
              : "card w-[min(440px,100%_-_32px)] mx-auto mt-[12vh] p-[28px]"
          }
        >
          <div
            className={
              split
                ? "p-[20px] sm:p-[28px] lg:p-[32px] [@media(max-height:760px)]:lg:p-[20px] min-w-0 min-h-0 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden flex flex-col items-center lg:rounded-[20px] lg:border lg:border-line"
                : undefined
            }
          >
            {/* No .brand/.brand__name classes: html.side-mini rules in shell.css hide the name. */}
            {brand && <div className={split ? "flex w-full max-w-[400px] flex-none items-center gap-[12px] pb-[16px] mb-[16px] border-b border-line [@media(max-height:760px)]:pb-[12px] [@media(max-height:760px)]:mb-[12px]" : "inline-flex items-center gap-[11px] mb-[22px]"}>
              <img src="/collabor8r.webp" alt="" aria-hidden="true" className="h-[40px] w-[40px] flex-none object-contain" />
              <span className="[font:700_20px/1_var(--display)] tracking-[-0.02em] text-text whitespace-nowrap">{BRAND.name}</span>
            </div>}
            <div className={split ? "my-auto w-full max-w-[400px] lg:max-w-[500px] 2xl:max-w-[560px]" : undefined}>{children ?? <Outlet />}</div>
          </div>
          {split && <AuthHero {...hero} />}
        </main>
      </div>
    </>
  );
}
