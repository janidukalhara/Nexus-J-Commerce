import { useState } from "react";
import { useParams } from "wouter";
import { Layout } from "@/components/layout/layout";
import { 
  useGetProduct, 
  useAddToCart, 
  useAddToWishlist,
  getGetCartQueryKey
} from "@workspace/api-client-react";
import { useSession } from "@/hooks/use-session";
import { formatPrice, cn } from "@/lib/utils";
import { Heart, Minus, Plus, ShoppingBag } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const productId = parseInt(id || "0", 10);
  const sessionId = useSession();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: product, isLoading, isError } = useGetProduct(productId, {
    query: { enabled: productId > 0 }
  });

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);

  const addToCartMutation = useAddToCart({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey({ sessionId }) });
        toast({ title: "Added to cart", description: "Item successfully added to your bag." });
      }
    }
  });

  const handleAddToCart = () => {
    if (!product) return;
    // If product has variants, one must be selected
    if (product.variants?.length > 0 && !selectedVariantId) {
      toast({ title: "Select an option", description: "Please select a size/color before adding to cart.", variant: "destructive" });
      return;
    }
    
    addToCartMutation.mutate({
      data: {
        sessionId,
        productId: product.id,
        variantId: selectedVariantId,
        quantity
      }
    });
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="pt-24 min-h-screen flex items-center justify-center">
          <div className="animate-pulse flex flex-col items-center">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p className="mt-4 text-sm tracking-widest uppercase">Loading...</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (isError || !product) {
    return (
      <Layout>
        <div className="pt-32 text-center">
          <h1 className="text-2xl font-display">Product not found</h1>
        </div>
      </Layout>
    );
  }

  const allImages = [
    ...(product.primaryImage ? [{ id: 0, url: product.primaryImage, isPrimary: true }] : []),
    ...(product.images || [])
  ];
  
  // Fake fallback for images if API doesn't provide enough
  if (allImages.length === 0) {
    {/* studio fashion model minimalist */}
    allImages.push({ id: -1, url: "https://images.unsplash.com/photo-1550614000-4b95d466f204?w=800&q=80", isPrimary: true });
  }

  // Extract unique sizes and colors if variants exist
  const sizes = [...new Set(product.variants?.map(v => v.size).filter(Boolean) as string[])];
  const colors = [...new Set(product.variants?.map(v => v.color).filter(Boolean) as string[])];

  // Very simplified variant selection logic for UI demo
  const handleSelectSize = (size: string) => {
    const v = product.variants?.find(v => v.size === size);
    if (v) setSelectedVariantId(v.id);
  };

  return (
    <Layout>
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-24">
        
        {/* Breadcrumb */}
        <div className="text-xs uppercase tracking-widest text-muted-foreground mb-8">
          Home / {product.gender || 'Shop'} / {product.categoryName} / <span className="text-foreground">{product.name}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-24">
          
          {/* Images */}
          <div className="flex flex-col-reverse lg:flex-row gap-4 lg:gap-6">
            <div className="flex lg:flex-col gap-4 overflow-x-auto lg:overflow-y-auto lg:w-24 no-scrollbar">
              {allImages.map((img, idx) => (
                <button 
                  key={img.id} 
                  onClick={() => setSelectedImage(idx)}
                  className={cn(
                    "relative w-20 lg:w-full aspect-[3/4] flex-shrink-0 overflow-hidden",
                    selectedImage === idx ? "ring-1 ring-primary ring-offset-2" : "opacity-70 hover:opacity-100"
                  )}
                >
                  <img src={img.url} alt="" className="object-cover w-full h-full" />
                </button>
              ))}
            </div>
            <div className="flex-1 relative aspect-[3/4] bg-muted">
              <img 
                src={allImages[selectedImage]?.url} 
                alt={product.name} 
                className="object-cover w-full h-full"
              />
            </div>
          </div>

          {/* Details */}
          <div className="flex flex-col lg:py-10">
            <h1 className="font-display text-3xl md:text-4xl lg:text-5xl mb-2">{product.name}</h1>
            <div className="text-xl font-medium mb-8">
              {product.salePrice ? (
                <div className="space-x-3">
                  <span className="text-accent">{formatPrice(product.salePrice)}</span>
                  <span className="text-muted-foreground line-through text-lg">{formatPrice(product.price)}</span>
                </div>
              ) : (
                <span>{formatPrice(product.price)}</span>
              )}
            </div>

            <p className="text-muted-foreground mb-10 leading-relaxed text-sm">
              {product.description || "A masterclass in modern tailoring. This piece blends premium materials with an effortless silhouette, designed to be a cornerstone of your everyday wardrobe."}
            </p>

            {/* Variants */}
            {sizes.length > 0 && (
              <div className="mb-6">
                <div className="flex justify-between items-center mb-3 text-xs uppercase tracking-widest font-semibold">
                  <span>Size</span>
                  <button className="underline decoration-muted hover:text-accent">Size Guide</button>
                </div>
                <div className="flex flex-wrap gap-3">
                  {sizes.map(size => {
                    const variant = product.variants?.find(v => v.size === size);
                    const isSelected = selectedVariantId === variant?.id;
                    return (
                      <button
                        key={size}
                        onClick={() => handleSelectSize(size)}
                        className={cn(
                          "w-12 h-12 flex items-center justify-center border text-sm transition-colors",
                          isSelected ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary"
                        )}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="h-px bg-border my-8" />

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-4 mb-12">
              <div className="flex items-center border border-border">
                <button 
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-12 h-12 flex items-center justify-center hover:bg-muted transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-12 text-center font-medium">{quantity}</span>
                <button 
                  onClick={() => setQuantity(quantity + 1)}
                  className="w-12 h-12 flex items-center justify-center hover:bg-muted transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              
              <button 
                onClick={handleAddToCart}
                disabled={addToCartMutation.isPending}
                className="flex-1 bg-primary text-primary-foreground flex items-center justify-center space-x-2 h-12 uppercase tracking-widest text-xs font-semibold hover:bg-primary/90 transition-colors disabled:opacity-70"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{addToCartMutation.isPending ? "Adding..." : "Add to Cart"}</span>
              </button>
              
              <button className="w-12 h-12 flex items-center justify-center border border-border hover:border-primary transition-colors text-primary">
                <Heart className="w-5 h-5" />
              </button>
            </div>

            {/* Accordions (Fake visual representation for luxury aesthetic) */}
            <div className="space-y-4">
              {['Details & Care', 'Shipping & Returns'].map((title, i) => (
                <details key={i} className="group border-b border-border pb-4 cursor-pointer">
                  <summary className="flex justify-between items-center font-sans text-xs uppercase tracking-widest font-semibold list-none">
                    {title}
                    <Plus className="w-4 h-4 group-open:hidden" />
                    <Minus className="w-4 h-4 hidden group-open:block" />
                  </summary>
                  <p className="mt-4 text-sm text-muted-foreground leading-relaxed">
                    {i === 0 ? (product.careInstructions || "Dry clean only. Do not tumble dry. Iron on low heat.") : "Free standard shipping on all orders over $200. Returns accepted within 14 days of delivery in original condition."}
                  </p>
                </details>
              ))}
            </div>

          </div>
        </div>
      </div>
    </Layout>
  );
}
