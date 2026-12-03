"use client";

import { createContext, useContext } from "react";

const DrawerExtraContext = createContext<React.ReactNode>(null);

/** Lets the report page hand a node (the wallet chip) to the Method drawer without the deck knowing about it. */
export function DrawerExtraProvider({ node, children }: { readonly node: React.ReactNode; readonly children: React.ReactNode }): React.JSX.Element {
  return <DrawerExtraContext.Provider value={node}>{children}</DrawerExtraContext.Provider>;
}

export function useDrawerExtra(): React.ReactNode {
  return useContext(DrawerExtraContext);
}
