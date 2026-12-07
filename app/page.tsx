import Image from "next/image";

/**
 * Landing page component for the application.
 *
 * @returns The rendered home page view.
 */
export default function Home() {
  return (
    <div className="bg-background flex flex-1 flex-col items-center justify-center font-sans">
      <main className="bg-background flex w-full max-w-3xl flex-1 flex-col items-center justify-between px-16 py-32 sm:items-start">
        <Image
          alt="Next.js logo"
          className="h-5 w-[100px] dark:invert"
          height={20}
          preload
          src="/next.svg"
          width={100}
        />
        <div className="flex flex-col items-center gap-6 text-center sm:items-start sm:text-left">
          <h1 className="text-foreground max-w-xs text-3xl leading-10 font-semibold tracking-tight">
            To get started, edit the{" "}
            <code className="bg-muted rounded px-1.5 py-0.5 font-mono text-sm">
              page.tsx
            </code>{" "}
            file.
          </h1>
          <p className="text-muted-foreground max-w-md text-lg leading-8">
            Looking for a starting point or more instructions? Head over to{" "}
            <a
              className="text-foreground font-medium"
              href="https://vercel.com/templates?framework=next.js&utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
            >
              Templates
            </a>{" "}
            or the{" "}
            <a
              className="text-foreground font-medium"
              href="https://nextjs.org/learn?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
            >
              Learning
            </a>{" "}
            center.
          </p>
        </div>
        <div className="flex flex-col gap-4 text-base font-medium sm:flex-row">
          <a
            className="bg-foreground text-background hover:bg-foreground/85 flex h-12 w-full items-center justify-center gap-2 rounded-full px-5 transition-colors md:w-[158px]"
            href="https://vercel.com/new?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
            rel="noopener noreferrer"
            target="_blank"
          >
            <Image
              alt="Vercel logomark"
              className="h-[14px] w-4 dark:invert"
              height={14}
              src="/vercel.svg"
              width={16}
            />
            Deploy Now
          </a>
          <a
            className="border-border hover:bg-muted flex h-12 w-full items-center justify-center rounded-full border border-solid px-5 transition-colors hover:border-transparent md:w-[158px]"
            href="https://nextjs.org/docs?utm_source=create-next-app&utm_medium=appdir-template-tw&utm_campaign=create-next-app"
            rel="noopener noreferrer"
            target="_blank"
          >
            Documentation
          </a>
        </div>
      </main>
    </div>
  );
}
