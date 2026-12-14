import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// React lives in client/. In development, /api calls go to the Express server on port 3001.
export default defineConfig({
  root: "client",
  plugins: [react()],
  build: { outDir: "../dist", emptyOutDir: true },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:3001",
        // The proxy sends Host: localhost:3001. Pass on the address the browser used, so the server's
        // "run sign-in on APP_URL" check sees localhost:5173 instead of redirecting in a loop.
        configure: proxy => proxy.on("proxyReq", (proxyReq, req) => {
          if (req.headers.host) proxyReq.setHeader("x-forwarded-host", req.headers.host);
        }),
      },
    },
  },
});
