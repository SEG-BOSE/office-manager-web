import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router";
import { AuthProvider } from "./context/AuthContext";
import App from "./APP";
import "./index.css";

// Hash-based routes stay inside the packaged Android app on refresh.
const android = import.meta.env.MODE === "android";
const app = <AuthProvider><App /></AuthProvider>;

createRoot(document.getElementById("root")).render(
  <StrictMode>
    {android ? <HashRouter>{app}</HashRouter> : <BrowserRouter basename={import.meta.env.BASE_URL}>{app}</BrowserRouter>}
  </StrictMode>
);
