"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requerirAdmin } from "@/app/admin/guard";

// Vuelve a cargar la pantalla con un aviso (ok o error) y, si se indica, en la fila que se tocó.
function volver(tipo: "ok" | "error", mensaje: string, ancla = ""): never {
  revalidatePath("/admin/clases");
  redirect(
    `/admin/clases?${tipo}=${encodeURIComponent(mensaje)}&t=${Date.now()}${
      ancla ? `#${ancla}` : ""
    }`
  );
}

// Acepta el número de Vimeo o el enlace completo y se queda con el número.
// Devuelve null si está vacío y false si no es válido.
function extraerVimeo(valor: FormDataEntryValue | null): string | null | false {
  const texto = String(valor ?? "").trim();
  if (!texto) return null;
  const m = texto.match(/\d{6,}/);
  return m ? m[0] : false;
}

const VIMEO_INVALIDO =
  "El número de Vimeo no es válido. Pega el número o el enlace del video.";

export async function crearCurso(formData: FormData) {
  const { supabase } = await requerirAdmin();
  const titulo = String(formData.get("titulo") ?? "").trim();
  if (!titulo) volver("error", "Escribe el nombre del curso.");
  const descripcion = String(formData.get("descripcion") ?? "").trim() || null;

  const { error } = await supabase.from("cursos").insert({ titulo, descripcion });
  if (error) volver("error", `No se pudo crear el curso: ${error.message}`);
  volver("ok", `Curso creado: ${titulo}.`);
}

export async function guardarCurso(formData: FormData) {
  const { supabase } = await requerirAdmin();
  const id = String(formData.get("id") ?? "");
  const titulo = String(formData.get("titulo") ?? "").trim();
  if (!id || !titulo) volver("error", "El nombre del curso no puede quedar vacío.");

  const { error } = await supabase.from("cursos").update({ titulo }).eq("id", id);
  if (error) volver("error", `No se pudo guardar: ${error.message}`, `curso-${id}`);
  volver("ok", "Nombre del curso guardado.", `curso-${id}`);
}

export async function crearClase(formData: FormData) {
  const { supabase } = await requerirAdmin();
  const cursoId = String(formData.get("curso_id") ?? "");
  const titulo = String(formData.get("titulo") ?? "").trim();
  if (!cursoId || !titulo) volver("error", "Escribe el título de la clase.");
  const vimeoId = extraerVimeo(formData.get("vimeo_id"));
  if (vimeoId === false) volver("error", VIMEO_INVALIDO, `curso-${cursoId}`);

  const { data: ultima } = await supabase
    .from("clases")
    .select("orden")
    .eq("curso_id", cursoId)
    .order("orden", { ascending: false })
    .limit(1)
    .maybeSingle();

  const orden = (ultima?.orden ?? 0) + 1;

  const { error } = await supabase.from("clases").insert({
    curso_id: cursoId,
    titulo,
    orden,
    vimeo_id: vimeoId,
  });
  if (error)
    volver("error", `No se pudo agregar la clase: ${error.message}`, `curso-${cursoId}`);
  volver("ok", `Clase agregada: ${titulo}.`, `curso-${cursoId}`);
}

export async function guardarClase(formData: FormData) {
  const { supabase } = await requerirAdmin();
  const id = String(formData.get("id") ?? "");
  const titulo = String(formData.get("titulo") ?? "").trim();
  if (!id || !titulo) volver("error", "El título de la clase no puede quedar vacío.");
  const vimeoId = extraerVimeo(formData.get("vimeo_id"));
  if (vimeoId === false) volver("error", VIMEO_INVALIDO, `clase-${id}`);
  const visible = formData.get("visible") === "on";

  const { error } = await supabase
    .from("clases")
    .update({ titulo, vimeo_id: vimeoId, visible })
    .eq("id", id);
  if (error) volver("error", `No se pudo guardar: ${error.message}`, `clase-${id}`);
  volver("ok", "Clase guardada.", `clase-${id}`);
}

export async function moverClase(formData: FormData) {
  const { supabase } = await requerirAdmin();
  const id = String(formData.get("id") ?? "");
  const dir = Number(formData.get("dir") ?? 0);
  if (!id || !dir) return;

  const { error } = await supabase.rpc("mover_clase", { p_id: id, p_dir: dir });
  if (error) volver("error", `No se pudo mover la clase: ${error.message}`, `clase-${id}`);
  volver("ok", "Orden actualizado.", `clase-${id}`);
}
