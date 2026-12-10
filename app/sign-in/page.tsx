import { SignInCard } from "@/components/sign-in-card";

/**
 * Signed-out landing page prompting the user to sign in with Spotify.
 *
 * @returns The static sign-in page shell.
 */
export default function SignInPage() {
  return (
    <div className="bg-background text-foreground flex flex-1 flex-col">
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-6 py-16">
        <header className="flex flex-col gap-2">
          <h1 className="font-heading text-3xl font-semibold tracking-wider uppercase">
            Spotydebt
          </h1>
          <p className="text-muted-foreground text-xs tracking-widest uppercase">
            Spotify favorites cleanup
          </p>
        </header>
        <SignInCard />
      </main>
    </div>
  );
}
