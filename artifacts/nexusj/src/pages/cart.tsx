import { Layout } from "@/components/layout/layout";
import { Link } from "wouter";
import { 
  useGetCart, 
  useRemoveCartItem, 
  useUpdateCartItem,
  getGetCartQueryKey
} from "@workspace/api-client-react";
import { useSession } from "@/hooks/use-session";
import { formatPrice } from "@/lib/utils";
import { Minus, Plus, Trash2, ArrowRight } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export default function Cart() {
  const sessionId = useSession();
  const queryClient = useQueryClient();

  const { data: cart, isLoading } = useGetCart(
    { sessionId },
    { query: { enabled: !!sessionId } }
  );

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getGetCartQueryKey({ sessionId }) });

  const updateMutation = useUpdateCartItem({ mutation: { onSuccess: invalidate } });
  const removeMutation = useRemoveCartItem({ mutation: { onSuccess: invalidate } });

  const handleUpdateQty = (itemId: number, newQty: number) => {
    if (newQty < 1) return;
    updateMutation.mutate({ itemId, data: { quantity: newQty } });
  };

  const handleRemove = (itemId: number) => {
    removeMutation.mutate({ itemId });
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="min-h-[60vh] flex items-center justify-center pt-20">Loading cart...</div>
      </Layout>
    );
  }

  const isEmpty = !cart || cart.items.length === 0;

  return (
    <Layout>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-24 min-h-[70vh]">
        <h1 className="font-display text-4xl mb-12 text-center">SHOPPING BAG</h1>

        {isEmpty ? (
          <div className="text-center space-y-6">
            <p className="text-muted-foreground">Your bag is currently empty.</p>
            <Link href="/shop" className="inline-block border-b border-primary pb-1 uppercase tracking-widest text-xs font-semibold hover:text-accent hover:border-accent transition-colors">
              Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-16">
            {/* Items List */}
            <div className="lg:col-span-2 space-y-8">
              <div className="hidden sm:grid grid-cols-12 gap-4 text-xs uppercase tracking-widest font-semibold text-muted-foreground pb-4 border-b border-border">
                <div className="col-span-6">Product</div>
                <div className="col-span-3 text-center">Quantity</div>
                <div className="col-span-3 text-right">Total</div>
              </div>

              {cart.items.map((item) => (
                <div key={item.id} className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center py-6 border-b border-border">
                  
                  {/* Product Info */}
                  <div className="col-span-1 sm:col-span-6 flex items-center space-x-6">
                    <div className="w-24 aspect-[3/4] bg-muted flex-shrink-0">
                      {item.productImage ? (
                        <img src={item.productImage} alt={item.productName} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-muted" />
                      )}
                    </div>
                    <div>
                      <Link href={`/product/${item.productId}`} className="font-display text-lg hover:text-accent transition-colors block mb-1">
                        {item.productName}
                      </Link>
                      <p className="text-sm text-muted-foreground mb-2">{formatPrice(item.price)}</p>
                      {(item.size || item.color) && (
                        <p className="text-xs text-muted-foreground">
                          {item.size && `Size: ${item.size}`} {item.color && `| Color: ${item.color}`}
                        </p>
                      )}
                      <button 
                        onClick={() => handleRemove(item.id)}
                        className="text-xs text-muted-foreground flex items-center space-x-1 mt-4 hover:text-destructive transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>

                  {/* Quantity */}
                  <div className="col-span-1 sm:col-span-3 flex justify-start sm:justify-center">
                    <div className="flex items-center border border-border">
                      <button 
                        onClick={() => handleUpdateQty(item.id, item.quantity - 1)}
                        className="w-8 h-8 flex items-center justify-center hover:bg-muted"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-8 text-center text-sm">{item.quantity}</span>
                      <button 
                        onClick={() => handleUpdateQty(item.id, item.quantity + 1)}
                        className="w-8 h-8 flex items-center justify-center hover:bg-muted"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Line Total */}
                  <div className="col-span-1 sm:col-span-3 text-left sm:text-right font-medium">
                    {formatPrice(item.subtotal)}
                  </div>

                </div>
              ))}
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="bg-muted/20 p-8">
                <h2 className="font-sans text-xs uppercase tracking-widest font-semibold mb-6">Order Summary</h2>
                
                <div className="space-y-4 text-sm mb-6 border-b border-border pb-6">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{formatPrice(cart.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Shipping</span>
                    <span>{cart.shipping === 0 ? 'Free' : formatPrice(cart.shipping)}</span>
                  </div>
                </div>

                <div className="flex justify-between font-display text-xl mb-8">
                  <span>Total</span>
                  <span>{formatPrice(cart.total)}</span>
                </div>

                <Link href="/checkout" className="w-full bg-primary text-primary-foreground flex items-center justify-center space-x-2 h-14 uppercase tracking-widest text-xs font-semibold hover:bg-primary/90 transition-colors">
                  <span>Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                
                <p className="text-center text-xs text-muted-foreground mt-4">
                  Taxes calculated at checkout
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
