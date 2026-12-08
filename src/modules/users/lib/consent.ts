// GDPR consent given at sign-up (NFR-5). Plain helpers: the Better Auth
// config stores the result, so no "server-only" imports here either.

export interface SignUpConsent {
  termsAcceptedAt: Date;
  photoConsent: boolean;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/**
 * The consent in a sign-up request body, or undefined when the terms and the
 * privacy notice were not accepted. Only `true` counts as a yes; the time is
 * the server's, never one sent by the browser.
 */
export const consentFromSignUp = (
  body: unknown,
  now: Date
): SignUpConsent | undefined => {
  if (!isRecord(body) || body.termsAccepted !== true) {
    return undefined;
  }
  return { termsAcceptedAt: now, photoConsent: body.photoConsent === true };
};
