import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import BotonSalir from "./BotonSalir";
import EnlacePanel from "./EnlacePanel";

const WHATSAPP = "https://wa.me/593995191437";

type Clase = { id: string; titulo: string; orden: number };
type PorVenir = { curso_id: string; titulo: string; orden: number };
type Curso = { id: string; titulo: string; clases: Clase[] };
type Inscripcion = {
  vence_excepcion: string | null;
  grupos: { nombre: string; fecha_inicio: string; meses_acceso: number } | null;
};

function fechaVencimiento(i: Inscripcion): Date | null {
  if (i.vence_excepcion) return new Date(i.vence_excepcion + "T12:00:00");
  if (!i.grupos) return null;
  const f = new Date(i.grupos.fecha_inicio + "T12:00:00");
  f.setMonth(f.getMonth() + i.grupos.meses_acceso);
  return f;
}

function formatoFecha(d: Date) {
  return d.toLocaleDateString("es-EC", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

const botonWhatsApp =
  "mt-5 inline-block rounded bg-[#0b589c] px-5 py-3 text-sm text-white transition hover:bg-[#094a84]";

export default async function Aula({
  searchParams,
}: {
  searchParams: Promise<{ como?: string }>;
}) {
  const { como } = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: alumna } = await supabase
    .from("alumnas")
    .select("id, nombre, es_admin")
    .eq("user_id", user.id)
    .maybeSingle();

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  let cursos: Curso[] = [];
  let inscripciones: Inscripcion[] = [];
  let simulandoGrupo: string | null = null;
  let porVenir: PorVenir[] = [];
  let vistas = new Set<string>();

  if (alumna) {
    // Las administradoras pueden ver el aula como la vería una alumna de un grupo.
    if (alumna.es_admin && como) {
      const { data: g } = await supabase
        .from("grupos")
        .select(
          "nombre, fecha_inicio, meses_acceso, liberado_hasta, curso_id, cursos(titulo)"
        )
        .eq("id", como)
        .maybeSingle();

      if (g) {
        const grupo = g as unknown as {
          nombre: string;
          fecha_inicio: string;
          meses_acceso: number;
          liberado_hasta: number;
          curso_id: string;
          cursos: { titulo: string } | null;
        };
        simulandoGrupo = grupo.nombre;

        const insc: Inscripcion = {
          vence_excepcion: null,
          grupos: {
            nombre: grupo.nombre,
            fecha_inicio: grupo.fecha_inicio,
            meses_acceso: grupo.meses_acceso,
          },
        };
        inscripciones = [insc];

        const venceSim = fechaVencimiento(insc);
        if (venceSim && venceSim >= hoy) {
          const { data: dataClases } = await supabase
            .from("clases")
            .select("id, titulo, orden")
            .eq("curso_id", grupo.curso_id)
            .eq("visible", true)
            .lte("orden", grupo.liberado_hasta)
            .order("orden");
          const clasesSim = (dataClases ?? []) as unknown as Clase[];

          const { data: dataPV } = await supabase
            .from("clases")
            .select("titulo, orden")
            .eq("curso_id", grupo.curso_id)
            .eq("visible", true)
            .gt("orden", grupo.liberado_hasta)
            .order("orden");
          porVenir = (
            (dataPV ?? []) as unknown as { titulo: string; orden: number }[]
          ).map((p) => ({
            curso_id: grupo.curso_id,
            titulo: p.titulo,
            orden: p.orden,
          }));
          if (clasesSim.length > 0) {
            cursos = [
              {
                id: grupo.curso_id,
                titulo: grupo.cursos?.titulo ?? "Curso",
                clases: clasesSim,
              },
            ];
          }
        }
      }
    }

    if (!simulandoGrupo) {
      const { data: dataCursos } = await supabase
        .from("cursos")
        .select("id, titulo, clases(id, titulo, orden)")
        .order("titulo")
        .order("orden", { referencedTable: "clases" });
      cursos = (dataCursos ?? []) as unknown as Curso[];

      const { data: dataIns } = await supabase
        .from("inscripciones")
        .select("vence_excepcion, grupos(nombre, fecha_inicio, meses_acceso)")
        .eq("alumna_id", alumna.id)
        .eq("aprobada", true);
      inscripciones = (dataIns ?? []) as unknown as Inscripcion[];

      const { data: dataVistas } = await supabase
        .from("vistas")
        .select("clase_id")
        .eq("alumna_id", alumna.id);
      vistas = new Set(
        ((dataVistas ?? []) as unknown as { clase_id: string }[]).map(
          (v) => v.clase_id
        )
      );

      const { data: dataPV } = await supabase.rpc("clases_por_venir");
      porVenir = (dataPV ?? []) as unknown as PorVenir[];
    }
  }

  const accesos = inscripciones.flatMap((i) => {
    const vence = fechaVencimiento(i);
    return i.grupos && vence ? [{ nombre: i.grupos.nombre, vence }] : [];
  });
  const hayVigente = accesos.some((a) => a.vence >= hoy);
  const ultimaVencida = accesos
    .filter((a) => a.vence < hoy)
    .sort((a, b) => b.vence.getTime() - a.vence.getTime())[0];

  return (
    <main className="min-h-screen bg-[#f4f0e7]">
      <header className="bg-[#0b589c] py-5">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-sandalo.svg"
            alt="Sándalo Center"
            className="h-10 w-auto brightness-0 invert opacity-95"
          />
          <div className="flex items-center gap-4">
            <EnlacePanel />
            <BotonSalir />
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-6 py-14">
        {alumna ? (
          <>
            {simulandoGrupo && (
              <div className="mb-8 rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                Vista de administradora: así ve el aula una alumna del grupo{" "}
                <strong>{simulandoGrupo}</strong>.{" "}
                <Link href="/admin/grupos" className="underline">
                  Volver a Grupos
                </Link>
              </div>
            )}
            <p className="text-xs uppercase tracking-[0.2em] text-[#0b589c]">
              Aula virtual
            </p>
            <h1 className="mt-2 font-serif text-3xl italic text-[#0b589c]">
              Hola, {simulandoGrupo ? "alumna" : alumna.nombre}
            </h1>

            {accesos.map((a, idx) => (
              <p key={idx} className="mt-3 text-sm text-gray-600">
                {a.nombre} ·{" "}
                {a.vence >= hoy ? "tu acceso vence el" : "tu acceso venció el"}{" "}
                {formatoFecha(a.vence)}
              </p>
            ))}

            {cursos.length === 0 ? (
              <div className="mt-10 rounded bg-white p-6 shadow-sm">
                {!hayVigente && ultimaVencida ? (
                  <>
                    <h2 className="font-serif text-2xl text-[#0b589c]">
                      Tu acceso venció
                    </h2>
                    <p className="mt-3 text-gray-700">
                      Tu acceso a {ultimaVencida.nombre} venció el{" "}
                      {formatoFecha(ultimaVencida.vence)}. Si quieres renovarlo
                      o tienes alguna duda, escríbenos y lo coordinamos.
                    </p>
                    <a
                      href={WHATSAPP}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={botonWhatsApp}
                    >
                      Escribir por WhatsApp
                    </a>
                  </>
                ) : accesos.length === 0 ? (
                  <>
                    <h2 className="font-serif text-2xl text-[#0b589c]">
                      Aún no tienes un grupo asignado
                    </h2>
                    <p className="mt-3 text-gray-700">
                      Tu cuenta está activa, pero todavía no estás inscrita en
                      un grupo. Escríbenos y el equipo de Sándalo Center lo
                      resuelve.
                    </p>
                    <a
                      href={WHATSAPP}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={botonWhatsApp}
                    >
                      Escribir por WhatsApp
                    </a>
                  </>
                ) : (
                  <>
                    <h2 className="font-serif text-2xl text-[#0b589c]">
                      Todavía no hay clases liberadas
                    </h2>
                    <p className="mt-3 text-gray-700">
                      Tu grupo está inscrito, pero aún no se libera la primera
                      clase. Cuando esté disponible la verás aquí.
                    </p>
                  </>
                )}
              </div>
            ) : (
              cursos.map((curso) => (
                <div key={curso.id} className="mt-10">
                  <h2 className="font-serif text-2xl text-[#0b589c]">
                    {curso.titulo}
                  </h2>
                  <ul className="mt-4 space-y-3">
                    {curso.clases.map((clase) => (
                      <li key={clase.id}>
                        <Link
                          href={`/aula/clase/${clase.id}`}
                          className="flex items-center gap-4 rounded bg-white px-4 py-3 shadow-sm transition hover:shadow-md"
                        >
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0b589c] text-sm text-white">
                            {clase.orden}
                          </span>
                          <span className="flex-1 text-gray-800">{clase.titulo}</span>
                          {vistas.has(clase.id) && (
                            <span className="flex items-center gap-1 text-xs text-green-700">
                              <svg
                                viewBox="0 0 24 24"
                                className="h-4 w-4"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="M5 13l4 4L19 7" />
                              </svg>
                              Vista
                            </span>
                          )}
                        </Link>
                      </li>
                    ))}
                    {porVenir
                      .filter(
                        (p) =>
                          p.curso_id === curso.id &&
                          !curso.clases.some((c) => c.orden === p.orden)
                      )
                      .map((p) => (
                        <li
                          key={`pv-${p.orden}`}
                          className="flex items-center gap-4 rounded bg-white/60 px-4 py-3 text-gray-500 shadow-sm"
                        >
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-300 text-sm text-white">
                            {p.orden}
                          </span>
                          <span className="flex-1">{p.titulo}</span>
                          <span className="flex items-center gap-1 text-xs">
                            <svg
                              viewBox="0 0 24 24"
                              className="h-4 w-4"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <rect x="5" y="11" width="14" height="9" rx="2" />
                              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                            </svg>
                            Próximamente
                          </span>
                        </li>
                      ))}
                  </ul>
                </div>
              ))
            )}
          </>
        ) : (
          <>
            <h1 className="font-serif text-3xl italic text-[#0b589c]">
              Tu cuenta aún no está activada
            </h1>
            <p className="mt-4 text-gray-700">
              Tu correo todavía no está registrado en el aula. Escríbenos por
              WhatsApp para que el equipo de Sándalo Center lo habilite.
            </p>
            <a
              href={WHATSAPP}
              target="_blank"
              rel="noopener noreferrer"
              className={botonWhatsApp}
            >
              Escribir por WhatsApp
            </a>
          </>
        )}
      </section>
    </main>
  );
}
