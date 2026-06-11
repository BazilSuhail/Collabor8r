import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import ToastViewport from "./components/ui/ToastViewport.jsx";
import { initAuth } from "./stores/authStore.js";
import { initOrg } from "./stores/orgStore.js";
import "./styles/index.css";

initAuth();
initOrg();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <App />
      <ToastViewport />
    </BrowserRouter>
  </StrictMode>
);
