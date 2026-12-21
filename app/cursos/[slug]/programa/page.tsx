import Link from "next/link";
import { notFound } from "next/navigation";
import { courses } from "../../data";
import VisorPdf from "./VisorPdf";

export default async function ProgramaPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = courses.find((c) => c.slug === slug);

  if (!course || !course.pdf) return notFound();

  return (
    <main className="min-h-screen bg-stone-100">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-[#0b589c] px-4 py-3 text-white shadow">
        <Link
          href={`/cursos/${course.slug}`}
          className="rounded bg-white/15 px-4 py-2 text-base font-medium hover:bg-white/25"
        >
          ← Volver al curso
        </Link>
        <a
          href={course.pdf}
          download={`${course.slug}-sandalo-center.pdf`}
          className="rounded border border-white/60 px-4 py-2 text-sm hover:bg-white/10"
        >
          Descargar PDF
        </a>
      </header>
      <VisorPdf url={course.pdf} />
    </main>
  );
}
