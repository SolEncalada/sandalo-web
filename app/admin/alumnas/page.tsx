import Link from "next/link";
import { requerirAdmin } from "@/app/admin/guard";
import AdminHeader from "@/app/admin/AdminHeader";
import Aviso from "@/app/admin/Aviso";
import BotonCopiar from "./BotonCopiar";
import { crearAlumna } from "./actions";

type Inscripcion = {
  id: string;
  aprobada: boolean;
  vence_excepcion: string | null;
  grupos: {
    nombre: string;
    fecha_inicio: string | null;
    meses_acceso: number;
  } | null;
};
type Alumna = {
  id: string;
  user_id: string | null;
  nombre: string;
  correo: string;
  inscripciones: Inscripcion[];
};
type Grupo = { id: string; nombre: string; cursos: { titulo: string } | null };

const campo =
  "rounded border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#0b589c]";
const botonAzul =
  "rounded bg-[#0b589c] px-4 py-2 text-sm text-white transition hover:bg-[#094a84]";

function vencimiento(i: Inscripcion): Date | null {
  if (i.vence_excepcion) return new Date(i.vence_excepcion + "T12:00:00");
  if (!i.grupos?.fecha_inicio) return null;
  const f = new Date(i.grupos.fecha_inicio + "T12:00:00");
  f.setMonth(f.getMonth() + i.grupos.meses_acceso);
  return f;
}

function formato(d: Date) {
  return d.toLocaleDateString("es-EC", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function estado(i: Inscripcion, hoy: Date) {
  if (!i.aprobada) return { texto: "Sin aprobar", color: "text-amber-800" };
  const v = vencimiento(i);
  if (!v) return { texto: "Aprobada", color: "text-green-700" };
  return v >= hoy
    ? { texto: `Activa hasta ${formato(v)}`, color: "text-green-700" }
    : { texto: `Venció el ${formato(v)}`, color: "text-red-700" };
}

function mensajeBienvenida(nombre: string, correo: string, clave: string) {
  return `Hola ${nombre} 😊 Ya tienes acceso al aula virtual de Sándalo Center.\n\nIngresa aquí: https://www.sandalocenter.com/login\nCorreo: ${correo}\nContraseña: ${clave}\n\nTe recomendamos guardar estos datos.`;
}

export default async function AdminAlumnas({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string; t?: string }>;
}) {
  const { supabase } = await requerirAdmin();
  const { ok, error, t } = await searchParams;

  const [{ data: dataAlumnas }, { data: dataGrupos }, { data: dataClaves }] =
    await Promise.all([
      supabase
        .from("alumnas")
        .select(
          "id, user_id, nombre, correo, inscripciones(id, aprobada, vence_excepcion, grupos(nombre, fecha_inicio, meses_acceso))"
        )
        .eq("es_admin", false)
        .order("nombre"),
      supabase.from("grupos").select("id, nombre, cursos(titulo)").order("nombre"),
      supabase.from("credenciales").select("alumna_id, clave"),
    ]);

  const alumnas = (dataAlumnas ?? []) as unknown as Alumna[];
  const grupos = (dataGrupos ?? []) as unknown as Grupo[];

  const claves = new Map<string, string>();
  for (const c of (dataClaves ?? []) as unknown as {
    alumna_id: string;
    clave: string;
  }[]) {
    claves.set(c.alumna_id, c.clave);
  }

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  return (
    <main className="min-h-screen bg-[#f4f0e7]">
      <AdminHeader />
      <Aviso key={t} ok={ok} error={error} />

      <section className="mx-auto max-w-6xl px-6 py-12">
        <p className="text-xs uppercase tracking-[0.2em] text-[#0b589c]">
          Administración
        </p>
        <h1 className="mt-2 font-serif text-3xl italic text-[#0b589c]">
          Alumnas
        </h1>
        <Link
          href="/admin/alumnas/importar"
          className="mt-3 inline-block text-sm text-[#0b589c] underline"
        >
          Importar alumnas desde Excel
        </Link>

        <form action={crearAlumna} className="mt-6 rounded bg-white p-4 shadow-sm">
          <h2 className="font-serif text-xl text-[#0b589c]">Nueva alumna</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-sm text-gray-700">Nombre</label>
              <input
                name="nombre"
                required
                placeholder="Nombre y apellido"
                className={`${campo} mt-1 w-full`}
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700">Correo</label>
              <input
                name="correo"
                type="email"
                required
                placeholder="correo@ejemplo.com"
                className={`${campo} mt-1 w-full`}
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700">
                Contraseña (opcional, mínimo 8 caracteres)
              </label>
              <input
                name="clave"
                type="text"
                minLength={8}
                autoComplete="off"
                placeholder="Vacía = el sistema crea una"
                className={`${campo} mt-1 w-full`}
              />
            </div>
            <fieldset className="sm:col-span-2">
              <legend className="block text-sm text-gray-700">
                Grupos (marca uno o varios)
              </legend>
              {grupos.length === 0 ? (
                <p className="mt-2 text-sm text-gray-500">
                  Todavía no hay grupos. Créalos en la pantalla Grupos.
                </p>
              ) : (
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {grupos.map((g) => (
                    <label
                      key={g.id}
                      className="flex items-center gap-2 rounded border border-gray-200 px-3 py-2 text-sm text-gray-800"
                    >
                      <input type="checkbox" name="grupo_id" value={g.id} />
                      {g.cursos?.titulo ? `${g.cursos.titulo} — ${g.nombre}` : g.nombre}
                    </label>
                  ))}
                </div>
              )}
            </fieldset>
          </div>
          <button type="submit" className={`${botonAzul} mt-4`}>
            Crear alumna
          </button>
        </form>

        {alumnas.length === 0 ? (
          <p className="mt-10 text-gray-700">Todavía no hay alumnas.</p>
        ) : (
          <div className="mt-10 overflow-x-auto rounded bg-white shadow-sm">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-gray-700">
                  <th className="px-4 py-3 font-medium">Nombre</th>
                  <th className="px-4 py-3 font-medium">Correo</th>
                  <th className="px-4 py-3 font-medium">Contraseña</th>
                  <th className="px-4 py-3 font-medium">Grupo</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {alumnas.map((a) => {
                  const clave = claves.get(a.id) ?? null;
                  return (
                    <tr key={a.id} className="border-b border-gray-100 last:border-0">
                      <td className="px-4 py-3 text-gray-900">
                        {a.nombre}
                        {!a.user_id && (
                          <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                            Sin cuenta
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-700">{a.correo}</td>
                      <td className="px-4 py-3 font-mono text-gray-900">
                        {clave ?? (
                          <span className="font-sans text-gray-400">Sin guardar</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {a.inscripciones.length === 0 ? (
                          <span className="text-gray-400">Sin grupo</span>
                        ) : (
                          a.inscripciones.map((i) => {
                            const e = estado(i, hoy);
                            return (
                              <div key={i.id}>
                                <span className="text-gray-800">
                                  {i.grupos?.nombre ?? "Grupo"}
                                </span>{" "}
                                <span className={`text-xs ${e.color}`}>· {e.texto}</span>
                              </div>
                            );
                          })
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex items-center gap-2">
                          {clave && (
                            <BotonCopiar
                              texto={mensajeBienvenida(a.nombre, a.correo, clave)}
                              etiqueta="Copiar mensaje"
                            />
                          )}
                          <Link
                            href={`/admin/alumnas/${a.id}`}
                            className="px-2 text-sm text-[#0b589c] underline"
                          >
                            Editar
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
