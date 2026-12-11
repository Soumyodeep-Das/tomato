import Image from "next/image";

/**
 * Temporary Stage 1 foundation root page; replaced by the full TOMATO
 * editorial landing page in Stage 2.
 */
export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#FFFFFA] px-6 py-16 text-[#000103]">
      <div className="flex max-w-lg flex-col items-center text-center">
        <Image
          src="/logo.png"
          alt="TOMATO"
          width={72}
          height={72}
          priority
          className="mb-6"
        />
        <span className="mb-3 inline-flex items-center rounded-full border border-[#333138]/15 px-3 py-1 text-xs font-medium tracking-wide text-[#333138] uppercase">
          Stage 1 Foundation Ready
        </span>
        <h1 className="text-4xl font-semibold tracking-tight text-[#000103]">
          TOMATO Marketplace
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#333138]">
          Freelance project and milestone management platform foundation.
        </p>
      </div>
    </main>
  );
}
