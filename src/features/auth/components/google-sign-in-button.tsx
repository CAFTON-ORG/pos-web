"use client";

import Script from "next/script";
import { useRef } from "react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api/client";
import { useSignInWithGoogle } from "../hooks/use-login";
import type { AuthResult } from "../types";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
            auto_select?: boolean;
          }) => void;
          renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
          disableAutoSelect: () => void;
        };
      };
    };
  }
}

/** Google sign-in, and sign-up: a Google account new to the POS gets an
 * account with no business yet (pos-api#57). Uses the explicit button only: One Tap's
 * auto-select would silently sign in whoever last used Google on a shared
 * register. */
export function GoogleSignInButton({
  onSuccess,
  onError,
}: {
  onSuccess: (result: AuthResult) => void;
  /** Show the failure on the form; without it, it's a toast. */
  onError?: (message: string) => void;
}) {
  const buttonRef = useRef<HTMLDivElement>(null);
  const signInWithGoogle = useSignInWithGoogle();
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  if (!clientId) {
    return (
      <p className="rounded-md border border-dashed p-3 text-center text-xs text-muted-foreground">
        Google sign-in needs <code>NEXT_PUBLIC_GOOGLE_CLIENT_ID</code> configured.
      </p>
    );
  }

  function handleCredential(response: { credential: string }) {
    signInWithGoogle.mutate(response.credential, {
      onSuccess,
      onError: (error) => {
        const message = error instanceof ApiError ? error.message : "Google sign-in failed.";
        if (onError) onError(message);
        else toast.error(message);
      },
    });
  }

  function renderButton() {
    if (!buttonRef.current || !window.google) return;
    window.google.accounts.id.initialize({ client_id: clientId!, callback: handleCredential, auto_select: false });
    window.google.accounts.id.renderButton(buttonRef.current, { theme: "outline", size: "large", width: 320 });
  }

  return (
    <>
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onReady={renderButton} />
      <div ref={buttonRef} className="flex justify-center" />
    </>
  );
}
