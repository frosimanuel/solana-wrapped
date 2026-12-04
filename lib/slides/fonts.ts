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

// Anton (hero numbers, short headlines) and Space Mono (tags, rows, footer): docs/design/wrapped-direction.md
// section 4. Static ttf, SIL OFL; sources and sha256 in public/fonts/README.md.
export const anton = localFont({
  src: [{ path: "../../public/fonts/Anton-Regular.ttf", weight: "400", style: "normal" }],
  variable: "--font-anton",
  display: "swap",
});

export const spaceMono = localFont({
  src: [
    { path: "../../public/fonts/SpaceMono-Regular.ttf", weight: "400", style: "normal" },
    { path: "../../public/fonts/SpaceMono-Bold.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-space-mono",
  display: "swap",
});

/** Class names that define --font-bricolage, --font-anton and --font-space-mono. Goes on <html>. */
export const fontVariables = `${bricolage.variable} ${anton.variable} ${spaceMono.variable}`;
