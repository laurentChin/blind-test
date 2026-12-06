import fs from "node:fs";
import path from "node:path";
import { defineConfig, loadEnv } from "@rsbuild/core";
import { pluginReact } from "@rsbuild/plugin-react";
import { pluginBasicSsl } from "@rsbuild/plugin-basic-ssl";
import { pluginSvgr } from "@rsbuild/plugin-svgr";

const { publicVars } = loadEnv({ prefixes: ["REACT_APP_"] });

// Locally-trusted certificate generated with `mkcert` (see README), so the
// dev server doesn't trigger a browser security warning. Falls back to the
// self-signed pluginBasicSsl certificate when it hasn't been generated.
const srcDir = path.join(import.meta.dirname, "src");
const certDir = path.join(import.meta.dirname, ".certs");
const certPath = path.join(certDir, "localhost.pem");
const keyPath = path.join(certDir, "localhost-key.pem");
const hasLocalCert = fs.existsSync(certPath) && fs.existsSync(keyPath);

export default defineConfig({
  // An SVG imported with the `?react` suffix becomes a React component, so the
  // markup lands inline in the DOM and its `fill="currentColor"` picks up the
  // text color of the parent. Without the suffix an SVG is still a URL.
  plugins: [
    pluginReact(),
    pluginSvgr(),
    ...(hasLocalCert ? [] : [pluginBasicSsl()]),
  ],
  server: {
    port: Number(process.env.PORT) || 3000,
    // Without this, the dev server only binds the IPv6 loopback ([::1]) on
    // some setups — "localhost" resolves there and works, but 127.0.0.1
    // (which Spotify's OAuth now requires instead of "localhost", see
    // README) can't connect at all.
    host: "0.0.0.0",
    https: hasLocalCert
      ? { cert: fs.readFileSync(certPath), key: fs.readFileSync(keyPath) }
      : undefined,
    // The backstage's authentication runs on the game server but has to be
    // same-origin for its session cookie. The server picks HTTPS from the same
    // certificate as this config does.
    // The themes API (/api/backstage) rides on that same cookie.
    proxy: {
      "/api/auth": {
        target: `${hasLocalCert ? "https" : "http"}://localhost:5001`,
        secure: false,
      },
      "/api/backstage": {
        target: `${hasLocalCert ? "https" : "http"}://localhost:5001`,
        secure: false,
      },
    },
  },
  html: {
    template: "./public/index.html",
  },
  resolve: {
    // "@/" maps to src/ and "@<folder>" to its main subfolders, so imports never
    // need to be relative. Keep in sync with jest.config.mjs
    // (moduleNameMapper) and jsconfig.json (editor).
    alias: {
      "@": srcDir,
      "@components": path.join(srcDir, "components"),
      "@contexts": path.join(srcDir, "contexts"),
      "@design-system": path.join(srcDir, "design-system"),
      "@helpers": path.join(srcDir, "helpers"),
      "@pages": path.join(srcDir, "pages"),
      "@styles": path.join(srcDir, "styles"),
    },
  },
  source: {
    define: publicVars,
  },
  output: {
    distPath: {
      root: "build",
    },
  },
});
