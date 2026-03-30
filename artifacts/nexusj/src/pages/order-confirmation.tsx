import { Layout } from "@/components/layout/layout";
import { useParams, Link } from "wouter";
import { useGetOrder } from "@workspace/api-client-react";
import { CheckCircle2 } from "lucide-react";

export default function OrderConfirmation() {
  const { id } = useParams<{ id: string }>();
  const orderId = parseInt(id || "0", 10);

  const { data: order, isLoading } = useGetOrder(orderId, {
    query: { enabled: orderId > 0 }
  });

  if (isLoading) return <Layout><div className="pt-32 text-center">Loading...</div></Layout>;
  if (!order) return <Layout><div className="pt-32 text-center">Order not found</div></Layout>;

  return (
    <Layout>
      <div className="max-w-2xl mx-auto px-4 py-32 text-center">
        <div className="flex justify-center mb-8">
          <CheckCircle2 className="w-16 h-16 text-green-700" />
        </div>
        <h1 className="font-display text-4xl mb-4">Thank You</h1>
        <p className="text-muted-foreground mb-8">
          Your order #{order.orderNumber} has been confirmed. We've sent a confirmation email to {order.shippingAddress.email}.
        </p>
        <Link href="/shop" className="inline-block bg-primary text-primary-foreground px-8 py-4 uppercase tracking-widest text-xs font-semibold">
          Continue Shopping
        </Link>
      </div>
    </Layout>
  );
}
