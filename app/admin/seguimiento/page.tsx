import Link from "next/link";
import { requerirAdmin } from "@/app/admin/guard";
import AdminHeader from "@/app/admin/AdminHeader";
import MensajeWhatsApp from "@/app/admin/grupos/MensajeWhatsApp";

type Cliente = Awaited<ReturnType<typeof requerirAdmin>>["supabase"];

type Grupo = {
  id: string;
  nombre: string;
  liberado_hasta: number;
  curso_id: string;
  cursos: { titulo: string } | null;
};
type Clase = { id: string; titulo: string; orden: number };
type AlumnaFila = { id: string; nombre: string; correo: string };
type Vista = { alumna_id: string; clase_id: string; visto_en: string };

const campo =
  "rounded border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#0b589c]";
const botonBorde =
  "rounded border border-[#0b589c] px-4 py-2 text-sm text-[#0b589c] transition hover:bg-[#0b589c]/5";

async function traerVistas(supabase: Cliente, claseIds: string[]) {
  const todas: Vista[] = [];
  if (claseIds.length === 0) return todas;
  for (let desde = 0; ; desde += 1000) {
    const { data } = await supabase
      .from("vistas")
      .select("alumna_id, clase_id, visto_en")
      .in("clase_id", claseIds)
      .order("id")
      .range(desde, desde + 999);
    const lote = (data ?? []) as unknown as Vista[];
    todas.push(...lote);
    if (lote.length < 1000) break;
  }
  return todas;
}

