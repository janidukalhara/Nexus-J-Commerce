import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/auth-context";
import { apiRequest } from "@/lib/api";
import { formatPrice } from "@/lib/utils";
import {
  LayoutDashboard, Package, ShoppingCart, Users, BarChart3,
  Tag, Ticket, LogOut, ChevronDown, X, Plus, Edit, Trash2,
  TrendingUp, TrendingDown, DollarSign, Clock,
} from "lucide-react";

type AdminTab = "dashboard" | "products" | "orders" | "users" | "reports" | "promotions" | "tickets";

function StatCard({ title, value, icon: Icon, trend }: any) {
  return (
    <div className="border border-border p-6">
      <div className="flex items-start justify-between mb-4">
        <div className="p-2 bg-muted"><Icon className="w-5 h-5" /></div>
      </div>
      <p className="text-3xl font-display">{value}</p>
      <p className="text-xs uppercase tracking-widest text-muted-foreground mt-1">{title}</p>
    </div>
  );
}

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-blue-100 text-blue-800",
  processing: "bg-purple-100 text-purple-800",
  shipped: "bg-indigo-100 text-indigo-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
  open: "bg-red-100 text-red-800",
  in_progress: "bg-yellow-100 text-yellow-800",
  resolved: "bg-green-100 text-green-800",
  closed: "bg-muted text-muted-foreground",
};

const TICKET_PRIORITY: Record<string, string> = {
  low: "bg-gray-100 text-gray-600",
  medium: "bg-blue-100 text-blue-700",
  high: "bg-orange-100 text-orange-700",
  urgent: "bg-red-100 text-red-700",
};

