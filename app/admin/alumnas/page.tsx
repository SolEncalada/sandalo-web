import Link from "next/link";
import { requerirAdmin } from "@/app/admin/guard";
import AdminHeader from "@/app/admin/AdminHeader";
import Aviso from "@/app/admin/Aviso";
import BotonCopiar from "./BotonCopiar";
import {
  crearAlumna,
  inscribirEnGrupo,
  guardarInscripcion,
  cambiarClave,
  guardarAlumna,
} from "./actions";

type Inscripcion = {
  id: string;
  aprobada: boolean;
  vence_excepcion: string | null;
  grupo_id: string;
  grupos: {
    nombre: string;
    fecha_inicio: string | null;
    meses_acceso: number;
    cursos: { titulo: string } | null;
  } | null;
};
type Alumna = {
  id: string;
  user_id: string | null;
  nombre: string;
  correo: string;
  es_admin: boolean;
  inscripciones: Inscripcion[];
};
type Admin = { id: string; nombre: string; correo: string };
type Grupo = { id: string; nombre: string; cursos: { titulo: string } | null };

const campo =
  "rounded border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#0b589c]";
const botonAzul =
  "rounded bg-[#0b589c] px-4 py-2 text-sm text-white transition hover:bg-[#094a84]";
const botonBorde =
  "rounded border border-[#0b589c] px-4 py-2 text-sm text-[#0b589c] transition hover:bg-[#0b589c]/5";

