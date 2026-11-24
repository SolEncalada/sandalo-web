import { requerirAdmin } from "@/app/admin/guard";
import AdminHeader from "@/app/admin/AdminHeader";
import ImportarForm from "./ImportarForm";

export const maxDuration = 60;

type Grupo = { id: string; nombre: string; cursos: { titulo: string } | null };

export default async function ImportarAlumnas() {
  const { supabase } = await requerirAdmin();

  const { data } = await supabase
    .from("grupos")
    .select("id, nombre, cursos(titulo)")
    .order("fecha_inicio", { ascending: false });
  const grupos = (data ?? []) as unknown as Grupo[];

  return (
    <main className="min-h-screen bg-[#f4f0e7]">
      <AdminHeader />

      <section className="mx-auto max-w-5xl px-6 py-12">
        <p className="text-xs uppercase tracking-[0.2em] text-[#0b589c]">
          Administración
        </p>
        <h1 className="mt-2 font-serif text-3xl italic text-[#0b589c]">
          Importar alumnas desde Excel
        </h1>
        <p className="mt-3 text-gray-700">
          Abre tu Excel, selecciona las columnas de nombre y correo (y la
          contraseña, si ya la tienes), cópialas y pégalas aquí. Se crea la
          cuenta de cada alumna, se le asigna el grupo y recibes un mensaje de
          bienvenida listo para copiar y mandar por WhatsApp.
        </p>

        <ImportarForm grupos={grupos} />
      </section>
    </main>
  );
}
