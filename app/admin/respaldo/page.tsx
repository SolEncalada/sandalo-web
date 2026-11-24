import { requerirAdmin } from "@/app/admin/guard";
import AdminHeader from "@/app/admin/AdminHeader";

const tablas = [
  { id: "alumnas", titulo: "Alumnas", detalle: "Nombre, correo y si es administradora." },
  { id: "inscripciones", titulo: "Inscripciones", detalle: "Quién está en qué grupo, si está aprobada y su fecha propia de vencimiento." },
  { id: "grupos", titulo: "Grupos", detalle: "Fechas de inicio, meses de acceso y clases liberadas." },
  { id: "clases", titulo: "Clases", detalle: "Título, orden, número de Vimeo y si está visible." },
  { id: "cursos", titulo: "Cursos", detalle: "Nombre y descripción de cada curso." },
  { id: "vistas", titulo: "Clases vistas", detalle: "Qué alumna vio qué clase y cuándo." },
];

const boton =
  "rounded border border-[#0b589c] px-4 py-2 text-sm text-[#0b589c] transition hover:bg-[#0b589c]/5";

export default async function Respaldo() {
  await requerirAdmin();

  return (
    <main className="min-h-screen bg-[#f4f0e7]">
      <AdminHeader />

      <section className="mx-auto max-w-5xl px-6 py-12">
        <p className="text-xs uppercase tracking-[0.2em] text-[#0b589c]">
          Administración
        </p>
        <h1 className="mt-2 font-serif text-3xl italic text-[#0b589c]">
          Respaldo
        </h1>
        <p className="mt-3 text-gray-700">
          Descarga una copia de los datos del aula. Cada lista se abre en Excel
          o en Google Sheets. Guárdalas en un lugar seguro, por ejemplo cada
          semana y siempre antes de hacer cambios grandes.
        </p>

        <ul className="mt-8 space-y-3">
          {tablas.map((t) => (
            <li
              key={t.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded bg-white p-4 shadow-sm"
            >
              <div>
                <p className="font-medium text-gray-900">{t.titulo}</p>
                <p className="text-sm text-gray-600">{t.detalle}</p>
              </div>
              <a href={`/admin/respaldo/${t.id}`} download className={boton}>
                Descargar
              </a>
            </li>
          ))}
        </ul>

        <div className="mt-8 rounded bg-white p-4 shadow-sm">
          <p className="font-medium text-gray-900">Todo junto</p>
          <p className="text-sm text-gray-600">
            Un solo archivo con todas las listas (formato JSON, para guardar
            como copia completa).
          </p>
          <a href="/admin/respaldo/todo" download className={`${boton} mt-3 inline-block`}>
            Descargar todo
          </a>
        </div>

        <p className="mt-8 text-sm text-gray-600">
          Si Excel muestra todo en una sola columna, usa Datos → Texto en
          columnas con separador punto y coma, o abre el archivo con Google
          Sheets. Las contraseñas de las alumnas no se guardan en estas copias.
        </p>
      </section>
    </main>
  );
}
