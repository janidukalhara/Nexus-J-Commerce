import { useParams } from "wouter";
import { Layout } from "@/components/layout/layout";
import { ProductCard } from "@/components/product/product-card";
import { useListProducts, ListProductsGender } from "@workspace/api-client-react";

export default function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  
  // Since our API uses gender specifically as a filter, let's map standard slugs
  const isGenderSlug = ['men', 'women', 'kids'].includes(slug?.toLowerCase() || "");
  const genderFilter = isGenderSlug ? slug?.toLowerCase() as ListProductsGender : undefined;

  const { data: productData, isLoading } = useListProducts({
    gender: genderFilter,
    limit: 24
  });

  return (
    <Layout>
      <div className="pt-32 pb-12 bg-muted/10">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="font-display text-5xl mb-4 uppercase">{slug}</h1>
          <p className="text-muted-foreground text-sm uppercase tracking-widest">
            Curated Collection
          </p>
        </div>
      </div>

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="animate-pulse space-y-4">
                <div className="bg-muted aspect-[3/4] w-full" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {productData?.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
