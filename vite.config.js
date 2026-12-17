import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const isGitHubPages = process.env.GITHUB_ACTIONS === "true";

export default defineConfig({
  plugins: [react()],
  // Project Pages serves this repository below /irakode/.
  // Local development keeps the normal root path.
  base: isGitHubPages ? "/irakode/" : "/"
});