export default function Admin() {
  const { user, token, isSupport, isAdmin, logout } = useAuth();
  const [, setLocation] = useLocation();
  const [tab, setTab] = useState<AdminTab>("dashboard");
  const [loading, setLoading] = useState(false);

  // Data state
  const [dashData, setDashData] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [promotions, setPromotions] = useState<any[]>([]);
  const [salesReport, setSalesReport] = useState<any>(null);
  const [reportPeriod, setReportPeriod] = useState("30d");

  // Modal state
  const [promoModal, setPromoModal] = useState(false);
  const [promoForm, setPromoForm] = useState({ code: "", title: "", description: "", discountType: "percentage", discountValue: "", minOrderValue: "", expiresAt: "", isActive: true });
  const [promoSaving, setPromoSaving] = useState(false);
  const [orderStatusUpdate, setOrderStatusUpdate] = useState<{ id: number; status: string; trackingNumber: string } | null>(null);

  useEffect(() => {
    if (!isSupport) { setLocation("/auth"); return; }
    loadTab("dashboard");
  }, [isSupport, token]);

  useEffect(() => {
    if (isSupport) loadTab(tab);
  }, [tab]);

  const authFetch = <T,>(path: string, options: RequestInit = {}) =>
    apiRequest<T>(path, { ...options, token: token! });

  async function loadTab(t: AdminTab) {
    setLoading(true);
    try {
      if (t === "dashboard") {
        const data = await authFetch<any>("/admin/dashboard");
        setDashData(data);
      } else if (t === "products") {
        const data = await authFetch<any>("/admin/products");
        setProducts(data.products ?? []);
      } else if (t === "orders") {
        const data = await authFetch<any[]>("/admin/orders");
        setOrders(Array.isArray(data) ? data : []);
      } else if (t === "users" && isAdmin) {
        const data = await authFetch<any>("/admin/users");
        setUsers(data.users ?? []);
      } else if (t === "reports") {
        const data = await authFetch<any>(`/admin/reports/sales?period=${reportPeriod}`);
        setSalesReport(data);
      } else if (t === "tickets") {
        const data = await authFetch<any[]>("/support/tickets");
        setTickets(Array.isArray(data) ? data : []);
      } else if (t === "promotions") {
        const data = await apiRequest<any[]>("/promotions");
        setPromotions(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const updateOrderStatus = async () => {
    if (!orderStatusUpdate) return;
    try {
      await authFetch(`/admin/orders/${orderStatusUpdate.id}/status`, {
        method: "PUT",
        body: JSON.stringify({ status: orderStatusUpdate.status, trackingNumber: orderStatusUpdate.trackingNumber || undefined }),
      });
      setOrderStatusUpdate(null);
      loadTab("orders");
    } catch (err) { console.error(err); }
  };

  const updateTicketStatus = async (id: number, status: string) => {
    try {
      await authFetch(`/support/tickets/${id}`, { method: "PUT", body: JSON.stringify({ status }) });
      loadTab("tickets");
    } catch (err) { console.error(err); }
  };

  const createPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setPromoSaving(true);
    try {
      await authFetch("/promotions", {
        method: "POST",
        body: JSON.stringify({
          ...promoForm,
          code: promoForm.code.toUpperCase(),
          discountValue: parseFloat(promoForm.discountValue),
          minOrderValue: promoForm.minOrderValue ? parseFloat(promoForm.minOrderValue) : null,
          expiresAt: promoForm.expiresAt || null,
        }),
      });
      setPromoModal(false);
      setPromoForm({ code: "", title: "", description: "", discountType: "percentage", discountValue: "", minOrderValue: "", expiresAt: "", isActive: true });
      loadTab("promotions");
    } catch (err) { console.error(err); } finally { setPromoSaving(false); }
  };

  const deleteProduct = async (id: number) => {
    if (!confirm("Delete this product?")) return;
    try {
      await authFetch(`/admin/products/${id}`, { method: "DELETE" });
      setProducts(p => p.filter(x => x.id !== id));
    } catch (err) { console.error(err); }
  };

  const updateUserRole = async (userId: number, role: string) => {
    try {
      await authFetch(`/admin/users/${userId}/role`, { method: "PUT", body: JSON.stringify({ role }) });
      loadTab("users");
    } catch (err) { console.error(err); }
  };

  const navItems = [
    { key: "dashboard" as AdminTab, icon: LayoutDashboard, label: "Dashboard", roles: ["admin", "support"] },
    { key: "products" as AdminTab, icon: Package, label: "Products", roles: ["admin", "support"] },
    { key: "orders" as AdminTab, icon: ShoppingCart, label: "Orders", roles: ["admin", "support"] },
    { key: "tickets" as AdminTab, icon: Ticket, label: "Support Tickets", roles: ["admin", "support"] },
    { key: "promotions" as AdminTab, icon: Tag, label: "Promotions", roles: ["admin", "support"] },
    { key: "users" as AdminTab, icon: Users, label: "Users", roles: ["admin"] },
    { key: "reports" as AdminTab, icon: BarChart3, label: "Reports", roles: ["admin", "support"] },
  ];

  const inputClass = "w-full border border-border bg-transparent px-3 py-2 text-sm focus:outline-none focus:border-primary transition-colors";

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="w-64 bg-primary text-primary-foreground flex flex-col shrink-0">
        <div className="p-6 border-b border-primary-foreground/20">
          <Link href="/" className="font-display text-2xl tracking-widest">NEXUS J</Link>
          <p className="text-xs opacity-60 mt-1 uppercase tracking-widest">Admin Panel</p>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {navItems.filter(n => n.roles.includes(user?.role ?? "")).map(({ key, icon: Icon, label }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm transition-colors ${tab === key ? "bg-primary-foreground/20" : "hover:bg-primary-foreground/10"}`}
            >
              <Icon className="w-4 h-4 opacity-80" />
              {label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-primary-foreground/20 space-y-2">
          <Link href="/account" className="block text-xs opacity-60 hover:opacity-100 px-4 py-2">My Account</Link>
          <button onClick={() => { logout(); setLocation("/"); }}
            className="w-full flex items-center gap-2 px-4 py-2 text-sm opacity-60 hover:opacity-100">
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto bg-muted/20">
        <div className="p-8">
          {loading ? (
            <div className="space-y-4">{[...Array(6)].map((_, i) => <div key={i} className="h-16 bg-muted animate-pulse" />)}</div>
          ) : (
            <>
              {/* Dashboard */}
              {tab === "dashboard" && dashData && (
                <div>
                  <h2 className="font-display text-3xl mb-8">DASHBOARD</h2>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                    <StatCard title="Total Revenue" value={formatPrice(dashData.totalRevenue ?? 0)} icon={DollarSign} />
                    <StatCard title="Total Orders" value={dashData.totalOrders ?? 0} icon={ShoppingCart} />
                    <StatCard title="Total Users" value={dashData.totalUsers ?? 0} icon={Users} />
                    <StatCard title="Open Tickets" value={dashData.openTickets ?? 0} icon={Ticket} />
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                    {/* Recent Orders */}
                    <div className="bg-background border border-border p-6">
                      <h3 className="font-sans text-xs uppercase tracking-widest font-semibold mb-4">Recent Orders</h3>
                      <div className="space-y-3">
                        {dashData.recentOrders?.slice(0, 5).map((o: any) => (
                          <div key={o.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                            <div>
                              <p className="text-sm font-medium">{o.orderNumber}</p>
                              <p className="text-xs text-muted-foreground">{new Date(o.createdAt).toLocaleDateString()}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-semibold">{formatPrice(o.total)}</p>
                              <span className={`text-xs px-2 py-0.5 ${STATUS_COLORS[o.status]}`}>{o.status}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Top Products */}
                    <div className="bg-background border border-border p-6">
                      <h3 className="font-sans text-xs uppercase tracking-widest font-semibold mb-4">Top Products</h3>
                      <div className="space-y-3">
                        {dashData.topProducts?.slice(0, 5).map((p: any, i: number) => (
                          <div key={i} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                            <div>
                              <p className="text-sm font-medium truncate max-w-[200px]">{p.productName}</p>
                              <p className="text-xs text-muted-foreground">{p.totalSold} sold</p>
                            </div>
                            <p className="text-sm font-semibold">{formatPrice(p.revenue ?? 0)}</p>
                          </div>
                        ))}
                        {(!dashData.topProducts || dashData.topProducts.length === 0) && (
                          <p className="text-sm text-muted-foreground">No sales data yet</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Orders by Status */}
                  <div className="bg-background border border-border p-6">
                    <h3 className="font-sans text-xs uppercase tracking-widest font-semibold mb-4">Orders by Status</h3>
                    <div className="flex flex-wrap gap-3">
                      {dashData.ordersByStatus?.map((s: any) => (
                        <div key={s.status} className="flex items-center gap-2">
                          <span className={`px-3 py-1 text-xs ${STATUS_COLORS[s.status] ?? "bg-muted"}`}>{s.status}</span>
                          <span className="text-sm font-semibold">{s.count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Products */}
              {tab === "products" && (
                <div>
                  <div className="flex items-center justify-between mb-8">
                    <h2 className="font-display text-3xl">PRODUCTS</h2>
                    <Link href="/admin/products/new" className="flex items-center gap-2 bg-primary text-primary-foreground px-6 py-3 text-xs uppercase tracking-widest hover:bg-primary/90">
                      <Plus className="w-4 h-4" /> Add Product
                    </Link>
                  </div>
                  <div className="bg-background border border-border overflow-hidden">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/50">
                          <th className="text-left p-4 text-xs uppercase tracking-widest font-medium">Product</th>
                          <th className="text-left p-4 text-xs uppercase tracking-widest font-medium">Category</th>
                          <th className="text-left p-4 text-xs uppercase tracking-widest font-medium">Price</th>
                          <th className="text-left p-4 text-xs uppercase tracking-widest font-medium">Status</th>
                          {isAdmin && <th className="p-4 text-xs uppercase tracking-widest font-medium text-right">Actions</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {products.map(p => (
                          <tr key={p.id} className="border-b border-border hover:bg-muted/20">
                            <td className="p-4">
                              <div className="flex items-center gap-3">
                                {p.primaryImage && <img src={p.primaryImage} alt={p.name} className="w-10 h-10 object-cover" />}
                                <div>
                                  <p className="font-medium">{p.name}</p>
                                  {p.brand && <p className="text-xs text-muted-foreground">{p.brand}</p>}
                                </div>
                              </div>
                            </td>
                            <td className="p-4 text-muted-foreground">{p.categoryName}</td>
                            <td className="p-4">
                              {p.salePrice ? (
                                <div>
                                  <span className="text-destructive font-medium">{formatPrice(p.salePrice)}</span>
                                  <span className="text-muted-foreground line-through ml-2 text-xs">{formatPrice(p.price)}</span>
                                </div>
                              ) : formatPrice(p.price)}
                            </td>
                            <td className="p-4">
                              <div className="flex flex-wrap gap-1">
                                {p.isFeatured && <span className="text-xs bg-accent/20 text-accent px-2 py-0.5">Featured</span>}
                                {p.isNewArrival && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5">New</span>}
                              </div>
                            </td>
                            {isAdmin && (
                              <td className="p-4 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <Link href={`/admin/products/${p.id}/edit`} className="p-2 hover:bg-muted">
                                    <Edit className="w-4 h-4" />
                                  </Link>
                                  <button onClick={() => deleteProduct(p.id)} className="p-2 hover:bg-destructive/10 text-destructive">
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {products.length === 0 && <p className="text-center text-muted-foreground py-12">No products found</p>}
                  </div>
                </div>
              )}

              {/* Orders */}
              {tab === "orders" && (
                <div>
                  <h2 className="font-display text-3xl mb-8">ORDERS</h2>
                  <div className="bg-background border border-border overflow-hidden">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/50">
                          <th className="text-left p-4 text-xs uppercase tracking-widest font-medium">Order</th>
                          <th className="text-left p-4 text-xs uppercase tracking-widest font-medium">Date</th>
                          <th className="text-left p-4 text-xs uppercase tracking-widest font-medium">Customer</th>
                          <th className="text-left p-4 text-xs uppercase tracking-widest font-medium">Total</th>
                          <th className="text-left p-4 text-xs uppercase tracking-widest font-medium">Status</th>
                          <th className="p-4 text-xs uppercase tracking-widest font-medium text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map(o => (
                          <tr key={o.id} className="border-b border-border hover:bg-muted/20">
                            <td className="p-4 font-medium">{o.orderNumber}</td>
                            <td className="p-4 text-muted-foreground">{new Date(o.createdAt).toLocaleDateString()}</td>
                            <td className="p-4 text-muted-foreground text-xs">{(o.shippingAddress as any)?.email ?? "—"}</td>
                            <td className="p-4 font-semibold">{formatPrice(o.total)}</td>
                            <td className="p-4">
                              <span className={`text-xs px-2 py-1 ${STATUS_COLORS[o.status]}`}>{o.status}</span>
                              {o.trackingNumber && <p className="text-xs text-muted-foreground mt-0.5">{o.trackingNumber}</p>}
                            </td>
                            <td className="p-4 text-right">
                              <button
                                onClick={() => setOrderStatusUpdate({ id: o.id, status: o.status, trackingNumber: o.trackingNumber ?? "" })}
                                className="text-xs uppercase tracking-widest hover:underline"
                              >
                                Update
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {orders.length === 0 && <p className="text-center text-muted-foreground py-12">No orders yet</p>}
                  </div>
                </div>
              )}

              {/* Support Tickets */}
              {tab === "tickets" && (
                <div>
                  <h2 className="font-display text-3xl mb-8">SUPPORT TICKETS</h2>
                  <div className="space-y-3">
                    {tickets.map(t => (
                      <div key={t.id} className="bg-background border border-border p-5">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-mono text-xs">{t.ticketNumber}</span>
                              <span className={`text-xs px-2 py-0.5 ${STATUS_COLORS[t.status]}`}>{t.status}</span>
                              <span className={`text-xs px-2 py-0.5 ${TICKET_PRIORITY[t.priority]}`}>{t.priority}</span>
                              <span className="text-xs bg-muted px-2 py-0.5">{t.category}</span>
                            </div>
                            <p className="font-semibold">{t.subject}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{t.customerName} · {t.customerEmail}</p>
                          </div>
                          <p className="text-xs text-muted-foreground">{new Date(t.createdAt).toLocaleDateString()}</p>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{t.description}</p>
                        <div className="flex items-center gap-2">
                          {["open", "in_progress", "resolved", "closed"].map(s => (
                            <button
                              key={s}
                              onClick={() => updateTicketStatus(t.id, s)}
                              className={`text-xs px-3 py-1.5 border transition-colors ${t.status === s ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted"}`}
                            >
                              {s.replace("_", " ")}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                    {tickets.length === 0 && (
                      <div className="text-center py-16 bg-background border border-border">
                        <Ticket className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                        <p className="text-muted-foreground">No support tickets</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Promotions */}
              {tab === "promotions" && (
                <div>
                  <div className="flex items-center justify-between mb-8">
                    <h2 className="font-display text-3xl">PROMOTIONS</h2>
                    <button
                      onClick={() => setPromoModal(true)}
                      className="flex items-center gap-2 bg-primary text-primary-foreground px-6 py-3 text-xs uppercase tracking-widest hover:bg-primary/90"
                    >
                      <Plus className="w-4 h-4" /> New Promo
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {promotions.map(p => (
                      <div key={p.id} className="bg-background border border-border p-6">
                        <div className="flex items-start justify-between mb-3">
                          <p className="font-display text-2xl text-accent">{p.code}</p>
                          <span className={`text-xs px-2 py-0.5 ${p.isActive ? "bg-green-100 text-green-700" : "bg-muted text-muted-foreground"}`}>
                            {p.isActive ? "Active" : "Inactive"}
                          </span>
                        </div>
                        <p className="font-semibold text-sm">{p.title}</p>
                        <p className="text-2xl font-display mt-2">
                          {p.discountType === "percentage" ? `${p.discountValue}% OFF` : `${formatPrice(p.discountValue)} OFF`}
                        </p>
                        {p.minOrderValue && <p className="text-xs text-muted-foreground mt-1">Min: {formatPrice(p.minOrderValue)}</p>}
                        <p className="text-xs text-muted-foreground mt-1">Used: {p.usedCount}{p.maxUses ? `/${p.maxUses}` : ""} times</p>
                        {p.expiresAt && <p className="text-xs text-muted-foreground mt-1">Expires: {new Date(p.expiresAt).toLocaleDateString()}</p>}
                      </div>
                    ))}
                    {promotions.length === 0 && <p className="text-muted-foreground col-span-3 text-center py-12">No promotions yet</p>}
                  </div>
                </div>
              )}

              {/* Users */}
              {tab === "users" && isAdmin && (
                <div>
                  <h2 className="font-display text-3xl mb-8">USERS</h2>
                  <div className="bg-background border border-border overflow-hidden">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/50">
                          <th className="text-left p-4 text-xs uppercase tracking-widest font-medium">Name</th>
                          <th className="text-left p-4 text-xs uppercase tracking-widest font-medium">Email</th>
                          <th className="text-left p-4 text-xs uppercase tracking-widest font-medium">Role</th>
                          <th className="text-left p-4 text-xs uppercase tracking-widest font-medium">Joined</th>
                          <th className="p-4 text-xs uppercase tracking-widest font-medium text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.map(u => (
                          <tr key={u.id} className="border-b border-border hover:bg-muted/20">
                            <td className="p-4 font-medium">{u.firstName} {u.lastName}</td>
                            <td className="p-4 text-muted-foreground">{u.email}</td>
                            <td className="p-4">
                              <span className={`text-xs px-2 py-0.5 ${u.role === "admin" ? "bg-purple-100 text-purple-700" : u.role === "support" ? "bg-blue-100 text-blue-700" : "bg-muted text-muted-foreground"}`}>
                                {u.role}
                              </span>
                            </td>
                            <td className="p-4 text-muted-foreground">{new Date(u.createdAt).toLocaleDateString()}</td>
                            <td className="p-4 text-right">
                              {u.id !== user?.id && (
                                <select
                                  value={u.role}
                                  onChange={e => updateUserRole(u.id, e.target.value)}
                                  className="text-xs border border-border bg-background px-2 py-1"
                                >
                                  <option value="customer">Customer</option>
                                  <option value="support">Support</option>
                                  <option value="admin">Admin</option>
                                </select>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {users.length === 0 && <p className="text-center text-muted-foreground py-12">No users</p>}
                  </div>
                </div>
              )}

              {/* Reports */}
              {tab === "reports" && (
                <div>
                  <div className="flex items-center justify-between mb-8">
                    <h2 className="font-display text-3xl">SALES REPORTS</h2>
                    <div className="flex items-center gap-2">
                      {["7d", "30d", "90d", "1y"].map(p => (
                        <button
                          key={p}
                          onClick={() => { setReportPeriod(p); apiRequest<any>(`/admin/reports/sales?period=${p}`, { token: token! }).then(setSalesReport); }}
                          className={`px-4 py-2 text-xs uppercase tracking-widest border transition-colors ${reportPeriod === p ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted"}`}
                        >
                          {p === "7d" ? "7 Days" : p === "30d" ? "30 Days" : p === "90d" ? "90 Days" : "1 Year"}
                        </button>
                      ))}
                    </div>
                  </div>
                  {salesReport && (
                    <div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                        <div className="bg-background border border-border p-6">
                          <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Total Revenue</p>
                          <p className="font-display text-3xl">{formatPrice(salesReport.totalRevenue ?? 0)}</p>
                        </div>
                        <div className="bg-background border border-border p-6">
                          <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Total Orders</p>
                          <p className="font-display text-3xl">{salesReport.totalOrders ?? 0}</p>
                        </div>
                        <div className="bg-background border border-border p-6">
                          <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Avg Order Value</p>
                          <p className="font-display text-3xl">{formatPrice(salesReport.averageOrderValue ?? 0)}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className="bg-background border border-border p-6">
                          <h3 className="text-xs uppercase tracking-widest font-semibold mb-4">Top Categories</h3>
                          <div className="space-y-3">
                            {salesReport.topCategories?.map((c: any, i: number) => (
                              <div key={i} className="flex items-center justify-between">
                                <span className="text-sm">{c.categoryName}</span>
                                <div className="text-right">
                                  <span className="text-sm font-semibold">{formatPrice(c.revenue)}</span>
                                  <span className="text-xs text-muted-foreground ml-2">({c.orders} orders)</span>
                                </div>
                              </div>
                            ))}
                            {(!salesReport.topCategories || salesReport.topCategories.length === 0) && (
                              <p className="text-muted-foreground text-sm">No data for this period</p>
                            )}
                          </div>
                        </div>
                        <div className="bg-background border border-border p-6">
                          <h3 className="text-xs uppercase tracking-widest font-semibold mb-4">Top Products</h3>
                          <div className="space-y-3">
                            {salesReport.topProducts?.map((p: any, i: number) => (
                              <div key={i} className="flex items-center justify-between">
                                <span className="text-sm truncate max-w-[180px]">{p.productName}</span>
                                <div className="text-right">
                                  <span className="text-sm font-semibold">{formatPrice(p.revenue)}</span>
                                  <span className="text-xs text-muted-foreground ml-2">({p.totalSold} sold)</span>
                                </div>
                              </div>
                            ))}
                            {(!salesReport.topProducts || salesReport.topProducts.length === 0) && (
                              <p className="text-muted-foreground text-sm">No sales data yet</p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Order Status Modal */}
      {orderStatusUpdate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setOrderStatusUpdate(null)}>
          <div className="bg-background p-8 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-display text-xl">Update Order Status</h3>
              <button onClick={() => setOrderStatusUpdate(null)}><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs uppercase tracking-widest text-muted-foreground block mb-1">Status</label>
                <select
                  value={orderStatusUpdate.status}
                  onChange={e => setOrderStatusUpdate({ ...orderStatusUpdate, status: e.target.value })}
                  className={inputClass}
                >
                  {["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"].map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-muted-foreground block mb-1">Tracking Number (optional)</label>
                <input
                  value={orderStatusUpdate.trackingNumber}
                  onChange={e => setOrderStatusUpdate({ ...orderStatusUpdate, trackingNumber: e.target.value })}
                  placeholder="e.g. 1Z999AA10123456784"
                  className={inputClass}
                />
              </div>
              <button onClick={updateOrderStatus} className="w-full bg-primary text-primary-foreground py-3 text-xs uppercase tracking-widest hover:bg-primary/90">
                Update Status
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Promotion Modal */}
      {promoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setPromoModal(false)}>
          <div className="bg-background p-8 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-display text-xl">New Promotion</h3>
              <button onClick={() => setPromoModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={createPromo} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs uppercase tracking-widest text-muted-foreground block mb-1">Code</label>
                  <input required value={promoForm.code} onChange={e => setPromoForm(p => ({ ...p, code: e.target.value.toUpperCase() }))} placeholder="SAVE20" className={inputClass} />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-widest text-muted-foreground block mb-1">Discount Type</label>
                  <select value={promoForm.discountType} onChange={e => setPromoForm(p => ({ ...p, discountType: e.target.value }))} className={inputClass}>
                    <option value="percentage">Percentage</option>
                    <option value="fixed">Fixed Amount</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-muted-foreground block mb-1">Title</label>
                <input required value={promoForm.title} onChange={e => setPromoForm(p => ({ ...p, title: e.target.value }))} placeholder="Summer Sale" className={inputClass} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs uppercase tracking-widest text-muted-foreground block mb-1">Discount Value</label>
                  <input required type="number" value={promoForm.discountValue} onChange={e => setPromoForm(p => ({ ...p, discountValue: e.target.value }))} placeholder={promoForm.discountType === "percentage" ? "20" : "50"} className={inputClass} />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-widest text-muted-foreground block mb-1">Min Order Value</label>
                  <input type="number" value={promoForm.minOrderValue} onChange={e => setPromoForm(p => ({ ...p, minOrderValue: e.target.value }))} placeholder="100" className={inputClass} />
                </div>
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-muted-foreground block mb-1">Expires At (optional)</label>
                <input type="datetime-local" value={promoForm.expiresAt} onChange={e => setPromoForm(p => ({ ...p, expiresAt: e.target.value }))} className={inputClass} />
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-muted-foreground block mb-1">Description</label>
                <input value={promoForm.description} onChange={e => setPromoForm(p => ({ ...p, description: e.target.value }))} placeholder="Optional description" className={inputClass} />
              </div>
              <button type="submit" disabled={promoSaving} className="w-full bg-primary text-primary-foreground py-3 text-xs uppercase tracking-widest hover:bg-primary/90 disabled:opacity-60">
                {promoSaving ? "Creating..." : "Create Promotion"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
