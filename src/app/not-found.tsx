import Link from "next/link";
import SearchBar from "@/components/SearchBar";

export default function NotFound() {
  return (
    <div className="space-y-4 py-12 text-center">
      <p className="ornament">۞</p>
      <h1 className="text-2xl font-extrabold">Такой страницы нет</h1>
      <p className="muted">Суры — от 1 до 114, страницы мусхафа — от 1 до 604.</p>
      <SearchBar />
      <Link className="btn" href="/">
        К списку сур
      </Link>
    </div>
  );
}
