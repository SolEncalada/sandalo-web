import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requerirAdmin } from "@/app/admin/guard";
import AdminHeader from "@/app/admin/AdminHeader";
import Aviso from "@/app/admin/Aviso";
import { guardarCambiosAlumna } from "../actions";

type Inscripcion = {
  id: string;
  aprobada: boolean;
  vence_excepcion: string | null;
  grupo_id: string;
  grupos: { nombre: string; cursos: { titulo: string } | null } | null;
};
type Alumna = {
  id: string;
  user_id: string | null;
  nombre: string;
  correo: string;
  es_admin: boolean;
  inscripciones: Inscripcion[];
};
type Grupo = { id: string; nombre: string; cursos: { titulo: string } | null };

const campo =
  "rounded border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#0b589c]";
const botonAzul =
  "rounded bg-[#0b589c] px-6 py-3 text-sm text-white transition hover:bg-[#094a84]";

export default async function EditarAlumna({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string; t?: string }>;
}) {
  const { supabase } = await requerirAdmin();
  const { id } = await params;
  const { ok, error, t } = await searchParams;

  const { data: dataAlumna } = await supabase
    .from("alumnas")
    .select(
      "id, user_id, nombre, correo, es_admin, inscripciones(id, aprobada, vence_excepcion, grupo_id, grupos(nombre, cursos(titulo)))"
    )
    .eq("id", id)
    .maybeSingle();

  if (!dataAlumna) notFound();
  const alumna = dataAlumna as unknown as Alumna;
  if (alumna.es_admin) redirect("/admin/alumnas");

  const [{ data: dataGrupos }, { data: dataClave }] = await Promise.all([
    supabase.from("grupos").select("id, nombre, cursos(titulo)").order("nombre"),
    supabase.from("credenciales").select("clave").eq("alumna_id", id).maybeSingle(),
  ]);
  const grupos = (dataGrupos ?? []) as unknown as Grupo[];
  const clave = (dataClave as { clave: string } | null)?.clave ?? null;

  const sinInscribir = grupos.filter(
    (g) => !alumna.inscripciones.some((i) => i.grupo_id === g.id)
  );

  return (
    <main className="min-h-screen bg-[#f4f0e7]">
      <AdminHeader />
      <Aviso key={t} ok={ok} error={error} />

      <section className="mx-auto max-w-4xl px-6 pb-8 pt-12">
        <Link href="/admin/alumnas" className="text-sm text-[#0b589c] hover:underline">
          ← Volver a Alumnas
        </Link>

        <h1 className="mt-4 font-serif text-3xl italic text-[#0b589c]">
          {alumna.nombre}
        </h1>
        <p className="mt-1 text-sm text-gray-700">
          Contraseña guardada:{" "}
          {clave ? (
            <span className="font-mono text-gray-900">{clave}</span>
          ) : (
            <span className="text-gray-500">sin guardar (puedes poner una abajo)</span>
          )}
        </p>

        <form key={t} action={guardarCambiosAlumna} className="mt-8">
          <input type="hidden" name="id" value={alumna.id} />

          <div className="rounded bg-white p-4 shadow-sm">
            <h2 className="font-serif text-xl text-[#0b589c]">Nombre y correo</h2>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                name="nombre"
                defaultValue={alumna.nombre}
                required
                className={`${campo} w-64`}
              />
              <input
                name="correo"
                type="email"
                defaultValue={alumna.correo}
                required
                className={`${campo} w-72`}
              />
            </div>
            <p className="mt-2 text-xs text-gray-500">
              Si cambias el correo, ella entrará al aula con el correo nuevo.
            </p>
          </div>

          <div className="mt-6 rounded bg-white p-4 shadow-sm">
            <h2 className="font-serif text-xl text-[#0b589c]">Grupos y acceso</h2>

            {alumna.inscripciones.length === 0 && (
              <p className="mt-3 text-sm text-gray-600">
                No está inscrita en ningún grupo.
              </p>
            )}

            <div className="mt-3 space-y-2">
              {alumna.inscripciones.map((i) => (
                <div
                  key={i.id}
                  className="flex flex-wrap items-center gap-3 rounded border border-gray-200 p-3"
                >
                  <input type="hidden" name="insc_id" value={i.id} />
                  <span className="min-w-[12rem] flex-1 text-sm text-gray-800">
                    {i.grupos?.cursos?.titulo
                      ? `${i.grupos.cursos.titulo} — ${i.grupos.nombre}`
                      : (i.grupos?.nombre ?? "Grupo")}
                  </span>
                  <label className="flex items-center gap-1 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      name={`aprobada_${i.id}`}
                      defaultChecked={i.aprobada}
                    />
                    Acceso aprobado
                  </label>
                  <label className="flex items-center gap-2 text-sm text-gray-700">
                    Vence el (fecha propia; vacío = fecha del grupo)
                    <input
                      type="date"
                      name={`vence_${i.id}`}
                      defaultValue={i.vence_excepcion ?? ""}
                      className={campo}
                    />
                  </label>
                </div>
              ))}
            </div>

            {sinInscribir.length > 0 && (
              <fieldset className="mt-4">
                <legend className="text-sm text-gray-700">
                  Inscribir también en (marca uno o varios)
                </legend>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {sinInscribir.map((g) => (
                    <label
                      key={g.id}
                      className="flex items-center gap-2 rounded border border-gray-200 px-3 py-2 text-sm text-gray-800"
                    >
                      <input type="checkbox" name="nuevo_grupo" value={g.id} />
                      {g.cursos?.titulo ? `${g.cursos.titulo} — ${g.nombre}` : g.nombre}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          </div>

          <div className="mt-6 rounded bg-white p-4 shadow-sm">
            <h2 className="font-serif text-xl text-[#0b589c]">Contraseña</h2>
            {alumna.user_id ? (
              <>
                <input
                  name="clave"
                  type="text"
                  minLength={8}
                  autoComplete="off"
                  placeholder="Contraseña nueva (mínimo 8)"
                  className={`${campo} mt-3 w-72`}
                />
                <p className="mt-2 text-xs text-gray-500">
                  Déjala vacía si no quieres cambiarla.
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm text-gray-600">
                Esta alumna todavía no tiene cuenta de acceso.
              </p>
            )}
          </div>

          <div className="sticky bottom-0 mt-6 flex flex-wrap items-center gap-4 rounded bg-white/95 p-4 shadow-lg backdrop-blur">
            <button type="submit" className={botonAzul}>
              Guardar todos los cambios
            </button>
            <Link href="/admin/alumnas" className="text-sm text-[#0b589c] hover:underline">
              Volver a la lista
            </Link>
          </div>
        </form>
      </section>
    </main>
  );
}
