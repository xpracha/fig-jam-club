"use client";

import { createContext, use, useMemo } from "react";

import type { SignUpAccess } from "../lib/sign-up-access";

interface SlotSignUpContextValue {
  sessionId: string;
  access: SignUpAccess;
}

const SlotSignUpContext = createContext<SlotSignUpContextValue | null>(null);

interface SlotSignUpProviderProps extends SlotSignUpContextValue {
  children: React.ReactNode;
}

// SlotSignUpProvider — the session and the viewer's sign-up access for one session page
export const SlotSignUpProvider = ({
  sessionId,
  access,
  children,
}: SlotSignUpProviderProps) => {
  const value = useMemo(() => ({ sessionId, access }), [sessionId, access]);

  return <SlotSignUpContext value={value}>{children}</SlotSignUpContext>;
};

// useSlotSignUp — the session and the viewer's sign-up access
export const useSlotSignUp = (): SlotSignUpContextValue => {
  const value = use(SlotSignUpContext);
  if (!value) {
    throw new Error("useSlotSignUp must be used inside <SlotSignUpProvider>");
  }
  return value;
};
