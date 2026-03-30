import { db } from "@workspace/db";
import {
  categoriesTable,
  productsTable,
  productImagesTable,
  productVariantsTable,
  reviewsTable,
} from "@workspace/db/schema";
import { sql } from "drizzle-orm";

const UNSPLASH_FASHION = [
  "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1509631179647-0177331693ae?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1485231183945-fffde7cc051e?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1594938298603-c8148c4b4f01?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1601924994987-69e26d50dc26?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1542272604-787c3835535d?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1578681994506-b8f463449011?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1523381294911-8d3cead13475?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1617952739639-ec2f3cf80b22?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1585123334904-845d60e97b29?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1609709295948-17d77cb2a69b?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1611010344444-5f9e4d86a6e1?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1503342394128-c104d54dba01?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1617952739639-ec2f3cf80b22?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1568702846914-96b305d2aaeb?w=600&h=800&fit=crop",
  "https://images.unsplash.com/photo-1619086303291-0ef7699e4b31?w=600&h=800&fit=crop",
];

async function seed() {
  console.log("🌱 Seeding database...");

  // Clear existing data
  await db.execute(sql`TRUNCATE reviews, order_items, orders, wishlist_items, cart_items, product_variants, product_images, products, categories RESTART IDENTITY CASCADE`);

  // Categories
  const categories = await db.insert(categoriesTable).values([
    { name: "Women's Clothing", slug: "womens-clothing", gender: "women", imageUrl: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=600&h=400&fit=crop", description: "Elegant women's fashion for every occasion" },
    { name: "Men's Clothing", slug: "mens-clothing", gender: "men", imageUrl: "https://images.unsplash.com/photo-1617952739639-ec2f3cf80b22?w=600&h=400&fit=crop", description: "Premium men's fashion and style essentials" },
    { name: "Kids' Clothing", slug: "kids-clothing", gender: "kids", imageUrl: "https://images.unsplash.com/photo-1503944168849-8bf86875bbd8?w=600&h=400&fit=crop", description: "Adorable and comfortable clothing for children" },
    { name: "Shoes", slug: "shoes", gender: null, imageUrl: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=600&h=400&fit=crop", description: "Step into style with our curated shoe collection" },
    { name: "Jewellery", slug: "jewellery", gender: null, imageUrl: "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=600&h=400&fit=crop", description: "Timeless jewellery pieces for every occasion" },
    { name: "Watches", slug: "watches", gender: null, imageUrl: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&h=400&fit=crop", description: "Precision timepieces and luxury watches" },
    { name: "Accessories", slug: "accessories", gender: null, imageUrl: "https://images.unsplash.com/photo-1492707892479-7bc8d5a4ee93?w=600&h=400&fit=crop", description: "Complete your look with our accessories collection" },
  ]).returning();

  const catMap: Record<string, number> = {};
  for (const c of categories) catMap[c.slug] = c.id;

  // Products data
  const productData = [
    // Women's Clothing
    { name: "Silk Wrap Evening Dress", slug: "silk-wrap-evening-dress", price: "12999", salePrice: null, categoryId: catMap["womens-clothing"], gender: "women", brand: "Nexus J", isFeatured: true, isNewArrival: true, description: "An elegant silk wrap dress perfect for evening occasions. Features a flowing silhouette with a deep V-neckline and adjustable tie waist.", material: "100% Pure Silk", tags: ["evening", "formal", "new"], img: UNSPLASH_FASHION[0] },
    { name: "Linen Summer Maxi Dress", slug: "linen-summer-maxi-dress", price: "8499", salePrice: "6999", categoryId: catMap["womens-clothing"], gender: "women", brand: "Nexus J", isFeatured: true, isNewArrival: false, description: "Breathable linen maxi dress with a relaxed silhouette. Ideal for summer days and beach outings.", material: "100% Linen", tags: ["summer", "casual"], img: UNSPLASH_FASHION[1] },
    { name: "Tailored Blazer Dress", slug: "tailored-blazer-dress", price: "15500", salePrice: null, categoryId: catMap["womens-clothing"], gender: "women", brand: "Nexus J", isFeatured: false, isNewArrival: true, description: "A structured blazer dress that transitions effortlessly from office to evening. Featuring sharp lapels and a cinched waist.", material: "70% Wool, 30% Polyester", tags: ["office", "formal", "new"], img: UNSPLASH_FASHION[2] },
    { name: "Floral Print Midi Skirt", slug: "floral-print-midi-skirt", price: "5999", salePrice: "4499", categoryId: catMap["womens-clothing"], gender: "women", brand: "Nexus J", isFeatured: false, isNewArrival: false, description: "A vibrant floral print midi skirt with a flowy A-line silhouette. Features an elastic waistband for comfort.", material: "Viscose Crepe", tags: ["casual", "floral"], img: UNSPLASH_FASHION[3] },
    { name: "Cashmere Knit Sweater", slug: "cashmere-knit-sweater", price: "9800", salePrice: null, categoryId: catMap["womens-clothing"], gender: "women", brand: "Nexus J", isFeatured: true, isNewArrival: false, description: "Luxuriously soft cashmere sweater with a relaxed oversized fit. Available in classic neutral shades.", material: "100% Cashmere", tags: ["winter", "luxury"], img: UNSPLASH_FASHION[4] },
    { name: "High-Waist Tailored Trousers", slug: "high-waist-tailored-trousers", price: "7200", salePrice: null, categoryId: catMap["womens-clothing"], gender: "women", brand: "Nexus J", isFeatured: false, isNewArrival: true, description: "Sleek high-waist trousers with a wide-leg cut. Features front pleats and side pockets.", material: "65% Polyester, 35% Viscose", tags: ["office", "formal", "new"], img: UNSPLASH_FASHION[5] },
    { name: "Off-Shoulder Bodycon Dress", slug: "off-shoulder-bodycon-dress", price: "6800", salePrice: "5200", categoryId: catMap["womens-clothing"], gender: "women", brand: "Nexus J", isFeatured: true, isNewArrival: false, description: "Sleek bodycon dress with an off-shoulder neckline and ruched detailing along the side.", material: "Stretch Jersey", tags: ["evening", "party"], img: UNSPLASH_FASHION[6] },
    { name: "Satin Slip Dress", slug: "satin-slip-dress", price: "11200", salePrice: null, categoryId: catMap["womens-clothing"], gender: "women", brand: "Nexus J", isFeatured: false, isNewArrival: true, description: "A timeless satin slip dress with adjustable straps and a bias-cut silhouette.", material: "100% Satin", tags: ["evening", "new"], img: UNSPLASH_FASHION[7] },
    // Men's Clothing
    { name: "Premium Oxford Shirt", slug: "premium-oxford-shirt", price: "4500", salePrice: null, categoryId: catMap["mens-clothing"], gender: "men", brand: "Nexus J", isFeatured: true, isNewArrival: false, description: "Classic Oxford shirt crafted from premium cotton. Features a button-down collar and chest pocket.", material: "100% Cotton Oxford Cloth", tags: ["formal", "office"], img: UNSPLASH_FASHION[8] },
    { name: "Slim Fit Chinos", slug: "slim-fit-chinos", price: "5800", salePrice: "4200", categoryId: catMap["mens-clothing"], gender: "men", brand: "Nexus J", isFeatured: false, isNewArrival: false, description: "Versatile slim-fit chinos in a stretch-cotton blend. Perfect for smart casual looks.", material: "97% Cotton, 3% Elastane", tags: ["casual", "smart"], img: UNSPLASH_FASHION[9] },
    { name: "Wool Blend Blazer", slug: "wool-blend-blazer", price: "18500", salePrice: null, categoryId: catMap["mens-clothing"], gender: "men", brand: "Nexus J", isFeatured: true, isNewArrival: true, description: "Impeccably tailored wool-blend blazer. Features notch lapels, two-button fastening, and flap pockets.", material: "80% Wool, 20% Polyester", tags: ["formal", "new"], img: UNSPLASH_FASHION[10] },
    { name: "Cotton Crew Neck Sweater", slug: "cotton-crew-neck-sweater", price: "3900", salePrice: null, categoryId: catMap["mens-clothing"], gender: "men", brand: "Nexus J", isFeatured: false, isNewArrival: true, description: "Relaxed crew neck sweater in premium cotton. A wardrobe essential for layering.", material: "100% Cotton", tags: ["casual", "new"], img: UNSPLASH_FASHION[11] },
    { name: "Formal Dress Shirt", slug: "formal-dress-shirt", price: "5200", salePrice: "3900", categoryId: catMap["mens-clothing"], gender: "men", brand: "Nexus J", isFeatured: false, isNewArrival: false, description: "Classic white dress shirt with French cuffs and spread collar. Perfect for formal occasions.", material: "100% Egyptian Cotton", tags: ["formal", "office"], img: UNSPLASH_FASHION[12] },
    { name: "Linen Relaxed Trousers", slug: "linen-relaxed-trousers", price: "4800", salePrice: null, categoryId: catMap["mens-clothing"], gender: "men", brand: "Nexus J", isFeatured: true, isNewArrival: false, description: "Breathable linen trousers with a relaxed fit. Features an elasticated waist and side pockets.", material: "100% Linen", tags: ["summer", "casual"], img: UNSPLASH_FASHION[13] },
    // Kids' Clothing
    { name: "Cotton Play Set", slug: "cotton-play-set", price: "2800", salePrice: null, categoryId: catMap["kids-clothing"], gender: "kids", brand: "Nexus J", isFeatured: true, isNewArrival: true, description: "Comfortable and fun cotton play set for active kids. Includes top and pants.", material: "100% Organic Cotton", tags: ["casual", "new"], img: UNSPLASH_FASHION[14] },
    { name: "Party Dress with Tulle", slug: "party-dress-tulle", price: "3500", salePrice: "2800", categoryId: catMap["kids-clothing"], gender: "kids", brand: "Nexus J", isFeatured: false, isNewArrival: false, description: "Adorable party dress with a layered tulle skirt and satin bodice.", material: "Satin and Tulle", tags: ["party", "formal"], img: UNSPLASH_FASHION[15] },
    // Shoes
    { name: "Classic Leather Loafers", slug: "classic-leather-loafers", price: "9800", salePrice: null, categoryId: catMap["shoes"], gender: null, brand: "Nexus J", isFeatured: true, isNewArrival: false, description: "Timeless penny loafers crafted from full-grain leather. Features a cushioned insole for all-day comfort.", material: "Full-Grain Leather", tags: ["formal", "classic"], img: UNSPLASH_FASHION[16] },
    { name: "White Leather Sneakers", slug: "white-leather-sneakers", price: "7500", salePrice: "5999", categoryId: catMap["shoes"], gender: null, brand: "Nexus J", isFeatured: true, isNewArrival: true, description: "Clean minimalist leather sneakers with a cushioned sole. A versatile everyday essential.", material: "Leather Upper, Rubber Sole", tags: ["casual", "new"], img: UNSPLASH_FASHION[17] },
    { name: "Block Heel Sandals", slug: "block-heel-sandals", price: "6800", salePrice: null, categoryId: catMap["shoes"], gender: "women", brand: "Nexus J", isFeatured: false, isNewArrival: true, description: "Elegant block heel sandals with an ankle strap. Perfect for both day and evening wear.", material: "Leather Upper, Leather Sole", tags: ["evening", "new"], img: UNSPLASH_FASHION[18] },
    { name: "Chelsea Boots", slug: "chelsea-boots", price: "12500", salePrice: null, categoryId: catMap["shoes"], gender: null, brand: "Nexus J", isFeatured: true, isNewArrival: false, description: "Classic Chelsea boots in premium leather. Features elastic side panels for easy on/off.", material: "Leather Upper, Rubber Sole", tags: ["winter", "classic"], img: UNSPLASH_FASHION[19] },
    // Jewellery
    { name: "Gold Chain Necklace", slug: "gold-chain-necklace", price: "4500", salePrice: null, categoryId: catMap["jewellery"], gender: null, brand: "Nexus J", isFeatured: true, isNewArrival: true, description: "Delicate 18K gold-plated chain necklace. A minimalist essential for everyday wear.", material: "18K Gold Plated Brass", tags: ["minimalist", "new"], img: UNSPLASH_FASHION[20] },
    { name: "Pearl Drop Earrings", slug: "pearl-drop-earrings", price: "3200", salePrice: "2500", categoryId: catMap["jewellery"], gender: null, brand: "Nexus J", isFeatured: false, isNewArrival: false, description: "Elegant freshwater pearl drop earrings with gold-plated hooks.", material: "Freshwater Pearl, Gold-Plated", tags: ["classic", "elegant"], img: UNSPLASH_FASHION[21] },
    { name: "Sterling Silver Bracelet", slug: "sterling-silver-bracelet", price: "3800", salePrice: null, categoryId: catMap["jewellery"], gender: null, brand: "Nexus J", isFeatured: true, isNewArrival: false, description: "Elegant sterling silver chain bracelet with a toggle clasp.", material: "925 Sterling Silver", tags: ["classic"], img: UNSPLASH_FASHION[22] },
    // Watches
    { name: "Classic Minimalist Watch", slug: "classic-minimalist-watch", price: "22000", salePrice: null, categoryId: catMap["watches"], gender: null, brand: "Nexus J", isFeatured: true, isNewArrival: true, description: "A timeless minimalist watch with a Japanese quartz movement. Features a leather strap and sapphire crystal glass.", material: "Stainless Steel, Leather Strap", tags: ["luxury", "new"], img: UNSPLASH_FASHION[23] },
    { name: "Rose Gold Chronograph", slug: "rose-gold-chronograph", price: "28500", salePrice: "24000", categoryId: catMap["watches"], gender: "women", brand: "Nexus J", isFeatured: true, isNewArrival: false, description: "Sophisticated rose gold chronograph watch with a mesh bracelet.", material: "Rose Gold-Plated Steel, Mesh Bracelet", tags: ["luxury", "elegant"], img: UNSPLASH_FASHION[24] },
    { name: "Sports Chronograph Watch", slug: "sports-chronograph-watch", price: "18500", salePrice: null, categoryId: catMap["watches"], gender: "men", brand: "Nexus J", isFeatured: false, isNewArrival: true, description: "Bold sports chronograph with multi-function display and silicone strap.", material: "Stainless Steel, Silicone Strap", tags: ["sport", "new"], img: UNSPLASH_FASHION[25] },
    // Accessories
    { name: "Leather Tote Bag", slug: "leather-tote-bag", price: "14500", salePrice: null, categoryId: catMap["accessories"], gender: null, brand: "Nexus J", isFeatured: true, isNewArrival: true, description: "Spacious and structured leather tote bag. Perfect for work and everyday use.", material: "Full-Grain Leather", tags: ["practical", "new"], img: UNSPLASH_FASHION[26] },
    { name: "Silk Scarf", slug: "silk-scarf", price: "5500", salePrice: "4200", categoryId: catMap["accessories"], gender: null, brand: "Nexus J", isFeatured: false, isNewArrival: false, description: "Luxurious printed silk scarf. Wear as a neckerchief, headband, or bag accessory.", material: "100% Pure Silk", tags: ["versatile"], img: UNSPLASH_FASHION[27] },
  ];

  const insertedProducts = await db.insert(productsTable).values(
    productData.map(({ img, ...p }) => ({
      ...p,
      careInstructions: "Dry clean or hand wash recommended",
    }))
  ).returning();

  // Product images
  const imageData = insertedProducts.map((product, index) => ({
    productId: product.id,
    url: productData[index].img,
    altText: product.name,
    isPrimary: true,
    sortOrder: 0,
  }));

  // Add hover images (second image)
  const hoverImages = insertedProducts.map((product, index) => ({
    productId: product.id,
    url: UNSPLASH_FASHION[(index + 4) % UNSPLASH_FASHION.length],
    altText: `${product.name} - alternate view`,
    isPrimary: false,
    sortOrder: 1,
  }));

  await db.insert(productImagesTable).values([...imageData, ...hoverImages]);

  // Product variants
  const sizes = {
    clothing: ["XS", "S", "M", "L", "XL", "XXL"],
    shoes: ["38", "39", "40", "41", "42", "43", "44"],
    accessories: ["One Size"],
    watches: ["One Size"],
    jewellery: ["One Size"],
  };

  const colors = [
    { color: "Black", colorHex: "#000000" },
    { color: "White", colorHex: "#FFFFFF" },
    { color: "Navy", colorHex: "#1B2A4A" },
    { color: "Beige", colorHex: "#C8B9A0" },
    { color: "Olive", colorHex: "#6B7047" },
    { color: "Burgundy", colorHex: "#722F37" },
    { color: "Camel", colorHex: "#C19A6B" },
  ];

  const variantData: Array<{ productId: number; size: string; color: string; colorHex: string; stock: number; sku: string }> = [];

  for (const product of insertedProducts) {
    const category = categories.find((c) => c.id === product.categoryId);
    let sizeSet: string[];
    if (category?.slug === "shoes") sizeSet = sizes.shoes;
    else if (category?.slug === "jewellery" || category?.slug === "watches" || category?.slug === "accessories") sizeSet = sizes.accessories;
    else sizeSet = sizes.clothing;

    const productColors = colors.slice(0, Math.ceil(Math.random() * 3) + 1);

    for (const size of sizeSet) {
      for (const colorObj of productColors) {
        const sku = `NXJ-${product.id}-${size.replace(/\s/g, "")}-${colorObj.color.substring(0, 3).toUpperCase()}`.toUpperCase();
        variantData.push({
          productId: product.id,
          size,
          color: colorObj.color,
          colorHex: colorObj.colorHex,
          stock: Math.floor(Math.random() * 20) + 2,
          sku,
        });
      }
    }
  }

  await db.insert(productVariantsTable).values(variantData);

  // Reviews
  const reviewAuthors = ["Sarah M.", "James T.", "Priya K.", "Michael R.", "Emma L.", "David C.", "Aisha N.", "Lucas B."];
  const reviewBodies = [
    "Absolutely love this piece! The quality is exceptional and it fits perfectly.",
    "Great product. Exactly as described. Fast shipping too!",
    "Very pleased with the quality. The fabric feels premium and the stitching is impeccable.",
    "Beautiful design and excellent craftsmanship. Will definitely buy again.",
    "Perfect for the occasion. Got so many compliments wearing this.",
    "The material is even better than expected. Very comfortable to wear.",
    "Stunning piece! The attention to detail is remarkable.",
    "Excellent value for the quality. Highly recommend this brand.",
  ];

  const reviewData = [];
  for (const product of insertedProducts.slice(0, 15)) {
    const numReviews = Math.floor(Math.random() * 5) + 1;
    for (let i = 0; i < numReviews; i++) {
      reviewData.push({
        productId: product.id,
        authorName: reviewAuthors[i % reviewAuthors.length],
        rating: Math.floor(Math.random() * 2) + 4,
        title: ["Great purchase!", "Love it!", "Highly recommend", "Perfect quality", null][i % 5],
        body: reviewBodies[i % reviewBodies.length],
        sessionId: `seed-session-${i}`,
      });
    }
  }

  await db.insert(reviewsTable).values(reviewData);

  console.log(`✅ Seeded:
  - ${categories.length} categories
  - ${insertedProducts.length} products
  - ${imageData.length + hoverImages.length} product images
  - ${variantData.length} product variants
  - ${reviewData.length} reviews`);

  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
