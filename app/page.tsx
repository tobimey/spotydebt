import { redirect } from "next/navigation";
import { Suspense } from "react";

import { NowPlaying } from "@/components/now-playing";
import { getSessionUser } from "@/lib/session";

const PlayerFallback = () => (
  <div className="flex w-full flex-col gap-6">
    <div className="flex items-center justify-between">
      <div className="bg-muted h-4 w-24 animate-pulse" />
      <div className="bg-muted h-7 w-20 animate-pulse" />
    </div>
    <div className="border-border bg-card flex flex-col gap-4 border p-6">
      <div className="bg-muted aspect-square w-full animate-pulse" />
      <div className="bg-muted h-5 w-2/3 animate-pulse" />
      <div className="bg-muted h-4 w-1/2 animate-pulse" />
    </div>
  </div>
);

const AuthenticatedPlayer = async () => {
  const user = await getSessionUser();

  if (!user) {
    redirect("/sign-in");
  }

  return <NowPlaying userName={user.name} />;
};

/**
 * Main application page with a static shell and session-gated now-playing view behind Suspense.
 *
 * @returns The rendered home page.
 */
export default function HomePage() {
  return (
    <div className="bg-background text-foreground flex flex-1 flex-col">
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-6 py-12">
        <header className="flex items-center justify-between">
          <h1 className="font-heading text-2xl font-semibold tracking-wider uppercase">
            Spotyfav
          </h1>
        </header>
        <Suspense fallback={<PlayerFallback />}>
          <AuthenticatedPlayer />
        </Suspense>
      </main>
    </div>
  );
}
