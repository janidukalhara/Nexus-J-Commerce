import { Layout } from "@/components/layout/layout";
import { useSession } from "@/hooks/use-session";
import { useGetWishlist, useRemoveFromWishlist, getGetWishlistQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { formatPrice } from "@/lib/utils";
import { X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export default function Wishlist() {
  const sessionId = useSession();
  const queryClient = useQueryClient();

  const { data: items, isLoading } = useGetWishlist(
    { sessionId },
    { query: { enabled: !!sessionId } }
  );

  const removeMutation = useRemoveFromWishlist({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWishlistQueryKey({ sessionId }) });
      }
    }
  });

  return (
    <Layout>
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-24 min-h-[70vh]">
        <h1 className="font-display text-4xl mb-12 text-center">WISHLIST</h1>

        {isLoading ? (
          <div className="text-center">Loading...</div>
        ) : !items || items.length === 0 ? (
          <div className="text-center space-y-6">
            <p className="text-muted-foreground">Your wishlist is empty.</p>
            <Link href="/shop" className="inline-block border-b border-primary pb-1 uppercase tracking-widest text-xs font-semibold">
              Discover Pieces
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
            {items.map(item => (
              <div key={item.id} className="group relative">
                <Link href={`/product/${item.productId}`} className="block">
                  <div className="aspect-[3/4] bg-muted mb-4 relative overflow-hidden">
                    {item.productImage && <img src={item.productImage} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />}
                  </div>
                  <h3 className="font-display text-lg">{item.productName}</h3>
                  <p className="text-sm font-medium mt-1">{formatPrice(item.price)}</p>
                </Link>
                <button 
                  onClick={() => removeMutation.mutate({ productId: item.productId, params: { sessionId } })}
                  className="absolute top-4 right-4 p-2 bg-white/80 rounded-full hover:bg-white transition-colors"
                >
                  <X className="w-4 h-4 text-primary" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
