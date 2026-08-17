import { MANUAL } from "@/lib/manual";

export function NavManual() {
  return (
    <nav className="hidden lg:block sticky top-4 space-y-1">
      {MANUAL.map((s) => (
        <a key={s.slug} href={`#${s.slug}`}
          className="block px-3 h-9 leading-9 rounded-lg text-sm text-fraco hover:bg-papel hover:text-texto truncate">
          {s.titulo}
        </a>
      ))}
    </nav>
  );
}
