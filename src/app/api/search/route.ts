import { search, type Scope } from "@/lib/search";

const SCOPES: Scope[] = ["all", "translation", "tafsir", "translit", "arabic"];

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const scope = SCOPES.find((s) => s === p.get("scope")) ?? "all";
  const page = Math.max(1, Number(p.get("page")) || 1);
  return Response.json(await search(p.get("q") ?? "", scope, page));
}
