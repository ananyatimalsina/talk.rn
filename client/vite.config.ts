import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

import { nodePolyfills } from "vite-plugin-node-polyfills";

// https://vite.dev/config/
export default defineConfig({
	// Node.js global to browser globalThis
	define: {
		global: "globalThis",
	},
	plugins: [
		react(),
		tailwindcss(),
		nodePolyfills({
			globals: { process: true, Buffer: true },
			protocolImports: true,
		}),
	],
	server: {
		proxy: {
			"/socket.io": {
				target: "http://localhost:3000",
				ws: true,
			},
		},
	},
});
