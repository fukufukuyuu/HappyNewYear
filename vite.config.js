import { copyFileSync, existsSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";

const cardPdfNames = ["nengazyo-Omote.pdf", "nengazyo-aura.pdf"];

const copyCardPdfs = {
  name: "copy-card-pdfs",
  apply: "build",
  closeBundle() {
    const sourceDirectory = path.resolve(import.meta.dirname, "client");
    const outputDirectory = path.resolve(import.meta.dirname, "dist", "public");
    for (const fileName of cardPdfNames) {
      const sourcePath = path.join(sourceDirectory, fileName);
      if (existsSync(sourcePath)) {
        copyFileSync(sourcePath, path.join(outputDirectory, fileName));
      }
    }
  },
};

export default defineConfig({
  root: path.resolve(import.meta.dirname, "client"),
  publicDir: path.resolve(import.meta.dirname, "client", "public"),
  plugins: [copyCardPdfs],
  build: {
    outDir: path.resolve(import.meta.dirname, "dist", "public"),
    emptyOutDir: true,
  },
  server: {
    host: true,
    allowedHosts: [
      ".manuspre.computer",
      ".manus.computer",
      ".manus-asia.computer",
      ".manuscomputer.ai",
      ".manusvm.computer",
      "localhost",
      "127.0.0.1",
    ],
    fs: {
      strict: true,
      deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/.*", "**/.manus-logs/**"],
    },
  },
});
