import Link from "next/link";
import { requerirAdmin } from "@/app/admin/guard";
import AdminHeader from "@/app/admin/AdminHeader";

type Cliente = Awaited<ReturnType<typeof requerirAdmin>>["supabase"];

async function contar(supabase: Cliente, tabla: string) {
  const { count } = await supabase
    .from(tabla)
    .select("*", { count: "exact", head: true });
  return count ?? 0;
}

export default async function Admin() {
  const { supabase, nombre } = await requerirAdmin();

  const [clases, grupos, alumnas, vistas] = await Promise.all([
    contar(supabase, "clases"),
    contar(supabase, "grupos"),
    supabase
      .from("alumnas")
      .select("*", { count: "exact", head: true })
      .eq("es_admin", false)
      .then(({ count }) => count ?? 0),
    contar(supabase, "vistas"),
  ]);

  const tarjetas = [
    { titulo: "Clases", n: clases, href: "/admin/clases" },
    { titulo: "Grupos", n: grupos, href: "/admin/grupos" },
    { titulo: "Alumnas", n: alumnas, href: "/admin/alumnas" },
    { titulo: "Clases vistas", n: vistas, href: "/admin/seguimiento" },
  ];

  return (
    <main className="min-h-screen bg-[#f4f0e7]">
      <AdminHeader />

      <section className="mx-auto max-w-5xl px-6 py-14">
        <p className="text-xs uppercase tracking-[0.2em] text-[#0b589c]">
          Administración
        </p>
        <h1 className="mt-2 font-serif text-3xl italic text-[#0b589c]">
          Hola, {nombre}
        </h1>
        <p className="mt-3 text-gray-700">
          Resumen del aula. Entra a una sección para gestionarla.
        </p>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {tarjetas.map((t) => (
            <Link
              key={t.titulo}
              href={t.href}
              className="rounded bg-white p-5 shadow-sm transition hover:shadow-md"
            >
              <p className="font-serif text-4xl text-[#0b589c]">{t.n}</p>
              <p className="mt-1 text-sm text-gray-600">{t.titulo}</p>
              <p className="mt-3 text-xs text-[#0b589c]">Gestionar →</p>
            </Link>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap gap-x-8 gap-y-2 text-sm">
          <Link
            href="/admin/alumnas/importar"
            className="text-[#0b589c] underline"
          >
            Importar alumnas desde Excel
          </Link>
          <Link href="/admin/respaldo" className="text-[#0b589c] underline">
            Descargar respaldo
          </Link>
        </div>
      </section>
    </main>
  );
}
