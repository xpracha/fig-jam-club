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
  // Re-declared so dependency analyzers see @shadcn/lint as used.
  jsPlugins: shadcn.jsPlugins,
});
