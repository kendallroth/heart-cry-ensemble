import {fileURLToPath} from "node:url";

import tailwindcss from "@tailwindcss/vite";
import {createJiti} from "jiti";

import type * as RoutesUtils from "./src/utils/routes.utils";

const getAliasPath = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  // Path aliases are automatically added to TypeScript. However, some non-JS imports still require
  //   '~' prefix, rendering alternative formats (ie. '#') less useful.
  alias: {
    "#": getAliasPath("/src"),
  },
  app: {
    head: {
      link: [{rel: "icon", href: "/favicon.png"}],
      title: "Heart Cry Ensemble",
    },
    rootAttrs: {
      class: "flex flex-col w-full min-h-screen",
    },
  },
  compatibilityDate: "2025-07-15",
  components: [
    {
      path: "~/components",
      // Path prefixing gets rather rigid quickly...
      pathPrefix: false,
    },
  ],
  css: ["~/assets/css/main.css"],
  devtools: {enabled: true},
  imports: {
    dirs: ["~/modules/**"],
  },
  srcDir: "src/",
  // Must enable SSR for pre-rendered static routes/pages
  ssr: true,
  hooks: {
    async "prerender:routes"(ctx) {
      // NOTE: App source is loaded via 'jiti' as config may load natively (Node ESM needs file extensions),
      //   and string paths keep config type checking out of app source (which relies on Nuxt global types).
      const jiti = createJiti(import.meta.url);

      // Explicitly prerender all season pages (rather than relying on crawling links from seasons list)
      const {seasonList} = await jiti.import<{seasonList: {slug: string}[]}>("./src/database.temp");
      const {routeLinks} = await jiti.import<typeof RoutesUtils>("./src/utils/routes.utils");
      for (const season of seasonList) {
        ctx.routes.add(routeLinks.seasons.details(season.slug));
      }
    },
  },
  nitro: {
    prerender: {
      // Fail static generation on prerender errors (ie. broken links, render errors) to avoid silent failures
      failOnError: true,
    },
  },
  runtimeConfig: {
    // Client-side runtime configuration
    public: {
      email: "info@heartcryensemble.ca",
      // Build metadata (for debugging deployed builds)
      // NOTE: Netlify sets these automatically, but manual builds must provide some values (see 'DEPLOYMENT.md').
      build: {
        builtAt: new Date().toISOString(),
        commit: process.env.COMMIT_REF?.slice(0, 8) || "unknown",
        // Branch maps directly to environment (making Netlify 'CONTEXT' redundant without deploy previews)
        branch: process.env.BRANCH || "local",
        deployId: process.env.DEPLOY_ID || "",
      },
    },
  },
  typescript: {
    strict: true,
    // NOTE: Enabling type checking during development causes version errors with vitest
    typeCheck: "build",
  },
  vite: {
    plugins: [tailwindcss()],
  },

  //////////////////////////////////////////////////////////////////////////////////////////////////
  // Environment-specific config
  //////////////////////////////////////////////////////////////////////////////////////////////////

  $production: {
    ignore: [
      // Ignore development pages
      "src/pages/dev/**/*.vue",
    ],
  },

  //////////////////////////////////////////////////////////////////////////////////////////////////
  // Module configuration
  //////////////////////////////////////////////////////////////////////////////////////////////////

  modules: ["@nuxt/eslint", "@nuxt/fonts", "@nuxt/image", "@nuxtjs/color-mode"],
  colorMode: {
    preference: "system",
    fallback: "light",
    storage: "localStorage",
    storageKey: "hce-color-mode",
  },
  eslint: {
    config: {
      typescript: {
        tsconfigPath: "./tsconfig.json",
      },
    },
  },
  fonts: {
    // NOTE: Unlisted families can resolve to font files in '/public' (local provider), which are not cached.
    //         This causes the font to reload on refresh and briefly flash its fallback font. Listing the
    //         font family with a provider bundles it into hashed (long-term cached) build assets.
    families: [
      // Variable weight font (only supports 400 - 700)
      {name: "Instrument Sans", weights: ["400 700"], provider: "google", preload: true},
      // Serif font version only supports regular weight (400)
      {name: "Instrument Serif", weights: [400], provider: "google", preload: true},
    ],
  },
});
