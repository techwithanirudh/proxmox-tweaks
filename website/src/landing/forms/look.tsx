"use client";
import { createContext, useContext } from "react";
import type { ReactNode } from "react";

import type { FormState } from "./use";

/** One of several, as the look draws it. */
export interface ChoiceProps {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  /** Set for the switch of a CPU flag. */
  small?: boolean;
}

/** The frame of a window. The stock and the restyled look each have their own. */
export interface ShellProps {
  title: string;
  note?: string;
  width: number;
  /** The height of what is inside. Without one the window is as tall as its content. */
  height?: number;
  help?: boolean;
  more?: FormState["more"];
  /** Puts back what the window opened with. */
  reset?: { off: boolean; press: () => void };
  steps?: {
    names: string[];
    at: number;
    /** The last step that can be opened. */
    reach: number;
    go: (step: number) => void;
  };
  back?: { off: boolean; press: () => void };
  main?: {
    kind: "create" | "next" | "save";
    off: boolean;
    press: () => void;
  };
  /** Gives a window that only shows something a Close button. */
  close?: boolean;
  onClose: () => void;
  children: ReactNode;
}

export interface LookParts {
  stock: boolean;
  /** An icon by its Font Awesome name. */
  Glyph: (props: { name: string }) => ReactNode;
  Choice: (props: ChoiceProps) => ReactNode;
  Shell: (props: ShellProps) => ReactNode;
}

export const Look = createContext<LookParts | null>(null);

export function useLook() {
  const look = useContext(Look);
  if (!look) {
    throw new Error("A window needs a look");
  }
  return look;
}
