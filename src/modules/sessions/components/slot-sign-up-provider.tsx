"use client";

import { createContext, use } from "react";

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
}: SlotSignUpProviderProps) => (
  <SlotSignUpContext value={{ sessionId, access }}>
    {children}
  </SlotSignUpContext>
);

// useSlotSignUp — the session and the viewer's sign-up access
export const useSlotSignUp = (): SlotSignUpContextValue => {
  const value = use(SlotSignUpContext);
  if (!value) {
    throw new Error("useSlotSignUp must be used inside <SlotSignUpProvider>");
  }
  return value;
};
