import {
  JetBrains_Mono,
  Plus_Jakarta_Sans,
  Space_Grotesk,
  Syne,
} from "next/font/google";

// Each font exposes a CSS variable; globals.css maps them to the
// semantic --type-* tokens. Swap a font here, nothing else changes.

const syne = Syne({
  subsets: ["latin", "latin-ext"],
  variable: "--font-syne",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin", "latin-ext"],
  variable: "--font-space-grotesk",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-plus-jakarta",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "latin-ext"],
  variable: "--font-jetbrains-mono",
});

/** Put on <html> so every font variable is available app-wide. */
export const fontVariables = [
  syne.variable,
  spaceGrotesk.variable,
  plusJakarta.variable,
  jetbrainsMono.variable,
].join(" ");
