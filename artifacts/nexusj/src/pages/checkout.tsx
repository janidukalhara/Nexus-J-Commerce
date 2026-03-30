import { useState } from "react";
import { Layout } from "@/components/layout/layout";
import { useSession } from "@/hooks/use-session";
import { useGetCart, useCreateOrder, CreateOrderRequestPaymentMethod } from "@workspace/api-client-react";
import { formatPrice } from "@/lib/utils";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/auth-context";
import { apiRequest } from "@/lib/api";
import { Tag, X, Check } from "lucide-react";

export default function Checkout() {
  const sessionId = useSession();
  const [, setLocation] = useLocation();
  const { user } = useAuth();

  const { data: cart } = useGetCart(
    { sessionId },
    { query: { enabled: !!sessionId } }
  );

  const createOrder = useCreateOrder();

  const [formData, setFormData] = useState({
    fullName: user ? `${user.firstName} ${user.lastName}` : "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
    addressLine1: (user?.defaultShippingAddress as any)?.addressLine1 ?? "",
    addressLine2: "",
    city: (user?.defaultShippingAddress as any)?.city ?? "",
    state: (user?.defaultShippingAddress as any)?.state ?? "",
    postalCode: (user?.defaultShippingAddress as any)?.postalCode ?? "",
    country: (user?.defaultShippingAddress as any)?.country ?? "US",
  });

  const [promoCode, setPromoCode] = useState("");
  const [promoInput, setPromoInput] = useState("");
  const [promoData, setPromoData] = useState<any>(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"card" | "cod">("card");

  const applyPromo = async () => {
    if (!promoInput.trim()) return;
    setPromoLoading(true);
    setPromoError("");
    try {
      const result = await apiRequest<any>("/promotions/validate", {
        method: "POST",
        body: JSON.stringify({ code: promoInput.trim(), subtotal: cart?.subtotal ?? 0 }),
      });
      setPromoData(result);
      setPromoCode(result.code);
    } catch (err: any) {
      setPromoError(err.message || "Invalid promo code");
      setPromoData(null);
    } finally {
      setPromoLoading(false);
    }
  };

  const removePromo = () => {
    setPromoData(null);
    setPromoCode("");
    setPromoInput("");
    setPromoError("");
  };

  const discount = promoData?.discountAmount ?? 0;
  const subtotal = cart?.subtotal ?? 0;
  const shipping = subtotal >= 5000 ? 0 : 500;
  const total = Math.max(0, subtotal - discount + shipping);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cart || cart.items.length === 0) return;

    createOrder.mutate({
      data: {
        sessionId,
        userId: user?.id ?? null,
        paymentMethod: paymentMethod as CreateOrderRequestPaymentMethod,
        shippingAddress: formData,
        promoCode: promoCode || null,
      } as any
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
                <input required placeholder="Full Name" className={inputClass} value={formData.fullName} onChange={e => setFormData({ ...formData, fullName: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <input required type="email" placeholder="Email Address" className={inputClass} value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
                <input required placeholder="Phone Number" className={inputClass} value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} />
              </div>
              <div>
                <input required placeholder="Address Line 1" className={inputClass} value={formData.addressLine1} onChange={e => setFormData({ ...formData, addressLine1: e.target.value })} />
              </div>
              <div>
                <input placeholder="Address Line 2 (Optional)" className={inputClass} value={formData.addressLine2} onChange={e => setFormData({ ...formData, addressLine2: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <input required placeholder="City" className={inputClass} value={formData.city} onChange={e => setFormData({ ...formData, city: e.target.value })} />
                <input required placeholder="State / Province" className={inputClass} value={formData.state} onChange={e => setFormData({ ...formData, state: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <input required placeholder="Postal Code" className={inputClass} value={formData.postalCode} onChange={e => setFormData({ ...formData, postalCode: e.target.value })} />
                <input required placeholder="Country" className={inputClass} value={formData.country} onChange={e => setFormData({ ...formData, country: e.target.value })} />
              </div>

              {/* Payment Method */}
              <div className="pt-4">
                <h2 className="font-sans text-xs uppercase tracking-widest font-semibold mb-4 pb-4 border-b">Payment Method</h2>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("card")}
                    className={`p-4 border text-sm font-medium text-left transition-colors ${paymentMethod === "card" ? "border-primary bg-primary/5" : "border-border hover:bg-muted"}`}
                  >
                    <div className="font-semibold mb-1">Credit / Debit Card</div>
                    <div className="text-xs text-muted-foreground">Secure payment</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("cod")}
                    className={`p-4 border text-sm font-medium text-left transition-colors ${paymentMethod === "cod" ? "border-primary bg-primary/5" : "border-border hover:bg-muted"}`}
                  >
                    <div className="font-semibold mb-1">Cash on Delivery</div>
                    <div className="text-xs text-muted-foreground">Pay when received</div>
                  </button>
                </div>
              </div>
            </form>
          </div>

          {/* Summary */}
          <div>
            <div className="bg-muted/20 p-8 sticky top-32">
              <h2 className="font-sans text-xs uppercase tracking-widest font-semibold mb-6">In Your Bag</h2>

              <div className="space-y-4 mb-6 max-h-[30vh] overflow-y-auto pr-2">
                {cart?.items.map(item => (
                  <div key={item.id} className="flex space-x-4">
                    <div className="w-16 aspect-[3/4] bg-muted shrink-0">
                      {item.productImage && <img src={item.productImage} alt={item.productName} className="w-full h-full object-cover" />}
                    </div>
                    <div className="flex-1 text-sm min-w-0">
                      <p className="font-medium truncate">{item.productName}</p>
                      {item.size && <p className="text-xs text-muted-foreground">Size: {item.size}</p>}
                      <p className="text-muted-foreground">Qty: {item.quantity}</p>
                    </div>
                    <div className="text-sm font-medium shrink-0">
                      {formatPrice(item.subtotal)}
                    </div>
                  </div>
                ))}
              </div>

              {/* Promo Code */}
              <div className="mb-6 pb-6 border-b border-border">
                <h3 className="text-xs uppercase tracking-widest font-semibold mb-3">Promo Code</h3>
                {promoData ? (
                  <div className="flex items-center justify-between bg-accent/10 border border-accent/30 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-accent" />
                      <div>
                        <p className="text-sm font-semibold text-accent">{promoData.code}</p>
                        <p className="text-xs text-muted-foreground">{promoData.message}</p>
                      </div>
                    </div>
                    <button onClick={removePromo} className="text-muted-foreground hover:text-foreground">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div>
                    <div className="flex gap-2">
                      <input
                        value={promoInput}
                        onChange={e => { setPromoInput(e.target.value.toUpperCase()); setPromoError(""); }}
                        onKeyDown={e => e.key === "Enter" && (e.preventDefault(), applyPromo())}
                        placeholder="Enter code"
                        className="flex-1 border-b border-border bg-transparent py-2 text-sm uppercase tracking-widest focus:outline-none focus:border-primary placeholder:normal-case placeholder:tracking-normal"
                      />
                      <button
                        type="button"
                        onClick={applyPromo}
                        disabled={promoLoading || !promoInput.trim()}
                        className="px-4 py-2 text-xs uppercase tracking-widest bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                      >
                        {promoLoading ? "..." : "Apply"}
                      </button>
                    </div>
                    {promoError && <p className="text-destructive text-xs mt-2">{promoError}</p>}
                  </div>
                )}
              </div>

              {/* Totals */}
              <div className="space-y-3 text-sm mb-6">
                <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatPrice(subtotal)}</span></div>
                {discount > 0 && (
                  <div className="flex justify-between text-accent">
                    <span>Discount ({promoCode})</span>
                    <span>-{formatPrice(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Shipping</span>
                  <span>{shipping === 0 ? "Free" : formatPrice(shipping)}</span>
                </div>
                <div className="flex justify-between font-display text-xl pt-4 border-t border-border">
                  <span>Total</span><span>{formatPrice(total)}</span>
                </div>
              </div>

              <button
                type="submit"
                form="checkout-form"
                disabled={createOrder.isPending || !cart?.items.length}
                className="w-full bg-primary text-primary-foreground h-14 uppercase tracking-widest text-xs font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                {createOrder.isPending ? "Processing..." : `Place Order — ${formatPrice(total)}`}
              </button>

              <p className="text-xs text-muted-foreground text-center mt-4">
                Free shipping on orders over {formatPrice(5000)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