export default async function Seguimiento({
  searchParams,
}: {
  searchParams: Promise<{ grupo?: string; clase?: string }>;
}) {
  const { supabase } = await requerirAdmin();
  const { grupo: grupoParam, clase: claseParam } = await searchParams;

  const { data: dataGrupos } = await supabase
    .from("grupos")
    .select("id, nombre, liberado_hasta, curso_id, cursos(titulo)")
    .order("fecha_inicio", { ascending: false });
  const grupos = (dataGrupos ?? []) as unknown as Grupo[];
  const grupo = grupos.find((g) => g.id === grupoParam) ?? grupos[0];

  let clases: Clase[] = [];
  let alumnas: AlumnaFila[] = [];
  let vistas: Vista[] = [];

  if (grupo) {
    const [{ data: dataClases }, { data: dataIns }] = await Promise.all([
      supabase
        .from("clases")
        .select("id, titulo, orden")
        .eq("curso_id", grupo.curso_id)
        .eq("visible", true)
        .lte("orden", grupo.liberado_hasta)
        .order("orden"),
      supabase
        .from("inscripciones")
        .select("alumnas(id, nombre, correo)")
        .eq("grupo_id", grupo.id)
        .eq("aprobada", true),
    ]);
    clases = (dataClases ?? []) as unknown as Clase[];
    const insc = (dataIns ?? []) as unknown as { alumnas: AlumnaFila | null }[];
    alumnas = insc
      .map((i) => i.alumnas)
      .filter((a): a is AlumnaFila => a !== null)
      .sort((a, b) => a.nombre.localeCompare(b.nombre));
    vistas = await traerVistas(
      supabase,
      clases.map((c) => c.id)
    );
  }

  const visto = new Map<string, string>();
  for (const v of vistas) visto.set(`${v.alumna_id}|${v.clase_id}`, v.visto_en);

  const claseSel = clases.find((c) => c.id === claseParam);
  const faltan = claseSel
    ? alumnas.filter((a) => !visto.has(`${a.id}|${claseSel.id}`))
    : [];

  const fecha = (iso: string) =>
    new Date(iso).toLocaleDateString("es-EC", { day: "numeric", month: "short" });

  return (
    <main className="min-h-screen bg-[#f4f0e7]">
      <AdminHeader />

      <section className="mx-auto max-w-5xl px-6 py-12">
        <p className="text-xs uppercase tracking-[0.2em] text-[#0b589c]">
          Administración
        </p>
        <h1 className="mt-2 font-serif text-3xl italic text-[#0b589c]">
          Seguimiento de clases
        </h1>
        <p className="mt-3 text-gray-700">
          Aquí ves quién ya vio cada clase. Una clase cuenta como vista cuando
          la alumna reproduce cerca del 80% del video. Haz clic en el nombre de
          una clase para ver quién todavía no la ha visto y copiar un recordatorio.
        </p>

        {grupos.length === 0 ? (
          <p className="mt-8 text-gray-700">Todavía no hay grupos.</p>
        ) : (
          <form method="get" className="mt-6 flex flex-wrap items-center gap-3">
            <select
              name="grupo"
              defaultValue={grupo?.id}
              className={`${campo} min-w-[16rem]`}
            >
              {grupos.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.cursos?.titulo ? `${g.cursos.titulo} — ${g.nombre}` : g.nombre}
                </option>
              ))}
            </select>
            <button type="submit" className={botonBorde}>
              Ver grupo
            </button>
          </form>
        )}

        {grupo && clases.length === 0 && (
          <p className="mt-8 text-gray-700">
            Este grupo todavía no tiene clases liberadas.
          </p>
        )}
        {grupo && clases.length > 0 && alumnas.length === 0 && (
          <p className="mt-8 text-gray-700">
            No hay alumnas con acceso aprobado en este grupo.
          </p>
        )}

        {grupo && clases.length > 0 && alumnas.length > 0 && (
          <div className="mt-6 overflow-x-auto rounded bg-white shadow-sm">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left">
                  <th className="px-4 py-3 font-medium text-gray-700">Alumna</th>
                  {clases.map((c) => {
                    const total = alumnas.filter((a) =>
                      visto.has(`${a.id}|${c.id}`)
                    ).length;
                    return (
                      <th key={c.id} className="px-3 py-3 text-center font-medium">
                        <Link
                          href={`/admin/seguimiento?grupo=${grupo.id}&clase=${c.id}`}
                          className="text-[#0b589c] underline"
                          title={c.titulo}
                        >
                          Clase {c.orden}
                        </Link>
                        <div className="text-xs font-normal text-gray-500">
                          {total}/{alumnas.length}
                        </div>
                      </th>
                    );
                  })}
                  <th className="px-3 py-3 text-center font-medium text-gray-700">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {alumnas.map((a) => {
                  const n = clases.filter((c) =>
                    visto.has(`${a.id}|${c.id}`)
                  ).length;
                  return (
                    <tr
                      key={a.id}
                      className="border-b border-gray-100 last:border-0"
                    >
                      <td className="px-4 py-3">
                        <div className="text-gray-900">{a.nombre}</div>
                        <div className="text-xs text-gray-500">{a.correo}</div>
                      </td>
                      {clases.map((c) => {
                        const cuando = visto.get(`${a.id}|${c.id}`);
                        return (
                          <td
                            key={c.id}
                            className="px-3 py-3 text-center"
                            title={cuando ? `Vista el ${fecha(cuando)}` : "Sin ver"}
                          >
                            {cuando ? (
                              <span className="text-green-700">✓</span>
                            ) : (
                              <span className="text-gray-300">—</span>
                            )}
                          </td>
                        );
                      })}
                      <td className="px-3 py-3 text-center text-gray-700">
                        {n}/{clases.length}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {claseSel && alumnas.length > 0 && (
          <div className="mt-8 rounded bg-white p-4 shadow-sm">
            <h2 className="font-serif text-xl text-[#0b589c]">
              Clase {claseSel.orden}: {claseSel.titulo}
            </h2>
            <p className="mt-2 text-sm text-gray-700">
              {alumnas.length - faltan.length} de {alumnas.length} alumnas la han
              visto.
            </p>
            {faltan.length === 0 ? (
              <p className="mt-3 text-sm text-green-700">
                Todas la han visto.
              </p>
            ) : (
              <>
                <p className="mt-3 text-sm font-medium text-gray-800">
                  Todavía no la han visto:
                </p>
                <ul className="mt-1 list-disc pl-5 text-sm text-gray-700">
                  {faltan.map((a) => (
                    <li key={a.id}>
                      {a.nombre} <span className="text-gray-500">({a.correo})</span>
                    </li>
                  ))}
                </ul>
                <MensajeWhatsApp
                  texto={`Hola 😊 Te recordamos que la clase ${claseSel.orden}: «${claseSel.titulo}» ya está disponible en el aula virtual de Sándalo Center y todavía no vemos que la hayas visto. Puedes verla cuando quieras aquí: https://www.sandalocenter.com/login`}
                />
              </>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
