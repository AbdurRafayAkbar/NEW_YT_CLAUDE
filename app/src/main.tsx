import ReactDOM from "react-dom/client";
import { App } from "./ui/App";
import "./styles.css";

// StrictMode intentionally omitted: it double-invokes effects in dev, which
// would double-initialize the Pixi Application. Re-enable once mount is idempotent.
ReactDOM.createRoot(document.getElementById("root")!).render(<App />);
