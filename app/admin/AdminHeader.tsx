import Link from "next/link";
import BotonSalir from "@/app/aula/BotonSalir";

const enlaces = [
  { href: "/admin/clases", texto: "Clases" },
  { href: "/admin/grupos", texto: "Grupos" },
  { href: "/admin/alumnas", texto: "Alumnas" },
  { href: "/admin/seguimiento", texto: "Seguimiento" },
  { href: "/admin/respaldo", texto: "Respaldo" },
  { href: "/aula", texto: "Ver aula" },
];

export default function AdminHeader() {
  return (
    <header className="bg-[#0b589c] py-5">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6">
        <Link href="/admin">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-sandalo.svg"
            alt="Sándalo Center"
            className="h-10 w-auto brightness-0 invert opacity-95"
          />
        </Link>
        <nav className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white">
          {enlaces.map((e) => (
            <Link key={e.href} href={e.href} className="hover:underline">
              {e.texto}
            </Link>
          ))}
          <BotonSalir />
        </nav>
      </div>
    </header>
  );
}
