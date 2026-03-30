import { useState } from "react";
import { Layout } from "@/components/layout/layout";
import { ProductCard } from "@/components/product/product-card";
import { 
  useListProducts, 
  useListCategories, 
  ListProductsSort, 
  ListProductsGender 
} from "@workspace/api-client-react";
import { SlidersHorizontal, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Shop() {
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<ListProductsSort>("newest");
  const [gender, setGender] = useState<ListProductsGender | undefined>();
  const [categoryId, setCategoryId] = useState<number | undefined>();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const { data: categories } = useListCategories();
  const { data: productData, isLoading } = useListProducts({
    page,
    limit: 12,
    sort,
    gender,
    categoryId
  });

  return (
    <Layout>
      <div className="pt-24 pb-12 bg-muted/20">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="font-display text-4xl md:text-5xl mb-4">THE COLLECTION</h1>
          <p className="text-muted-foreground text-sm uppercase tracking-widest">
            {productData?.total || 0} Products
          </p>
        </div>
      </div>

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col lg:flex-row gap-12">
          
          {/* Mobile Filter Toggle */}
          <div className="lg:hidden flex justify-between items-center pb-4 border-b">
            <button 
              onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}
              className="flex items-center space-x-2 text-sm uppercase tracking-widest font-semibold"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters</span>
            </button>
            <div className="flex items-center space-x-2">
              <span className="text-xs text-muted-foreground">SORT BY</span>
              <select 
                className="text-sm bg-transparent border-none outline-none font-semibold cursor-pointer"
                value={sort}
                onChange={(e) => setSort(e.target.value as ListProductsSort)}
              >
                <option value="newest">Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="popular">Popular</option>
              </select>
            </div>
          </div>

          {/* Sidebar Filters */}
          <aside className={cn(
            "w-full lg:w-64 flex-shrink-0 space-y-10",
            mobileFiltersOpen ? "block" : "hidden lg:block"
          )}>
            {/* Desktop Sort */}
            <div className="hidden lg:block space-y-4">
              <h3 className="font-sans text-xs tracking-widest uppercase font-semibold">Sort By</h3>
              <div className="space-y-2 text-sm text-muted-foreground">
                {(Object.keys(ListProductsSort) as Array<keyof typeof ListProductsSort>).map((key) => (
                  <button 
                    key={key}
                    onClick={() => setSort(key)}
                    className={cn(
                      "block w-full text-left hover:text-primary transition-colors",
                      sort === key && "text-primary font-medium"
                    )}
                  >
                    {key === 'price_asc' ? 'Price: Low to High' : 
                     key === 'price_desc' ? 'Price: High to Low' : 
                     key.charAt(0).toUpperCase() + key.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-sans text-xs tracking-widest uppercase font-semibold">Department</h3>
              <div className="space-y-2 text-sm text-muted-foreground">
                <button 
                  onClick={() => setGender(undefined)}
                  className={cn("block w-full text-left hover:text-primary", !gender && "text-primary font-medium")}
                >
                  All
                </button>
                {['men', 'women', 'kids'].map((g) => (
                  <button 
                    key={g}
                    onClick={() => setGender(g as ListProductsGender)}
                    className={cn("block w-full text-left hover:text-primary capitalize", gender === g && "text-primary font-medium")}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-sans text-xs tracking-widest uppercase font-semibold">Category</h3>
              <div className="space-y-2 text-sm text-muted-foreground max-h-64 overflow-y-auto pr-2">
                <button 
                  onClick={() => setCategoryId(undefined)}
                  className={cn("block w-full text-left hover:text-primary", !categoryId && "text-primary font-medium")}
                >
                  All Categories
                </button>
                {categories?.map((cat) => (
                  <button 
                    key={cat.id}
                    onClick={() => setCategoryId(cat.id)}
                    className={cn("block w-full text-left hover:text-primary", categoryId === cat.id && "text-primary font-medium")}
                  >
                    {cat.name} ({cat.productCount})
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Product Grid */}
          <main className="flex-1">
            {isLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="animate-pulse space-y-4">
                    <div className="bg-muted aspect-[3/4] w-full" />
                    <div className="h-4 bg-muted w-2/3" />
                    <div className="h-4 bg-muted w-1/3" />
                  </div>
                ))}
              </div>
            ) : productData?.products.length === 0 ? (
              <div className="text-center py-24">
                <p className="text-muted-foreground text-lg">No products found matching your filters.</p>
                <button 
                  onClick={() => { setGender(undefined); setCategoryId(undefined); }}
                  className="mt-6 border-b border-primary pb-1 uppercase tracking-widest text-xs font-semibold"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                  {productData?.products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
                
                {/* Pagination (Simplified) */}
                {productData && productData.totalPages > 1 && (
                  <div className="mt-16 flex justify-center space-x-4">
                    <button 
                      disabled={page === 1}
                      onClick={() => setPage(p => p - 1)}
                      className="px-6 py-2 border uppercase text-xs tracking-widest font-semibold disabled:opacity-50"
                    >
                      Prev
                    </button>
                    <span className="flex items-center text-sm">
                      {page} / {productData.totalPages}
                    </span>
                    <button 
                      disabled={page === productData.totalPages}
                      onClick={() => setPage(p => p + 1)}
                      className="px-6 py-2 border uppercase text-xs tracking-widest font-semibold disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </main>

        </div>
      </div>
    </Layout>
  );
}
