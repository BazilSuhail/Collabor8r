import { useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { flip } from "../../utils/motion.js";
import { ToastViewport as ToastStack } from "./Toast.jsx";
import { removeToast, setToastSource, useToast, useToastStore } from "../../stores/toastStore.js";

// Mount once (main.jsx). Wires the toast store to the presentational stack in Toast.jsx.
export default function ToastViewport() {
  const items = useToastStore((s) => s.items);
  const politeText = useToastStore((s) => s.politeText);
  const alertText = useToastStore((s) => s.alertText);
  const { dismiss } = useToast();
  const rootRef = useRef(null);
  const returnRef = useRef(null);

  // Alt+T jumps focus to the newest toast. Escape on a toast returns focus here.
  useEffect(() => {
    const onKey = (e) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.key.toLowerCase() !== "t") return;
      const nodes = rootRef.current ? rootRef.current.querySelectorAll("[data-key]") : [];
      const newest = nodes[nodes.length - 1];
      if (!newest) return;
      e.preventDefault();
      returnRef.current = document.activeElement;
      newest.focus({ preventScroll: true });
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <ToastStack
      items={items}
      rootRef={rootRef}
      politeText={politeText}
      alertText={alertText}
      onDismiss={(id, opts = {}) => {
        dismiss(id);
        if (opts.restore && returnRef.current && returnRef.current.isConnected) {
          returnRef.current.focus({ preventScroll: true });
        }
      }}
      onGone={(id) => flip(rootRef.current, () => flushSync(() => removeToast(id)))}
      onHoverChange={(on) => setToastSource("hover", on)}
      onFocusChange={(on) => setToastSource("focus", on)}
    />
  );
}
