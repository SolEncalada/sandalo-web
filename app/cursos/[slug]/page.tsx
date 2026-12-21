import Link from "next/link";
import { notFound } from "next/navigation";
import { courses } from "../data";

export default async function CoursePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = courses.find((c) => c.slug === slug);

  if (!course) return notFound();

  return (
    <main className="min-h-screen bg-white">
      <header className="bg-[#0b589c] text-white px-6 py-16">
        <div className="max-w-2xl mx-auto">
          <Link
            href="/"
            className="text-sm text-blue-100 hover:text-white underline underline-offset-4"
          >
            ← Volver
          </Link>
          <p className="text-xs tracking-[0.2em] text-blue-100 mt-6">
            {course.pillarNum} · {course.pillarTitle}
          </p>
          <h1 className="font-serif text-3xl mt-3">{course.title}</h1>
          <p className="text-blue-100 mt-2">{course.duration}</p>
        </div>
      </header>
      <section className="max-w-2xl mx-auto px-6 py-12">
        <p className="text-stone-600 text-lg leading-relaxed">
          {course.description}
        </p>

        {course.pdf && (
          <div className="mt-10">
            <div className="flex flex-wrap gap-3">
              <a
                href={course.pdf}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded bg-[#0b589c] px-5 py-3 text-sm text-white transition hover:bg-[#094a84]"
              >
                Ver en línea
              </a>
              <a
                href={course.pdf}
                download={`${course.slug}-sandalo-center.pdf`}
                className="rounded border border-[#0b589c] px-5 py-3 text-sm text-[#0b589c] transition hover:bg-[#0b589c]/5"
              >
                Descargar PDF
              </a>
            </div>
            <p className="mt-3 text-sm text-stone-500">
              Programa completo, contenidos y certificaciones del curso.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
