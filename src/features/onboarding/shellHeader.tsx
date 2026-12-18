// The shell's header (← , «Hopp over», the progress bar) for a page that
// draws it itself: the map pages put it at the top of their sheet, over the
// full-bleed map (prototype v69 mapmode; audit 2026-12-09 a21/b11).
import { createContext, useContext, type ReactNode } from "react";

export const ShellHeaderContext = createContext<ReactNode>(null);

export function ShellHeader() {
  return <>{useContext(ShellHeaderContext)}</>;
}
