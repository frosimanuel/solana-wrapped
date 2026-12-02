import localFont from "next/font/local";

// Bricolage Grotesque is the only family (docs/design/style.md). Static ttf, SIL OFL; see public/fonts/OFL-Bricolage.txt.
export const bricolage = localFont({
  src: [
    { path: "../../public/fonts/BricolageGrotesque-Regular.ttf", weight: "400", style: "normal" },
    { path: "../../public/fonts/BricolageGrotesque-SemiBold.ttf", weight: "600", style: "normal" },
    { path: "../../public/fonts/BricolageGrotesque-ExtraBold.ttf", weight: "800", style: "normal" },
  ],
  variable: "--font-bricolage",
  display: "swap",
});

/** Class name that defines --font-bricolage. Goes on <html>. */
export const fontVariables = bricolage.variable;
