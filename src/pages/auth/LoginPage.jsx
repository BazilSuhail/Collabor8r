// feat(pages/auth/LoginPage): sign a user in with email and password and return them to the page they asked for.
import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useViewEntry, fadeUp } from "../../utils/motion.js";
import { toFieldErrors } from "../../utils/formErrors.js";
import Button from "../../components/ui/Button.jsx";
import Input from "../../components/ui/Input.jsx";
import { AuthHeader, FormAlert, GoogleBlock, Perks, fieldError, messageOr, withIcon } from "../../components/auth/AuthParts.jsx";

const DEFAULT_TARGET = "/dashboard";

// RequireAuth passes state.from as a location object. A plain string is accepted too.
function targetFrom(from) {
  if (!from) return DEFAULT_TARGET;
  if (typeof from === "string") return from;
  const path = `${from.pathname ?? ""}${from.search ?? ""}${from.hash ?? ""}`;
  return path && !path.startsWith("/login") ? path : DEFAULT_TARGET;
}

function loginMessage(err) {
  if (err?.status === 401) return "Invalid email or password.";
  if (err?.status === 403) return "This account is not active.";
  if (err?.status === 429) return messageOr(err.message, "Too many attempts. Try again in a few minutes.");
  return messageOr(err?.message, "Could not sign you in. Try again.");
}

export default function LoginPage() {
  const { status, login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const target = targetFrom(location.state?.from);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [reveal, setReveal] = useState(false);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  useViewEntry(
    "login",
    ({ q }) => {
      fadeUp(q("[data-enter]"), { y: 14, stagger: 0.05 });
    },
    [],
  );

  if (status === "authenticated") return <Navigate to={target} replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    setFormError(null);
    setFieldErrors({});
    try {
      await login(email.trim(), password);
      navigate(target, { replace: true });
    } catch (err) {
      if (err?.status === 422) {
        const map = toFieldErrors(err.errors);
        setFieldErrors(map);
        if (!Object.keys(map).length) setFormError({ message: "Check your email and password." });
      } else {
        setFormError({ status: err?.status, message: loginMessage(err) });
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="grid gap-[22px] [@media(max-height:760px)]:gap-[14px]">
      <AuthHeader icon="login" title="Sign in" subtitle="Use your Collabor8r email and password." />
      <Perks
        items={[
          ["kanban", "Boards, backlog and sprints for every project"],
          ["wiki", "Comments, attachments and wiki in one place"],
          ["shield", "Roles that control who can change what"],
        ]}
      />

      <form
        noValidate
        onSubmit={submit}
        onChange={() => setFormError(null)}
        className="grid gap-[14px] [@media(max-height:760px)]:gap-[10px]"
        data-enter
      >
        <Input
          label={withIcon("mail", "Email")}
          type="email"
          name="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldError(fieldErrors.email)}
          hint="Use the address you registered with."
          required
        />

        {/* Eye button centred on the input (18px label + 6px gap + 44px input), so hint and error lines do not move it. */}
        <div className="relative">
          <Input
            label={withIcon("lock", "Password")}
            type={reveal ? "text" : "password"}
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldError(fieldErrors.password)}
            hint="Enter the password you set for this account."
            required
            className="[&>label]:leading-[18px] [&_input]:pr-[48px]"
          />
          <Button
            iconOnly
            variant="ghost"
            size="sm"
            icon={reveal ? "eyeOff" : "eye"}
            pressed={reveal}
            aria-label={reveal ? "Hide password" : "Show password"}
            onClick={() => setReveal((r) => !r)}
            className="absolute right-[6px] top-[46px] -translate-y-1/2"
          />
        </div>

        <FormAlert error={formError} />

        <Button type="submit" variant="ember" loading={pending} className="w-full justify-center">
          Sign in
        </Button>
      </form>

      <GoogleBlock label="Sign in with Google" />

      <p data-enter className="text-center text-muted text-[14px]">
        New to Collabor8r?{" "}
        <Link to="/register" className="font-semibold text-[color:var(--ember-t)] hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
