import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[55vh] max-w-3xl flex-col items-center justify-center px-5 py-16 text-center">
      <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-gold">404 · Name Era</p>
      <h1 className="serif text-5xl font-semibold text-emerald dark:text-sage">এই নামটি খুঁজে পাওয়া যায়নি</h1>
      <p className="mt-5 max-w-xl text-muted dark:text-sage/80">This name does not have a public canonical page yet. Search the local dictionary or browse the reviewed collection.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link className="rounded-full bg-emerald px-5 py-3 font-semibold text-white transition hover:bg-emerald/90" href="/">Search again</Link>
        <Link className="rounded-full border border-emerald/20 px-5 py-3 font-semibold text-emerald dark:border-sage/30 dark:text-sage" href="/explore">Browse names</Link>
      </div>
    </section>
  );
}
