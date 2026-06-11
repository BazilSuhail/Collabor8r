// feat(pages/auth/RegisterPage): create an account and sign the new user straight in.
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useViewEntry, fadeUp } from "../../utils/motion.js";
import { toFieldErrors } from "../../utils/formErrors.js";
import Button from "../../components/ui/Button.jsx";
import Input from "../../components/ui/Input.jsx";
import { AuthHeader, FormAlert, GoogleBlock, fieldError, messageOr, withIcon } from "../../components/auth/AuthParts.jsx";

export default function RegisterPage() {
  const { status, register } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  useViewEntry(
    "register",
    ({ q }) => {
      fadeUp(q("[data-enter]"), { y: 14, stagger: 0.05 });
    },
    [],
  );

  if (status === "authenticated") return <Navigate to="/dashboard" replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (pending) return;
    setFormError(null);
    if (password !== confirm) {
      setFieldErrors({ confirm: "The passwords do not match." });
      return;
    }
    setFieldErrors({});
    setPending(true);
    try {
      await register({
        email: email.trim(),
        password,
        ...(displayName.trim() ? { displayName: displayName.trim() } : {}),
      });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      if (err?.status === 409) {
        setFieldErrors({ email: "This email is already registered." });
      } else if (err?.status === 422) {
        const map = toFieldErrors(err.errors);
        setFieldErrors(map);
        if (!Object.keys(map).length) setFormError({ message: "Check the highlighted fields." });
      } else if (err?.status === 429) {
        setFormError({ status: 429, message: messageOr(err.message, "Too many attempts. Try again in a few minutes.") });
      } else {
        setFormError({ status: err?.status, message: messageOr(err?.message, "Could not create your account. Try again.") });
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="grid gap-[22px] [@media(max-height:760px)]:gap-[14px]">
      <AuthHeader icon="leads" title="Create account" subtitle="Passwords need at least 8 characters." />
     
      <form
        noValidate
        onSubmit={submit}
        onChange={() => setFormError(null)}
        className="grid gap-[14px] [@media(max-height:760px)]:gap-[10px]"
        data-enter
      >
        <Input
          label={withIcon("user", "Display name")}
          name="displayName"
          autoComplete="name"
          hint="Optional. Shown to people you work with."
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          error={fieldError(fieldErrors.displayName)}
        />
        <Input
          label={withIcon("mail", "Email")}
          type="email"
          name="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldError(fieldErrors.email)}
          hint="Use an address you can access."
          required
        />
        <Input
          label={withIcon("lock", "Password")}
          type="password"
          name="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldError(fieldErrors.password)}
          hint="At least 8 characters."
          required
        />
        <Input
          label={withIcon("lock", "Confirm password")}
          type="password"
          name="confirm"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={fieldError(fieldErrors.confirm)}
          hint="Re-enter the same password."
          required
        />

        <FormAlert error={formError} />

        <Button type="submit" variant="ember" loading={pending} className="w-full justify-center">
          Create account
        </Button>
      </form>

      <GoogleBlock label="Sign up with Google" />

      <p data-enter className="text-center text-muted text-[14px]">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-[color:var(--ember-t)] hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
