import { CatalogClient } from "@/components/CatalogClient";
import { getStoreRepository } from "@/lib/store-context";
import type { CategoryKey } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const rawCat = typeof sp.category === "string" ? sp.category : "all";
  const initialCategory: CategoryKey | "all" =
    rawCat === "rackets" ||
    rawCat === "shoes" ||
    rawCat === "apparel" ||
    rawCat === "accessories"
      ? rawCat
      : "all";
  const initialBrand = typeof sp.brand === "string" ? sp.brand : "all";
  const initialQuery = typeof sp.q === "string" ? sp.q : "";
  const initialSort = typeof sp.sort === "string" ? sp.sort : "default";
  const initialPrice = typeof sp.price === "string" ? sp.price : "all";

  const repo = getStoreRepository();
  const { items, brands } = await repo.listProducts({ limit: 100 });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
          Kho hàng ShopBMC
        </span>
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
          Danh mục sản phẩm cầu lông
        </h1>
      </div>

      <CatalogClient
        initialProducts={items}
        brands={brands}
        initialCategory={initialCategory}
        initialBrand={initialBrand}
        initialQuery={initialQuery}
        initialSort={initialSort}
        initialPrice={initialPrice}
      />
    </div>
  );
}
