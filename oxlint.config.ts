import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";
import next from "ultracite/oxlint/next";
import react from "ultracite/oxlint/react";
import shadcn from "ultracite/oxlint/shadcn";

export default defineConfig({
  extends: [core, react, next, shadcn],
  // `env` is not inherited through `extends`, so it is declared here.
  env: {
    browser: true,
    node: true,
  },
  // Generated code (shadcn CLI, Better Auth CLI) doesn't follow ultracite's style rules.
  ignorePatterns: ["src/components/ui/**", "src/server/db/auth-schema.ts"],
  // Re-declared so dependency analyzers see @shadcn/lint as used.
  jsPlugins: shadcn.jsPlugins,
  overrides: [
    {
      files: ["src/components/**", "src/lib/**"],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            patterns: [
              {
                group: ["@/modules", "@/modules/**", "@/server", "@/server/**"],
                message:
                  "Shared code in components/ and lib/ must not import from modules/ or server/ (see README).",
              },
            ],
          },
        ],
      },
    },
  ],
});
