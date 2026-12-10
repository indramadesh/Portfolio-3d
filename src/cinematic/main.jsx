import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Cinematic from "./Cinematic.jsx";
import "../shared/shared.css";
import "./cinematic.css";

createRoot(document.getElementById("root")).render(<StrictMode><Cinematic /></StrictMode>);
