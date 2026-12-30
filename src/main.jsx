import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router";
import { AuthProvider } from "./context/AuthContext";
import App from "./APP";
import "./index.css";

const hashRoutes = ["android", "pages"].includes(
  import.meta.env.MODE
);

const app = (
  <AuthProvider>
    <App />
  </AuthProvider>
);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    {hashRoutes ? (
      <HashRouter>{app}</HashRouter>
    ) : (
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        {app}
      </BrowserRouter>
    )}
  </StrictMode>
);
