import { requerirAdmin } from "@/app/admin/guard";

type Cliente = Awaited<ReturnType<typeof requerirAdmin>>["supabase"];
type Fila = Record<string, unknown>;
type Tabla = { select: string; aplanar: (f: Fila) => Fila };

const o = (v: unknown) => (v ?? {}) as Record<string, unknown>;

const TABLAS: Record<string, Tabla> = {
  cursos: {
    select: "id, titulo, descripcion, created_at",
    aplanar: (f) => f,
  },
  clases: {
    select:
      "id, curso_id, titulo, orden, vimeo_id, visible, created_at, cursos(titulo)",
    aplanar: (f) => ({
      curso: o(f.cursos).titulo,
      orden: f.orden,
      titulo: f.titulo,
      vimeo_id: f.vimeo_id,
      visible: f.visible,
      creada: f.created_at,
      id: f.id,
      curso_id: f.curso_id,
    }),
  },
  grupos: {
    select:
      "id, curso_id, nombre, fecha_inicio, meses_acceso, liberado_hasta, created_at, cursos(titulo)",
    aplanar: (f) => ({
      curso: o(f.cursos).titulo,
      nombre: f.nombre,
      fecha_inicio: f.fecha_inicio,
      meses_acceso: f.meses_acceso,
      liberado_hasta: f.liberado_hasta,
      creado: f.created_at,
      id: f.id,
      curso_id: f.curso_id,
    }),
  },
  alumnas: {
    select: "id, nombre, correo, es_admin, created_at",
    aplanar: (f) => f,
  },
  inscripciones: {
    select:
      "id, aprobada, vence_excepcion, created_at, alumnas(nombre, correo), grupos(nombre, fecha_inicio, meses_acceso, liberado_hasta, cursos(titulo))",
    aplanar: (f) => ({
      alumna: o(f.alumnas).nombre,
      correo: o(f.alumnas).correo,
      curso: o(o(f.grupos).cursos).titulo,
      grupo: o(f.grupos).nombre,
      fecha_inicio_grupo: o(f.grupos).fecha_inicio,
      meses_acceso: o(f.grupos).meses_acceso,
      aprobada: f.aprobada,
      vence_fecha_propia: f.vence_excepcion,
      inscrita: f.created_at,
    }),
  },
  vistas: {
    select:
      "id, visto_en, alumnas(nombre, correo), clases(titulo, orden, cursos(titulo))",
    aplanar: (f) => ({
      alumna: o(f.alumnas).nombre,
      correo: o(f.alumnas).correo,
      curso: o(o(f.clases).cursos).titulo,
      clase_numero: o(f.clases).orden,
      clase: o(f.clases).titulo,
      visto_en: f.visto_en,
    }),
  },
};

async function traerTodo(supabase: Cliente, nombre: string): Promise<Fila[]> {
  const tabla = TABLAS[nombre];
  const todas: Fila[] = [];
  for (let desde = 0; ; desde += 1000) {
    const { data } = await supabase
      .from(nombre)
      .select(tabla.select)
      .order("id")
      .range(desde, desde + 999);
    const lote = (data ?? []) as unknown as Fila[];
    todas.push(...lote);
    if (lote.length < 1000) break;
  }
  return todas.map(tabla.aplanar);
}

// Celda de CSV; evita que Excel interprete un texto como fórmula.
function celda(v: unknown): string {
  if (v === null || v === undefined) return "";
  let t = typeof v === "object" ? JSON.stringify(v) : String(v);
  if (/^[=+\-@]/.test(t)) t = `'${t}`;
  return /[;"\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

function aCsv(filas: Fila[]): string {
  if (filas.length === 0) return "\uFEFF(sin datos)\r\n";
  const columnas = Object.keys(filas[0]);
  const lineas = [
    columnas.join(";"),
    ...filas.map((f) => columnas.map((c) => celda(f[c])).join(";")),
  ];
  return "\uFEFF" + lineas.join("\r\n") + "\r\n";
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ tabla: string }> }
) {
  const { supabase } = await requerirAdmin();
  const { tabla } = await params;
  const fecha = new Date().toISOString().slice(0, 10);

  if (tabla === "todo") {
    const salida: Record<string, Fila[]> = {};
    for (const nombre of Object.keys(TABLAS)) {
      salida[nombre] = await traerTodo(supabase, nombre);
    }
    return new Response(
      JSON.stringify({ generado: new Date().toISOString(), ...salida }, null, 2),
      {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="respaldo-aula-${fecha}.json"`,
        },
      }
    );
  }

  if (!Object.keys(TABLAS).includes(tabla)) {
    return new Response("Tabla no encontrada", { status: 404 });
  }

  const filas = await traerTodo(supabase, tabla);
  return new Response(aCsv(filas), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="aula-${tabla}-${fecha}.csv"`,
    },
  });
}
