/**
 * R2-18: the desktop line needs a mouse (hover and a fine pointer) and a desktop-width screen. Any touch device (coarse
 * pointer or no hover) and any phone-width screen read "Tap to continue", so a 375 px viewport never says "Click or
 * press" even when its browser reports a fine pointer (an emulated phone, a desktop browser shrunk to phone size).
 *
 * A plain module, not part of the client TapHint file, so a page that only needs the classes (books) does not pull the
 * stage hooks and the motion beats into its bundle.
 */
// Written out whole: Tailwind finds classes by scanning the source, so a class built from parts would never be generated.
export const TOUCH_HINT_CLASS = "inline [@media(hover:hover)_and_(pointer:fine)_and_(min-width:768px)]:hidden";
export const DESKTOP_HINT_CLASS = "hidden [@media(hover:hover)_and_(pointer:fine)_and_(min-width:768px)]:inline";
