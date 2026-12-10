import { defineConfig } from "oxlint";
import antiSlop from "ultracite/oxlint/anti-slop";
import core from "ultracite/oxlint/core";
import { jsPluginSettings, selectJsPlugins } from "ultracite/oxlint/js-plugins";
import landmines from "ultracite/oxlint/landmines";
import next from "ultracite/oxlint/next";
import nextJsPlugins from "ultracite/oxlint/next/js-plugins";
import react from "ultracite/oxlint/react";
import shadcn from "ultracite/oxlint/shadcn";
import vitest from "ultracite/oxlint/vitest";

const jsPlugins = selectJsPlugins([
  "github",
  "jsdoc-js",
  "sonarjs",
  "tsdoc",
  "react-doctor",
]);

export default defineConfig({
  env: core.env,
  extends: [
    core,
    react,
    next,
    vitest,
    jsPlugins,
    nextJsPlugins,
    shadcn,
    landmines,
    antiSlop,
  ],
  ignorePatterns: core.ignorePatterns,
  jsPlugins: [
    ...jsPlugins.jsPlugins,
    ...shadcn.jsPlugins,
    ...landmines.jsPlugins,
  ],
  options: {
    denyWarnings: true,
    reportUnusedDisableDirectives: "error",
    typeAware: true,
    typeCheck: true,
  },
  rules: {
    "import/no-commonjs": "error",
    "import/no-dynamic-require": "error",
    "max-depth": ["error", 4],
    "max-params": ["error", 4],
    "no-console": "error",
    "no-implicit-coercion": "error",
    "typescript/no-require-imports": "error",
    "typescript/no-var-requires": "error",
    "typescript/require-await": "error",
    "unicorn/no-array-callback-reference": "error",
    "unicorn/no-process-exit": "error",
  },
  overrides: [
    {
      files: ["**/components/ui/**"],
      rules: {
        "react-doctor/only-export-components": "off",
      },
    },
  ],
  settings: jsPluginSettings,
});
