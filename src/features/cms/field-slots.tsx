"use client";

import { createContext, useContext, type ReactNode } from "react";
import { FieldsView } from "@/features/cms/custom-content";

type Source = { visibility?: boolean; customFields?: unknown };
const SlotContext = createContext<Source>({});

/** Gives a designed section the custom fields saved on its CMS block. */
export function FieldSlots({ source, children }: { source: unknown; children: ReactNode }) {
  return <SlotContext.Provider value={(source ?? {}) as Source}>{children}</SlotContext.Provider>;
}

export function FieldSlot({ at }: { at: "top" | "bottom" }) {
  const source = useContext(SlotContext);
  return source.visibility === false ? null : <FieldsView fields={source.customFields} where={at} />;
}
