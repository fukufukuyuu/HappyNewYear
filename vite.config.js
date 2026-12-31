import { createReadStream, copyFileSync, existsSync, statSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";

const projectDirectory = import.meta.dirname;
const clientDirectory = path.resolve(projectDirectory, "client");
const outputDirectory = path.resolve(projectDirectory, "dist", "public");
const cardPdfNames = ["nengazyo-Omote.pdf", "nengazyo-aura.pdf"];
const pdfSearchDirectories = [
  projectDirectory,
  clientDirectory,
  path.join(clientDirectory, "public"),
];

function findCardPdf(fileName) {
  return pdfSearchDirectories
    .map((directory) => path.join(directory, fileName))
    .find((filePath) => existsSync(filePath) && statSync(filePath).isFile());
}

const serveCardPdfs = {
  name: "serve-card-pdfs",
  configureServer(server) {
    server.middlewares.use((request, response, next) => {
      const requestPath = new URL(request.url ?? "/", "http://localhost").pathname;
      const fileName = cardPdfNames.find((name) => requestPath === `/${name}`);
      const filePath = fileName && findCardPdf(fileName);
      if (!filePath) return next();

      response.statusCode = 200;
      response.setHeader("Content-Type", "application/pdf");
      response.setHeader("Content-Length", statSync(filePath).size);
      response.setHeader("Access-Control-Allow-Origin", "*");
      if (request.method === "HEAD") {
        response.end();
        return;
      }
      createReadStream(filePath).pipe(response);
    });
  },
};

const copyCardPdfs = {
  name: "copy-card-pdfs",
  apply: "build",
  closeBundle() {
    for (const fileName of cardPdfNames) {
      const sourcePath = findCardPdf(fileName);
      if (sourcePath) copyFileSync(sourcePath, path.join(outputDirectory, fileName));
    }
  },
};

export default defineConfig({
  root: clientDirectory,
  publicDir: path.join(clientDirectory, "public"),
  plugins: [serveCardPdfs, copyCardPdfs],
  build: {
    outDir: outputDirectory,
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
