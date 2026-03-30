import { Link } from "wouter";

export function Footer() {
  return (
    <footer className="bg-primary text-primary-foreground py-16 md:py-24">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 lg:gap-8">
          
          <div className="space-y-6">
            <h3 className="font-display text-2xl tracking-widest">NEXUS J</h3>
            <p className="text-primary-foreground/70 text-sm max-w-xs leading-relaxed">
              Elevating everyday essentials through meticulous craftsmanship and timeless design. Redefining modern luxury.
            </p>
          </div>

          <div>
            <h4 className="font-sans text-sm tracking-widest uppercase mb-6 font-semibold">Shop</h4>
            <ul className="space-y-4 text-primary-foreground/70 text-sm">
              <li><Link href="/category/women" className="hover:text-white transition-colors">Women's Collection</Link></li>
              <li><Link href="/category/men" className="hover:text-white transition-colors">Men's Collection</Link></li>
              <li><Link href="/category/accessories" className="hover:text-white transition-colors">Accessories</Link></li>
              <li><Link href="/shop" className="hover:text-white transition-colors">New Arrivals</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-sans text-sm tracking-widest uppercase mb-6 font-semibold">Assistance</h4>
            <ul className="space-y-4 text-primary-foreground/70 text-sm">
              <li><Link href="#" className="hover:text-white transition-colors">Contact Us</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Shipping & Returns</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">Size Guide</Link></li>
              <li><Link href="#" className="hover:text-white transition-colors">FAQ</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-sans text-sm tracking-widest uppercase mb-6 font-semibold">Newsletter</h4>
            <p className="text-primary-foreground/70 text-sm mb-4">
              Subscribe to receive updates, access to exclusive deals, and more.
            </p>
            <form className="flex border-b border-primary-foreground/30 focus-within:border-white transition-colors pb-2">
              <input 
                type="email" 
                placeholder="Enter your email" 
                className="bg-transparent border-none outline-none flex-1 text-sm text-white placeholder:text-primary-foreground/50"
              />
              <button type="submit" className="text-xs uppercase tracking-widest font-semibold hover:opacity-70 transition-opacity">
                Subscribe
              </button>
            </form>
          </div>

        </div>

        <div className="mt-20 pt-8 border-t border-primary-foreground/10 flex flex-col md:flex-row items-center justify-between text-xs text-primary-foreground/50">
          <p>© {new Date().getFullYear()} Nexus J. All rights reserved.</p>
          <div className="flex space-x-6 mt-4 md:mt-0">
            <Link href="#" className="hover:text-white transition-colors">Privacy Policy</Link>
            <Link href="#" className="hover:text-white transition-colors">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
