import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/auth-context";
import { apiRequest } from "@/lib/api";
import { Layout } from "@/components/layout/layout";
import { formatPrice } from "@/lib/utils";
import {
  Package, Heart, Star, Tag, User, Settings, LogOut,
  ShoppingBag, TrendingUp, ChevronRight, Clock,
} from "lucide-react";

type Tab = "overview" | "orders" | "wishlist" | "recommendations" | "promotions" | "profile";

export default function Account() {
  const { user, token, logout, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [tab, setTab] = useState<Tab>("overview");
  const [dashboard, setDashboard] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [profileForm, setProfileForm] = useState({ firstName: "", lastName: "", phone: "" });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");

  useEffect(() => {
    if (!isAuthenticated) { setLocation("/auth"); return; }
    setProfileForm({ firstName: user!.firstName, lastName: user!.lastName, phone: user?.phone ?? "" });

    apiRequest<any>("/account/dashboard", { token: token! })
      .then(setDashboard)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isAuthenticated, token]);

  const handleLogout = () => {
    logout();
    setLocation("/");
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg("");
    try {
      await apiRequest("/account/profile", {
        method: "PUT",
        token: token!,
        body: JSON.stringify(profileForm),
      });
      setProfileMsg("Profile updated successfully.");
    } catch (err: any) {
      setProfileMsg(err.message);
    } finally {
      setProfileSaving(false);
    }
  };

  const statusColors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800",
    confirmed: "bg-blue-100 text-blue-800",
    processing: "bg-purple-100 text-purple-800",
    shipped: "bg-indigo-100 text-indigo-800",
    delivered: "bg-green-100 text-green-800",
    cancelled: "bg-red-100 text-red-800",
  };

  const navItems: { key: Tab; icon: any; label: string }[] = [
    { key: "overview", icon: TrendingUp, label: "Overview" },
    { key: "orders", icon: Package, label: "Orders" },
    { key: "wishlist", icon: Heart, label: "Wishlist" },
    { key: "recommendations", icon: Star, label: "For You" },
    { key: "promotions", icon: Tag, label: "Promotions" },
    { key: "profile", icon: Settings, label: "Profile" },
  ];

  const inputClass = "w-full border-b border-border bg-transparent py-3 text-sm focus:outline-none focus:border-primary transition-colors placeholder:text-muted-foreground";

  return (
    <Layout>
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="sticky top-28">
              <div className="mb-8">
                <h2 className="font-display text-2xl">{user?.firstName} {user?.lastName}</h2>
                <p className="text-muted-foreground text-sm mt-1">{user?.email}</p>
                <span className="inline-block mt-2 text-xs uppercase tracking-widest bg-muted px-3 py-1">{user?.role}</span>
              </div>
              <nav className="space-y-1">
                {navItems.map(({ key, icon: Icon, label }) => (
                  <button
                    key={key}
                    onClick={() => setTab(key)}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-sm uppercase tracking-wider transition-colors ${tab === key ? "bg-primary text-primary-foreground" : "hover:bg-muted text-foreground"}`}
                  >
                    <Icon className="w-4 h-4" />
                    {label}
                  </button>
                ))}
                {(user?.role === "admin" || user?.role === "support") && (
                  <Link
                    href="/admin"
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm uppercase tracking-wider hover:bg-muted text-foreground"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    Admin Panel
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-3 text-sm uppercase tracking-wider hover:bg-destructive/10 text-destructive"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </nav>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {loading ? (
              <div className="space-y-4">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-24 bg-muted animate-pulse" />
                ))}
              </div>
            ) : (
              <>
                {/* Overview */}
                {tab === "overview" && (
                  <div>
                    <h3 className="font-display text-2xl mb-8">DASHBOARD</h3>
                    
                    {/* Stats */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-10">
                      <div className="border border-border p-6">
                        <p className="text-3xl font-display">{dashboard?.totalOrders ?? 0}</p>
                        <p className="text-xs uppercase tracking-widest text-muted-foreground mt-1">Total Orders</p>
                      </div>
                      <div className="border border-border p-6">
                        <p className="text-3xl font-display">{formatPrice(dashboard?.totalSpent ?? 0)}</p>
                        <p className="text-xs uppercase tracking-widest text-muted-foreground mt-1">Total Spent</p>
                      </div>
                      <div className="border border-border p-6">
                        <p className="text-3xl font-display">{dashboard?.wishlistItems?.length ?? 0}</p>
                        <p className="text-xs uppercase tracking-widest text-muted-foreground mt-1">Wishlist Items</p>
                      </div>
                    </div>

                    {/* Recent Orders */}
                    <div className="mb-10">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="font-sans text-xs uppercase tracking-widest font-semibold">Recent Orders</h4>
                        <button onClick={() => setTab("orders")} className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">View all <ChevronRight className="w-3 h-3" /></button>
                      </div>
                      {dashboard?.recentOrders?.length === 0 ? (
                        <p className="text-muted-foreground text-sm py-8 text-center border border-border">No orders yet. <Link href="/shop" className="underline">Start shopping</Link></p>
                      ) : (
                        <div className="space-y-3">
                          {dashboard?.recentOrders?.slice(0, 3).map((order: any) => (
                            <div key={order.id} className="border border-border p-4 flex items-center justify-between hover:bg-muted/30 transition-colors">
                              <div>
                                <p className="font-sans text-sm font-semibold">{order.orderNumber}</p>
                                <p className="text-xs text-muted-foreground mt-0.5">{order.items?.length ?? 0} item{order.items?.length !== 1 ? "s" : ""}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-sm font-semibold">{formatPrice(order.total)}</p>
                                <span className={`text-xs px-2 py-0.5 mt-1 inline-block ${statusColors[order.status] ?? "bg-muted"}`}>
                                  {order.status}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Active Promotions */}
                    {dashboard?.activePromotions?.length > 0 && (
                      <div>
                        <h4 className="font-sans text-xs uppercase tracking-widest font-semibold mb-4">Active Promotions</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {dashboard.activePromotions.map((promo: any) => (
                            <div key={promo.id} className="border border-dashed border-accent p-4 bg-accent/5">
                              <div className="flex items-start justify-between">
                                <div>
                                  <p className="font-display text-lg tracking-wider text-accent">{promo.code}</p>
                                  <p className="text-sm mt-1">{promo.title}</p>
                                  {promo.description && <p className="text-xs text-muted-foreground mt-1">{promo.description}</p>}
                                </div>
                                <span className="text-lg font-semibold text-accent">
                                  {promo.discountType === "percentage" ? `${promo.discountValue}%` : formatPrice(promo.discountValue)} OFF
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Orders Tab */}
                {tab === "orders" && (
                  <div>
                    <h3 className="font-display text-2xl mb-8">ORDER HISTORY</h3>
                    {dashboard?.recentOrders?.length === 0 ? (
                      <div className="text-center py-20 border border-border">
                        <Package className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                        <p className="text-muted-foreground mb-4">No orders yet</p>
                        <Link href="/shop" className="text-sm uppercase tracking-widest underline">Browse Our Collections</Link>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {dashboard?.recentOrders?.map((order: any) => (
                          <div key={order.id} className="border border-border p-6">
                            <div className="flex items-start justify-between mb-4">
                              <div>
                                <p className="font-semibold text-sm">{order.orderNumber}</p>
                                <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1"><Clock className="w-3 h-3" />{new Date(order.createdAt).toLocaleDateString()}</p>
                              </div>
                              <div className="text-right">
                                <span className={`text-xs px-2 py-1 ${statusColors[order.status] ?? "bg-muted"}`}>{order.status}</span>
                                {order.trackingNumber && <p className="text-xs text-muted-foreground mt-1">Track: {order.trackingNumber}</p>}
                              </div>
                            </div>
                            <div className="space-y-2 mb-4">
                              {order.items?.slice(0, 3).map((item: any) => (
                                <div key={item.id} className="flex items-center gap-3">
                                  {item.productImage && <img src={item.productImage} alt={item.productName} className="w-12 h-12 object-cover" />}
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm truncate">{item.productName}</p>
                                    {item.size && <p className="text-xs text-muted-foreground">Size: {item.size}</p>}
                                  </div>
                                  <p className="text-sm">{formatPrice(item.price)} × {item.quantity}</p>
                                </div>
                              ))}
                            </div>
                            <div className="border-t border-border pt-3 flex justify-between text-sm">
                              <span className="text-muted-foreground">Total</span>
                              <span className="font-semibold">{formatPrice(order.total)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Wishlist Tab */}
                {tab === "wishlist" && (
                  <div>
                    <h3 className="font-display text-2xl mb-8">MY WISHLIST</h3>
                    {dashboard?.wishlistItems?.length === 0 ? (
                      <div className="text-center py-20 border border-border">
                        <Heart className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                        <p className="text-muted-foreground mb-4">Your wishlist is empty</p>
                        <Link href="/shop" className="text-sm uppercase tracking-widest underline">Explore Collections</Link>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        {dashboard?.wishlistItems?.map((item: any) => (
                          <Link key={item.id} href={`/product/${item.productId}`} className="group">
                            <div className="aspect-[3/4] bg-muted overflow-hidden mb-3">
                              {item.productImage ? (
                                <img src={item.productImage} alt={item.productName} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-muted-foreground">No image</div>
                              )}
                            </div>
                            <p className="text-sm truncate">{item.productName}</p>
                            <p className="text-sm font-semibold mt-1">
                              {item.salePrice ? formatPrice(item.salePrice) : formatPrice(item.price)}
                            </p>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Recommendations Tab */}
                {tab === "recommendations" && (
                  <div>
                    <h3 className="font-display text-2xl mb-8">JUST FOR YOU</h3>
                    <p className="text-muted-foreground text-sm mb-8">Curated picks based on your browsing and purchase history.</p>
                    {dashboard?.recommendations?.length === 0 ? (
                      <p className="text-muted-foreground text-center py-12 border border-border">Browse products to get personalised recommendations.</p>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        {dashboard?.recommendations?.map((product: any) => (
                          <Link key={product.id} href={`/product/${product.id}`} className="group">
                            <div className="aspect-[3/4] bg-muted overflow-hidden mb-3">
                              {product.primaryImage ? (
                                <img src={product.primaryImage} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-muted-foreground">No image</div>
                              )}
                            </div>
                            <p className="text-sm truncate">{product.name}</p>
                            <p className="text-sm font-semibold mt-1">
                              {product.salePrice ? formatPrice(product.salePrice) : formatPrice(product.price)}
                            </p>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Promotions Tab */}
                {tab === "promotions" && (
                  <div>
                    <h3 className="font-display text-2xl mb-8">PROMOTIONS & OFFERS</h3>
                    {dashboard?.activePromotions?.length === 0 ? (
                      <p className="text-muted-foreground text-center py-12 border border-border">No active promotions at this time.</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {dashboard?.activePromotions?.map((promo: any) => (
                          <div key={promo.id} className="border border-border p-6 hover:border-accent transition-colors">
                            <div className="flex items-start justify-between mb-4">
                              <div>
                                <p className="font-display text-2xl tracking-wider text-accent">{promo.code}</p>
                                <p className="text-sm font-medium mt-1">{promo.title}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-2xl font-display text-accent">
                                  {promo.discountType === "percentage" ? `${promo.discountValue}%` : formatPrice(promo.discountValue)}
                                </p>
                                <p className="text-xs text-muted-foreground">OFF</p>
                              </div>
                            </div>
                            {promo.description && <p className="text-sm text-muted-foreground mb-3">{promo.description}</p>}
                            {promo.minOrderValue && (
                              <p className="text-xs text-muted-foreground">Min. order: {formatPrice(promo.minOrderValue)}</p>
                            )}
                            {promo.expiresAt && (
                              <p className="text-xs text-muted-foreground mt-1">Expires: {new Date(promo.expiresAt).toLocaleDateString()}</p>
                            )}
                            <div className="mt-4 p-3 bg-muted text-xs font-mono uppercase tracking-widest text-center select-all cursor-pointer"
                              onClick={() => navigator.clipboard?.writeText(promo.code)}
                              title="Click to copy"
                            >
                              {promo.code}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Profile Tab */}
                {tab === "profile" && (
                  <div>
                    <h3 className="font-display text-2xl mb-8">PROFILE SETTINGS</h3>
                    <form onSubmit={saveProfile} className="max-w-md space-y-6">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs uppercase tracking-widest text-muted-foreground block mb-1">First Name</label>
                          <input
                            value={profileForm.firstName}
                            onChange={e => setProfileForm(p => ({ ...p, firstName: e.target.value }))}
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className="text-xs uppercase tracking-widest text-muted-foreground block mb-1">Last Name</label>
                          <input
                            value={profileForm.lastName}
                            onChange={e => setProfileForm(p => ({ ...p, lastName: e.target.value }))}
                            className={inputClass}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-xs uppercase tracking-widest text-muted-foreground block mb-1">Email</label>
                        <input value={user?.email ?? ""} disabled className={`${inputClass} opacity-50`} />
                      </div>
                      <div>
                        <label className="text-xs uppercase tracking-widest text-muted-foreground block mb-1">Phone</label>
                        <input
                          value={profileForm.phone}
                          onChange={e => setProfileForm(p => ({ ...p, phone: e.target.value }))}
                          placeholder="+1 (555) 000-0000"
                          className={inputClass}
                        />
                      </div>
                      {profileMsg && (
                        <p className={`text-sm ${profileMsg.includes("success") ? "text-green-600" : "text-destructive"}`}>{profileMsg}</p>
                      )}
                      <button
                        type="submit"
                        disabled={profileSaving}
                        className="w-full bg-primary text-primary-foreground py-3 text-xs uppercase tracking-widest font-semibold hover:bg-primary/90 transition-colors disabled:opacity-60"
                      >
                        {profileSaving ? "Saving..." : "Save Changes"}
                      </button>
                    </form>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
