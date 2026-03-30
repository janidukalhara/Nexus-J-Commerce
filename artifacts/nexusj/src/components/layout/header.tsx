import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Search, ShoppingBag, Heart, Menu, X, User, LogOut } from "lucide-react";
import { useSession } from "@/hooks/use-session";
import { useGetCart } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/auth-context";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

export function Header() {
  const [location] = useLocation();
  const sessionId = useSession();
  const { user, isAuthenticated, logout } = useAuth();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const { data: cart } = useGetCart(
    { sessionId },
    { query: { enabled: !!sessionId } }
  );

  const cartItemCount = cart?.itemCount || 0;
  const isHome = location === "/";

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
  }, [location]);

  useEffect(() => {
    const handleClickOutside = () => setUserMenuOpen(false);
    if (userMenuOpen) {
      document.addEventListener("click", handleClickOutside);
      return () => document.removeEventListener("click", handleClickOutside);
    }
  }, [userMenuOpen]);

  const headerBg = isHome && !isScrolled ? "bg-transparent" : "bg-background shadow-sm";
  const textColor = isHome && !isScrolled ? "text-white" : "text-primary";

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
        headerBg,
        textColor
      )}
    >
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">

          {/* Mobile Menu Toggle */}
          <button
            className="lg:hidden p-2 -ml-2"
            onClick={() => setMobileMenuOpen(true)}
          >
            <Menu className="w-6 h-6" />
          </button>

          {/* Desktop Nav Left */}
          <nav className="hidden lg:flex items-center space-x-8">
            <Link href="/shop" className="text-sm font-medium tracking-widest uppercase hover:opacity-70 transition-opacity">
              Shop All
            </Link>
            <Link href="/category/women" className="text-sm font-medium tracking-widest uppercase hover:opacity-70 transition-opacity">
              Women
            </Link>
            <Link href="/category/men" className="text-sm font-medium tracking-widest uppercase hover:opacity-70 transition-opacity">
              Men
            </Link>
            <Link href="/support" className="text-sm font-medium tracking-widest uppercase hover:opacity-70 transition-opacity">
              Help
            </Link>
          </nav>

          {/* Logo */}
          <div className="flex-1 lg:flex-none text-center lg:absolute lg:left-1/2 lg:-translate-x-1/2">
            <Link href="/" className="font-display text-3xl md:text-4xl tracking-widest font-medium">
              NEXUS J
            </Link>
          </div>

          {/* Right Icons */}
          <div className="flex items-center space-x-3 sm:space-x-5">
            <button className="hidden sm:block p-2 hover:opacity-70 transition-opacity">
              <Search className="w-5 h-5" />
            </button>
            <Link href="/wishlist" className="p-2 hover:opacity-70 transition-opacity">
              <Heart className="w-5 h-5" />
            </Link>
            <Link href="/cart" className="p-2 hover:opacity-70 transition-opacity relative">
              <ShoppingBag className="w-5 h-5" />
              {cartItemCount > 0 && (
                <span className="absolute top-0 right-0 w-4 h-4 bg-accent text-white text-[10px] flex items-center justify-center rounded-full font-medium">
                  {cartItemCount}
                </span>
              )}
            </Link>

            {/* User Menu */}
            {isAuthenticated ? (
              <div className="relative" onClick={e => e.stopPropagation()}>
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="p-2 hover:opacity-70 transition-opacity flex items-center gap-1"
                >
                  <User className="w-5 h-5" />
                </button>
                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-full mt-2 w-52 bg-background text-foreground shadow-xl border border-border py-2 z-50"
                    >
                      <div className="px-4 py-3 border-b border-border">
                        <p className="text-sm font-semibold">{user?.firstName} {user?.lastName}</p>
                        <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                      </div>
                      <Link href="/account" className="block px-4 py-2.5 text-sm hover:bg-muted transition-colors">My Account</Link>
                      <Link href="/account" className="block px-4 py-2.5 text-sm hover:bg-muted transition-colors">Orders</Link>
                      {(user?.role === "admin" || user?.role === "support") && (
                        <Link href="/admin" className="block px-4 py-2.5 text-sm hover:bg-muted transition-colors text-accent font-medium">
                          Admin Panel
                        </Link>
                      )}
                      <Link href="/support" className="block px-4 py-2.5 text-sm hover:bg-muted transition-colors">Help Desk</Link>
                      <div className="border-t border-border mt-1 pt-1">
                        <button
                          onClick={logout}
                          className="w-full text-left px-4 py-2.5 text-sm hover:bg-muted transition-colors text-destructive flex items-center gap-2"
                        >
                          <LogOut className="w-4 h-4" /> Sign Out
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link href="/auth" className="p-2 hover:opacity-70 transition-opacity">
                <User className="w-5 h-5" />
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, x: "-100%" }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: "-100%" }}
            transition={{ type: "tween", duration: 0.3 }}
            className="fixed inset-0 z-[60] bg-background text-foreground lg:hidden"
          >
            <div className="p-4 flex justify-end">
              <button onClick={() => setMobileMenuOpen(false)} className="p-2">
                <X className="w-8 h-8" />
              </button>
            </div>
            <nav className="flex flex-col items-center justify-center h-[70vh] space-y-8">
              <Link href="/" className="font-display text-2xl tracking-widest">HOME</Link>
              <Link href="/shop" className="font-display text-2xl tracking-widest">SHOP ALL</Link>
              <Link href="/category/women" className="font-display text-2xl tracking-widest">WOMEN</Link>
              <Link href="/category/men" className="font-display text-2xl tracking-widest">MEN</Link>
              <Link href="/wishlist" className="font-display text-2xl tracking-widest">WISHLIST</Link>
              <Link href="/support" className="font-display text-2xl tracking-widest">HELP</Link>
              {isAuthenticated ? (
                <>
                  <Link href="/account" className="font-display text-2xl tracking-widest">ACCOUNT</Link>
                  <button onClick={logout} className="font-display text-xl tracking-widest text-destructive">SIGN OUT</button>
                </>
              ) : (
                <Link href="/auth" className="font-display text-2xl tracking-widest">SIGN IN</Link>
              )}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
