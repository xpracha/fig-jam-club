"use client";

import { PageErrorState } from "@/components/page-error-state";

import { fontVariables } from "./fonts";

import "./globals.css";

// GlobalError — replaces the root layout when it fails, so it brings its own <html>, fonts and styles
const GlobalError = ({ retry }: { error: unknown; retry: () => void }) => (
  <html lang="en" className={fontVariables}>
    <body>
      <title>Something went wrong · FI-g Jam Club</title>
      <div className="flex min-h-svh flex-col">
        <PageErrorState retry={retry} />
      </div>
    </body>
  </html>
);

export default GlobalError;
