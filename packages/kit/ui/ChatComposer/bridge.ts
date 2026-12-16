import { createContext, type RefObject } from "react";

/**
 * Internal to the kit: lets Chat send a suggestion through the ChatComposer it renders, with the
 * composer's tokens, files, mode and model, exactly as a typed message goes out. Not exported.
 */
export const ChatComposerBridge = createContext<RefObject<((message: string) => void) | null> | null>(null);
