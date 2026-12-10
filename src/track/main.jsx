import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Track from "./Track.jsx";
import "../shared/shared.css";
import "./track.css";

createRoot(document.getElementById("root")).render(<StrictMode><Track /></StrictMode>);
