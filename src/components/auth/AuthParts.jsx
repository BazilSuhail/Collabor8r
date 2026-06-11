// Shared presentation pieces for the login and register forms.
import Button from "../ui/Button.jsx";
import { Icon } from "../ui/Icon.jsx";

// Server text when it is a usable string, otherwise the fallback (never "undefined" or "[object Object]").
export const messageOr = (message, fallback) =>
  typeof message === "string" && message.trim() ? message : fallback;

export const withIcon = (name, text) => (
  <span className="inline-flex items-center gap-[6px]">
    <Icon name={name} cls="w-[14px] h-[14px] text-faint" />
    {text}
  </span>
);

// Input renders this inside its own error <p> (linked by aria-describedby, border-bad on the control).
export const fieldError = (message) =>
  message ? (
    <span className="inline-flex items-start gap-[6px]">
      <Icon name="alert" cls="w-[14px] h-[14px] mt-[2px]" />
      {messageOr(message, "Check this field.")}
    </span>
  ) : undefined;

const ALERT_ICONS = { 403: "blocked", 429: "hourglass" };

// error: { status?, message } or null.
export function FormAlert({ error }) {
  return (
    <div role="alert" className="empty:hidden">
      {error ? (
        <div className="flex items-start gap-[10px] rounded-ctl border border-[color-mix(in_srgb,var(--bad)_35%,transparent)] bg-[color-mix(in_srgb,var(--bad)_9%,transparent)] px-[12px] py-[10px] text-bad text-[13px] font-semibold">
          <Icon name={ALERT_ICONS[error.status] ?? "alert"} cls="w-[16px] h-[16px] mt-px" />
          <p>{messageOr(error.message, "Something went wrong. Try again.")}</p>
        </div>
      ) : null}
    </div>
  );
}

export function AuthHeader({ icon, title, subtitle }) {
  return (
    <header data-enter className="flex items-center gap-[16px] pb-[20px] border-b border-line lg:pb-[26px] [@media(max-height:760px)]:pb-[14px]">
      <span className="grid place-items-center flex-none h-[48px] w-[48px] lg:h-[84px] lg:w-[84px] [@media(max-height:760px)]:h-[36px] [@media(max-height:760px)]:w-[36px] rounded-ctl bg-[var(--ember-soft)] text-[color:var(--ember-t)]">
        <Icon name={icon} cls="w-[24px] h-[24px] lg:w-[26px] lg:h-[26px]" />
      </span>
      <div className="grid gap-[2px] min-w-0">
        <h1 className="[font:700_40px/1.1_var(--display)] lg:[font:700_52px/1.05_var(--display)] tracking-[-0.025em] text-text [@media(max-height:760px)]:[font:700_28px/1.1_var(--display)]">{title}</h1>
        <p className="text-muted text-[14px] lg:text-[16px]">{subtitle}</p>
      </div>
    </header>
  );
}

// Icon-led feature list. Tighter on short screens so it stays visible.
export function Perks({ items }) {
  return (
    <ul className="grid gap-[8px] [@media(max-height:760px)]:gap-[6px]">
      {items.map(([icon, text]) => (
        <li key={text} className="flex items-center gap-[10px] text-[13.5px] text-muted">
          <span className="grid place-items-center flex-none h-[26px] w-[26px] rounded-[8px] bg-[var(--ember-soft)] text-[color:var(--ember-t)]">
            <Icon name={icon} cls="w-[14px] h-[14px]" />
          </span>
          {text}
        </li>
      ))}
    </ul>
  );
}

export function GoogleBlock({ label }) {
  return (
    <div data-enter className="grid gap-[12px] [@media(max-height:760px)]:gap-[8px]">
      <div className="flex items-center gap-[12px] text-[11.5px] font-semibold uppercase tracking-[0.08em] text-faint">
        <span className="h-px flex-1 bg-line-2" />
        or
        <span className="h-px flex-1 bg-line-2" />
      </div>
      <Button variant="ghost" disabled title="Coming soon" className="w-full justify-center">
        {label}
      </Button>
    </div>
  );
}
