import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return "react-vendor";
          if (id.includes("node_modules/motion/")) return "motion";
          if (id.includes("node_modules/gsap/")) return "gsap";
          if (id.includes("node_modules/lucide-react/")) return "icons";
        },
      },
    },
  },
});
