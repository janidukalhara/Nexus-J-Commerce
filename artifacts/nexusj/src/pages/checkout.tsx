import { useState } from "react";
import { Layout } from "@/components/layout/layout";
import { useSession } from "@/hooks/use-session";
import { useGetCart, useCreateOrder, CreateOrderRequestPaymentMethod } from "@workspace/api-client-react";
import { formatPrice } from "@/lib/utils";
import { useLocation } from "wouter";

export default function Checkout() {
  const sessionId = useSession();
  const [, setLocation] = useLocation();

  const { data: cart } = useGetCart(
    { sessionId },
    { query: { enabled: !!sessionId } }
  );

  const createOrder = useCreateOrder();

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    addressLine1: "",
    city: "",
    state: "",
    postalCode: "",
    country: "US"
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cart || cart.items.length === 0) return;

    createOrder.mutate({
      data: {
        sessionId,
        paymentMethod: "card" as CreateOrderRequestPaymentMethod,
        shippingAddress: formData
      }
    }, {
      onSuccess: (order) => {
        setLocation(`/order/${order.id}`);
      }
    });
  };

  const inputClass = "w-full border-b border-border bg-transparent py-3 text-sm focus:outline-none focus:border-primary transition-colors placeholder:text-muted-foreground";

  return (
    <Layout>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-24">
        <h1 className="font-display text-4xl mb-12 text-center">CHECKOUT</h1>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16">
          
          {/* Form */}
          <div>
            <h2 className="font-sans text-xs uppercase tracking-widest font-semibold mb-8 pb-4 border-b">Shipping Details</h2>
            <form id="checkout-form" onSubmit={handleSubmit} className="space-y-6">
              
              <div>
                <input required placeholder="Full Name" className={inputClass} value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <input required type="email" placeholder="Email Address" className={inputClass} value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                <input required placeholder="Phone Number" className={inputClass} value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
              </div>

              <div>
                <input required placeholder="Address Line 1" className={inputClass} value={formData.addressLine1} onChange={e => setFormData({...formData, addressLine1: e.target.value})} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <input required placeholder="City" className={inputClass} value={formData.city} onChange={e => setFormData({...formData, city: e.target.value})} />
                <input required placeholder="State / Province" className={inputClass} value={formData.state} onChange={e => setFormData({...formData, state: e.target.value})} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <input required placeholder="Postal Code" className={inputClass} value={formData.postalCode} onChange={e => setFormData({...formData, postalCode: e.target.value})} />
                <input required placeholder="Country" className={inputClass} value={formData.country} onChange={e => setFormData({...formData, country: e.target.value})} />
              </div>

            </form>
          </div>

          {/* Summary */}
          <div>
            <div className="bg-muted/20 p-8 sticky top-32">
              <h2 className="font-sans text-xs uppercase tracking-widest font-semibold mb-6">In Your Bag</h2>
              
              <div className="space-y-4 mb-6 max-h-[40vh] overflow-y-auto pr-2">
                {cart?.items.map(item => (
                  <div key={item.id} className="flex space-x-4">
                    <div className="w-16 aspect-[3/4] bg-muted">
                      {item.productImage && <img src={item.productImage} className="w-full h-full object-cover" />}
                    </div>
                    <div className="flex-1 text-sm">
                      <p className="font-medium">{item.productName}</p>
                      <p className="text-muted-foreground">Qty: {item.quantity}</p>
                    </div>
                    <div className="text-sm font-medium">
                      {formatPrice(item.subtotal)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-3 text-sm mb-6 border-t border-border pt-6">
                <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatPrice(cart?.subtotal || 0)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Shipping</span><span>Free</span></div>
                <div className="flex justify-between font-display text-xl pt-4 border-t border-border">
                  <span>Total</span><span>{formatPrice(cart?.total || 0)}</span>
                </div>
              </div>

              <button 
                type="submit" 
                form="checkout-form"
                disabled={createOrder.isPending || !cart?.items.length}
                className="w-full bg-primary text-primary-foreground h-14 uppercase tracking-widest text-xs font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                {createOrder.isPending ? "Processing..." : "Place Order"}
              </button>
            </div>
          </div>

        </div>
      </div>
    </Layout>
  );
}
