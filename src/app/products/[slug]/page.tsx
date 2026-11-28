import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/ProductCard";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { CATEGORY_LABELS } from "@/lib/format";
import { getStoreRepository } from "@/lib/store-context";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const repo = getStoreRepository();
  const product = await repo.getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const related = await repo.getRelatedProducts(product.category, product.id, 4);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-12">
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-stone-500 dark:text-slate-400"
      >
        <Link href="/" className="hover:text-slate-900 dark:hover:text-white">
          Trang chủ
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link
          href={`/products?category=${product.category}`}
          className="hover:text-slate-900 dark:hover:text-white"
        >
          {CATEGORY_LABELS[product.category]}
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-slate-900 dark:text-white font-semibold truncate">
          {product.name}
        </span>
      </nav>

      <ProductDetailClient product={product} />

      {related.length > 0 && (
        <section className="pt-4 border-t border-stone-200 dark:border-slate-800">
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white mb-5">
            Sản phẩm cùng danh mục
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
