import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import Chat from "./Components/Chat";
import "./index.css";

const App = () => (
	<StrictMode>
		<Chat />
	</StrictMode>
);

const rootElement = document.getElementById("root");
if (!rootElement) {
	throw new Error("Root element not found");
}

createRoot(rootElement).render(<App />);
