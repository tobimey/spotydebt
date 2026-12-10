import { Button } from "@/components/ui/button";

/**
 * Landing page component for the application.
 *
 * @returns The rendered home page view.
 */
export default function Home() {
  return (
    <div className="bg-background text-foreground flex flex-1 flex-col">
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-start justify-center gap-6 px-6 py-20">
        <h1 className="font-heading text-3xl font-semibold tracking-wider uppercase">
          Spotyfav
        </h1>
        <p className="text-muted-foreground text-base leading-relaxed">
          Configured with shadcn/ui, Base UI primitives, the Sera style, and
          Geist Pixel via Google Fonts.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button>Get Started</Button>
          <Button variant="outline">Learn More</Button>
        </div>
      </main>
    </div>
  );
}
