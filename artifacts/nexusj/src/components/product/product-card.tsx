import { Link } from "wouter";
import { Heart } from "lucide-react";
import { Product } from "@workspace/api-client-react";
import { formatPrice, cn } from "@/lib/utils";
import { useSession } from "@/hooks/use-session";
import { useAddToWishlist, useRemoveFromWishlist, useGetWishlist } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { getGetWishlistQueryKey } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const sessionId = useSession();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: wishlistItems } = useGetWishlist(
    { sessionId },
    { query: { enabled: !!sessionId } }
  );

  const isInWishlist = wishlistItems?.some(item => item.productId === product.id) ?? false;

  const addMutation = useAddToWishlist({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWishlistQueryKey({ sessionId }) });
        toast({ title: "Added to wishlist", description: `${product.name} saved.` });
      }
    }
  });

  const removeMutation = useRemoveFromWishlist({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWishlistQueryKey({ sessionId }) });
      }
    }
  });

  const toggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!sessionId) return;

    if (isInWishlist) {
      removeMutation.mutate({ productId: product.id, params: { sessionId } });
    } else {
      addMutation.mutate({ data: { sessionId, productId: product.id } });
    }
  };

  // Fallback image if none provided
  {/* minimal fashion studio product shot */}
  const imageUrl = product.primaryImage || "https://images.unsplash.com/photo-1434389678278-be46f49e1bfc?w=600&q=80";

  return (
    <Link href={`/product/${product.id}`} className="group block cursor-pointer">
      <div className="relative aspect-[3/4] overflow-hidden bg-muted mb-4">
        <img
          src={imageUrl}
          alt={product.name}
          className="object-cover w-full h-full transition-transform duration-700 group-hover:scale-105"
        />
        <button 
          onClick={toggleWishlist}
          disabled={addMutation.isPending || removeMutation.isPending}
          className="absolute top-4 right-4 z-10 p-2 rounded-full bg-white/70 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-white"
        >
          <Heart className={cn("w-4 h-4 transition-colors", isInWishlist && "fill-accent text-accent")} />
        </button>
        {product.isNewArrival && (
          <div className="absolute top-4 left-4 z-10 bg-primary text-primary-foreground text-[10px] uppercase tracking-widest px-3 py-1 font-semibold">
            New
          </div>
        )}
      </div>
      <div className="space-y-1">
        <h3 className="font-display text-lg leading-tight group-hover:text-accent transition-colors">{product.name}</h3>
        <p className="text-muted-foreground text-sm">{product.categoryName}</p>
        <div className="flex items-center space-x-2 pt-1">
          {product.salePrice ? (
            <>
              <span className="font-medium text-accent">{formatPrice(product.salePrice)}</span>
              <span className="text-sm text-muted-foreground line-through">{formatPrice(product.price)}</span>
            </>
          ) : (
            <span className="font-medium">{formatPrice(product.price)}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
