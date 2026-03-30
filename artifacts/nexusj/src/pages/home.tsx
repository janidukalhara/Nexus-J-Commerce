import { Layout } from "@/components/layout/layout";
import { Marquee } from "@/components/layout/marquee";
import { ProductCard } from "@/components/product/product-card";
import { useListProducts } from "@workspace/api-client-react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

export default function Home() {
  const { data: featuredData, isLoading } = useListProducts({ limit: 4, featured: true });

  return (
    <Layout>
      {/* Hero Section */}
      <section className="relative h-screen w-full flex items-center justify-center overflow-hidden bg-primary">
        <img 
          src={`${import.meta.env.BASE_URL}images/hero-banner.png`} 
          alt="Nexus J Collection" 
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-black/20" />
        
        <div className="relative z-10 text-center text-white px-4 flex flex-col items-center mt-16">
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-sm md:text-base tracking-[0.4em] uppercase font-sans mb-4"
          >
            The New Collection
          </motion.h2>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="text-5xl md:text-7xl lg:text-8xl font-display mb-10 tracking-wide text-balance max-w-4xl"
          >
            ELEVATED ESSENTIALS
          </motion.h1>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
          >
            <Link href="/shop" className="group inline-flex items-center space-x-4 bg-white text-primary px-8 py-4 uppercase tracking-widest text-xs font-semibold hover:bg-white/90 transition-all duration-300">
              <span>Discover Now</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Marquee Strip */}
      <div className="bg-primary text-primary-foreground py-4 border-y border-white/10">
        <Marquee text="NEXUS J" />
      </div>

      {/* Featured Products */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 max-w-[1600px] mx-auto">
        <div className="flex justify-between items-end mb-12">
          <h2 className="font-display text-3xl md:text-4xl tracking-wide">Featured Pieces</h2>
          <Link href="/shop" className="text-sm font-medium tracking-widest uppercase hover:text-accent transition-colors underline underline-offset-4 decoration-muted hover:decoration-accent">
            View All
          </Link>
        </div>
        
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="animate-pulse space-y-4">
                <div className="bg-muted aspect-[3/4] w-full" />
                <div className="h-4 bg-muted w-2/3" />
                <div className="h-4 bg-muted w-1/3" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {featuredData?.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Editorial Split Section */}
      <section className="bg-muted/30">
        <div className="grid grid-cols-1 lg:grid-cols-2">
          <div className="relative aspect-square lg:aspect-auto">
            <img 
              src={`${import.meta.env.BASE_URL}images/editorial-1.png`}
              alt="Editorial Detail"
              className="absolute inset-0 w-full h-full object-cover"
            />
          </div>
          <div className="flex flex-col justify-center items-start p-12 md:p-24 lg:p-32 space-y-8">
            <h2 className="font-display text-4xl md:text-5xl leading-tight text-balance">
              TIMELESS<br />ELEGANCE
            </h2>
            <p className="text-muted-foreground leading-relaxed max-w-md">
              We source the finest materials from heritage mills across the globe. Each piece is crafted with meticulous attention to detail, designed not just for a season, but for a lifetime.
            </p>
            <Link href="/shop" className="border-b border-primary pb-1 uppercase tracking-widest text-xs font-semibold hover:text-accent hover:border-accent transition-colors">
              Read Our Story
            </Link>
          </div>
        </div>
      </section>

      {/* Categories Banner */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 max-w-[1600px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Link href="/category/women" className="group relative aspect-[4/5] overflow-hidden">
            <img 
              src={`${import.meta.env.BASE_URL}images/category-women.png`}
              alt="Women"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-black/10 transition-opacity duration-500 group-hover:bg-black/30" />
            <div className="absolute inset-0 flex items-center justify-center">
              <h3 className="text-white font-display text-4xl tracking-widest drop-shadow-md">WOMEN</h3>
            </div>
          </Link>
          <Link href="/category/men" className="group relative aspect-[4/5] overflow-hidden">
            <img 
              src={`${import.meta.env.BASE_URL}images/category-men.png`}
              alt="Men"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-black/10 transition-opacity duration-500 group-hover:bg-black/30" />
            <div className="absolute inset-0 flex items-center justify-center">
              <h3 className="text-white font-display text-4xl tracking-widest drop-shadow-md">MEN</h3>
            </div>
          </Link>
        </div>
      </section>

    </Layout>
  );
}
