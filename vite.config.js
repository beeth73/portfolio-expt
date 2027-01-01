import { defineConfig } from "vite";

// Static output in dist/: works on Vercel, Amplify, GitHub Pages or any plain file host.
export default defineConfig({
    base: "./",
    server: { host: "127.0.0.1", port: 5175, strictPort: true },
    preview: { host: "127.0.0.1", port: 5176, strictPort: true },
    build: { target: "es2022", chunkSizeWarningLimit: 1200 }
});
