import localFont from "next/font/local";

// Static ttf, SIL OFL. Files live in public/fonts (see OFL-*.txt there).
export const displayFont = localFont({
  src: [{ path: "../../public/fonts/BricolageGrotesque-Bold.ttf", weight: "700", style: "normal" }],
  variable: "--font-display-src",
  display: "swap",
});

export const bodyFont = localFont({
  src: [
    { path: "../../public/fonts/Geist-Regular.ttf", weight: "400", style: "normal" },
    { path: "../../public/fonts/Geist-SemiBold.ttf", weight: "600", style: "normal" },
  ],
  variable: "--font-body-src",
  display: "swap",
});

/** Class names that define --font-display-src and --font-body-src. Put on a wrapper (or <html>, wiring lane). */
export const fontVariables = `${displayFont.variable} ${bodyFont.variable}`;