const columnas = "md:grid-cols-[1.1fr_1.4fr_1fr_1.3fr_auto]";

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
  searchParams: Promise<{
    ok?: string;
    error?: string;
    q?: string;
    grupo?: string;
    t?: string;
  }>;
}) {
  const { supabase } = await requerirAdmin();
  const { ok, error, q, grupo, t } = await searchParams;

  // Quitamos signos que romperían la búsqueda.
  const buscar = (q ?? "").replace(/[,()%*]/g, " ").trim();

  let consulta = supabase
    .from("alumnas")
    .select(
      "id, user_id, nombre, correo, es_admin, inscripciones(id, aprobada, vence_excepcion, grupo_id, grupos(nombre, fecha_inicio, meses_acceso, cursos(titulo)))"
    )
    .eq("es_admin", false)
    .order("nombre");
  if (buscar) {
    consulta = consulta.or(`nombre.ilike.%${buscar}%,correo.ilike.%${buscar}%`);
  }

  const [
    { data: dataAlumnas },
    { data: dataAdmins },
    { data: dataGrupos },
    { data: dataClaves },
  ] = await Promise.all([
    consulta,
    supabase.from("alumnas").select("id, nombre, correo").eq("es_admin", true).order("nombre"),
    supabase.from("grupos").select("id, nombre, cursos(titulo)").order("nombre"),
    supabase.from("credenciales").select("alumna_id, clave"),
  ]);

  const todas = (dataAlumnas ?? []) as unknown as Alumna[];
  const admins = (dataAdmins ?? []) as unknown as Admin[];
  const grupos = (dataGrupos ?? []) as unknown as Grupo[];

  const claves = new Map<string, string>();
  for (const c of (dataClaves ?? []) as unknown as { alumna_id: string; clave: string }[]) {
    claves.set(c.alumna_id, c.clave);
  }

  const alumnas = grupo
    ? todas.filter((a) => a.inscripciones.some((i) => i.grupo_id === grupo))
    : todas;

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  const etiquetaGrupo = (g: Grupo) =>
    g.cursos?.titulo ? `${g.cursos.titulo} — ${g.nombre}` : g.nombre;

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
        <p className="mt-3 text-gray-700">
          Agrega una alumna con su correo y elige su grupo. Si dejas la
          contraseña vacía, el sistema crea una. La lista de abajo muestra la
          contraseña de cada alumna para que el equipo pueda copiar el mensaje
          de bienvenida cuando lo necesite.
        </p>
        <Link
          href="/admin/alumnas/importar"
          className="mt-4 inline-block text-sm text-[#0b589c] underline"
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
            <div>
              <label className="block text-sm text-gray-700">Grupo</label>
              <select name="grupo_id" className={`${campo} mt-1 w-full`}>
                <option value="">Sin grupo por ahora</option>
                {grupos.map((g) => (
                  <option key={g.id} value={g.id}>
                    {etiquetaGrupo(g)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button type="submit" className={`${botonAzul} mt-4`}>
            Crear alumna
          </button>
        </form>

        <form method="get" className="mt-10 flex flex-wrap items-center gap-3">
          <input
            name="q"
            defaultValue={buscar}
            placeholder="Buscar por nombre o correo"
            className={`${campo} w-72`}
          />
          <select name="grupo" defaultValue={grupo ?? ""} className={`${campo} min-w-[14rem]`}>
            <option value="">Todos los grupos</option>
            {grupos.map((g) => (
              <option key={g.id} value={g.id}>
                {etiquetaGrupo(g)}
              </option>
            ))}
          </select>
          <button type="submit" className={botonBorde}>
            Filtrar
          </button>
          {(buscar || grupo) && (
            <Link href="/admin/alumnas" className="text-sm text-[#0b589c] underline">
              Ver todas
            </Link>
          )}
        </form>

        <p className="mt-4 text-sm text-gray-600">
          {alumnas.length} {alumnas.length === 1 ? "alumna" : "alumnas"}
        </p>

        {alumnas.length === 0 && (
          <p className="mt-4 text-gray-700">
            {buscar || grupo
              ? "No hay alumnas que coincidan con el filtro."
              : "Todavía no hay alumnas."}
          </p>
        )}

        {alumnas.length > 0 && (
          <div
            className={`mt-3 hidden gap-3 px-4 text-xs uppercase tracking-wide text-gray-500 md:grid ${columnas}`}
          >
            <span>Nombre</span>
            <span>Correo</span>
            <span>Contraseña</span>
            <span>Grupo y acceso</span>
            <span />
          </div>
        )}

        <ul className="mt-2 space-y-3">
          {alumnas.map((a) => {
            const clave = claves.get(a.id) ?? null;
            return (
              <li key={a.id} className="rounded bg-white p-4 shadow-sm">
                <div className={`grid gap-3 md:items-center ${columnas}`}>
                  <div>
                    <p className="font-medium text-gray-900">{a.nombre}</p>
                    {!a.user_id && (
                      <span className="mt-1 inline-block rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                        Sin cuenta de acceso
                      </span>
                    )}
                  </div>
                  <p className="break-all text-sm text-gray-700">{a.correo}</p>
                  <p className="font-mono text-sm text-gray-900">
                    {clave ?? (
                      <span className="font-sans text-gray-500">Sin guardar</span>
                    )}
                  </p>
                  <div className="space-y-1 text-sm">
                    {a.inscripciones.length === 0 ? (
                      <p className="text-gray-500">Sin grupo</p>
                    ) : (
                      a.inscripciones.map((i) => {
                        const e = estado(i, hoy);
                        return (
                          <p key={i.id}>
                            <span className="text-gray-800">
                              {i.grupos?.nombre ?? "Grupo"}
                            </span>{" "}
                            · <span className={e.color}>{e.texto}</span>
                          </p>
                        );
                      })
                    )}
                  </div>
                  <div>
                    {clave && (
                      <BotonCopiar
                        texto={mensajeBienvenida(a.nombre, a.correo, clave)}
                        etiqueta="Copiar mensaje"
                      />
                    )}
                  </div>
                </div>

                <details className="mt-3 border-t border-gray-100 pt-3">
                  <summary className="cursor-pointer text-sm text-[#0b589c]">
                    Editar y gestionar acceso
                  </summary>

                  <div className="mt-3 space-y-5">
                    <form
                      action={guardarAlumna}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <input type="hidden" name="id" value={a.id} />
                      <input
                        name="nombre"
                        defaultValue={a.nombre}
                        required
                        className={`${campo} w-64`}
                      />
                      <input
                        name="correo"
                        type="email"
                        defaultValue={a.correo}
                        required
                        className={`${campo} w-72`}
                      />
                      <button type="submit" className={botonAzul}>
                        Guardar nombre y correo
                      </button>
                    </form>

                    <div className="space-y-2">
                      {a.inscripciones.map((i) => (
                        <form
                          key={i.id}
                          action={guardarInscripcion}
                          className="flex flex-wrap items-center gap-3 rounded border border-gray-200 p-2"
                        >
                          <input type="hidden" name="id" value={i.id} />
                          <span className="min-w-[12rem] flex-1 text-sm text-gray-800">
                            {i.grupos?.cursos?.titulo
                              ? `${i.grupos.cursos.titulo} — ${i.grupos.nombre}`
                              : (i.grupos?.nombre ?? "Grupo")}
                          </span>
                          <label className="flex items-center gap-1 text-sm text-gray-700">
                            <input
                              type="checkbox"
                              name="aprobada"
                              defaultChecked={i.aprobada}
                            />
                            Acceso aprobado
                          </label>
                          <label className="flex items-center gap-2 text-sm text-gray-700">
                            Vence el (fecha propia; vacío = fecha del grupo)
                            <input
                              type="date"
                              name="vence_excepcion"
                              defaultValue={i.vence_excepcion ?? ""}
                              className={campo}
                            />
                          </label>
                          <button type="submit" className={botonAzul}>
                            Guardar
                          </button>
                        </form>
                      ))}

                      <form
                        action={inscribirEnGrupo}
                        className="flex flex-wrap items-center gap-2"
                      >
                        <input type="hidden" name="alumna_id" value={a.id} />
                        <select
                          name="grupo_id"
                          required
                          className={`${campo} min-w-[14rem]`}
                        >
                          <option value="">Inscribir en un grupo…</option>
                          {grupos.map((g) => (
                            <option key={g.id} value={g.id}>
                              {etiquetaGrupo(g)}
                            </option>
                          ))}
                        </select>
                        <button type="submit" className={botonBorde}>
                          Inscribir
                        </button>
                      </form>
                    </div>

                    {a.user_id && (
                      <form
                        action={cambiarClave}
                        className="flex flex-wrap items-center gap-2"
                      >
                        <input type="hidden" name="user_id" value={a.user_id} />
                        <input type="hidden" name="alumna_id" value={a.id} />
                        <input
                          name="clave"
                          type="text"
                          required
                          minLength={8}
                          autoComplete="off"
                          placeholder="Contraseña nueva (mínimo 8)"
                          className={`${campo} w-64`}
                        />
                        <button type="submit" className={botonAzul}>
                          Cambiar contraseña
                        </button>
                      </form>
                    )}
                  </div>
                </details>
              </li>
            );
          })}
        </ul>

        {admins.length > 0 && (
          <div className="mt-12">
            <h2 className="font-serif text-xl text-[#0b589c]">Administradoras</h2>
            <p className="mt-1 text-sm text-gray-600">
              Cuentas con acceso a este panel. No aparecen en la lista de
              alumnas ni cuentan como alumnas.
            </p>
            <ul className="mt-3 space-y-2">
              {admins.map((ad) => (
                <li
                  key={ad.id}
                  className="flex flex-wrap items-baseline gap-x-3 rounded bg-white px-4 py-3 text-sm shadow-sm"
                >
                  <span className="font-medium text-gray-900">{ad.nombre}</span>
                  <span className="text-gray-600">{ad.correo}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </main>
  );
}
