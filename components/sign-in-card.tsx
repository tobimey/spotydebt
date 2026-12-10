"use client";

import { Music2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

/**
 * Interactive sign-in card that starts the Spotify OAuth flow through Better Auth.
 *
 * @returns The sign-in button and error feedback.
 */
export const SignInCard = () => {
  const [isPending, setIsPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSignIn = async () => {
    setIsPending(true);
    setErrorMessage(null);

    try {
      const result = await authClient.signIn.social({
        callbackURL: "/",
        provider: "spotify",
      });

      if (result.error !== null) {
        setErrorMessage(
          result.error.message ?? "Could not start Spotify sign-in."
        );
        setIsPending(false);
      }
    } catch {
      setErrorMessage("Could not start Spotify sign-in. Please try again.");
      setIsPending(false);
    }
  };

  return (
    <div className="border-border bg-card flex w-full flex-col gap-5 border p-6">
      <div className="flex flex-col gap-2">
        <p className="text-muted-foreground text-sm leading-relaxed">
          Connect your Spotify account to see what is currently playing and add
          or remove songs from your favorites.
        </p>
      </div>
      <div className="flex flex-col gap-3">
        <Button
          className="w-full"
          disabled={isPending}
          onClick={() => {
            void handleSignIn();
          }}
          type="button"
        >
          <Music2 aria-hidden="true" data-icon="inline-start" />
          {isPending ? "Connecting to Spotify..." : "Sign in with Spotify"}
        </Button>
        {errorMessage === null ? null : (
          <p className="text-destructive text-xs" role="alert">
            {errorMessage}
          </p>
        )}
      </div>
    </div>
  );
};
