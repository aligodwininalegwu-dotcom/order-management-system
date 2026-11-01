// One-off script to seed the database with a realistic product catalog,
// including real product photos, so the storefront looks like a real
// site instead of a single test item.
// Usage: node seedProducts.js
// Safe to re-run: it skips any product whose name already exists.

const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const Product = require('./models/Product');

const products = [
  {
    name: 'Wireless Mouse',
    description: 'Ergonomic wireless mouse with a USB receiver and silent-click buttons.',
    price: 8500,
    category: 'Electronics',
    stockQuantity: 45,
    imageUrl: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'Bluetooth Over-Ear Headphones',
    description: 'Noise-isolating over-ear headphones with 30-hour battery life and deep bass.',
    price: 24500,
    category: 'Electronics',
    stockQuantity: 30,
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'Smart Fitness Watch',
    description: 'Tracks heart rate, sleep, and workouts, with smartphone notifications.',
    price: 32000,
    category: 'Electronics',
    stockQuantity: 25,
    imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'Mechanical Keyboard',
    description: 'Backlit mechanical keyboard with tactile switches for fast, accurate typing.',
    price: 21000,
    category: 'Electronics',
    stockQuantity: 20,
    imageUrl: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'Portable Power Bank 20000mAh',
    description: 'High-capacity power bank with fast charging for phones and tablets.',
    price: 12500,
    category: 'Electronics',
    stockQuantity: 40,
    imageUrl: 'https://images.unsplash.com/photo-1609592806596-4d8b5b1d7d13?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'Leather Laptop Backpack',
    description: 'Water-resistant backpack with a padded laptop compartment and USB port.',
    price: 18500,
    category: 'Fashion',
    stockQuantity: 22,
    imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'Classic Aviator Sunglasses',
    description: 'UV-protected polarized lenses with a lightweight metal frame.',
    price: 9500,
    category: 'Fashion',
    stockQuantity: 35,
    imageUrl: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'Running Sneakers',
    description: 'Breathable mesh running shoes with cushioned soles for daily training.',
    price: 27500,
    category: 'Fashion',
    stockQuantity: 18,
    imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'LED Desk Lamp',
    description: 'Adjustable brightness desk lamp with a flexible arm and USB charging port.',
    price: 7500,
    category: 'Home & Office',
    stockQuantity: 28,
    imageUrl: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'Ergonomic Office Chair',
    description: 'Adjustable-height office chair with lumbar support and breathable mesh back.',
    price: 65000,
    category: 'Home & Office',
    stockQuantity: 10,
    imageUrl: 'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'Espresso Coffee Maker',
    description: 'Compact espresso machine with milk frother for cafe-style coffee at home.',
    price: 45000,
    category: 'Home & Office',
    stockQuantity: 12,
    imageUrl: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Everyday Ultrabook Laptop",
    description: "Slim, lightweight laptop with a crisp display and long battery life, built for work, study and travel.",
    price: 385000,
    category: "Electronics",
    stockQuantity: 12,
    imageUrl: 'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Dual-Camera Smartphone",
    description: "Large-display smartphone with a dual-camera system, fast performance and all-day battery.",
    price: 210000,
    category: "Electronics",
    stockQuantity: 20,
    imageUrl: 'https://images.unsplash.com/photo-1589492477829-5e65395b66cc?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "True Wireless Earbuds",
    description: "Compact earbuds with a charging case, clear calls and comfortable all-day fit.",
    price: 28000,
    category: "Electronics",
    stockQuantity: 40,
    imageUrl: 'https://images.unsplash.com/photo-1572569511254-d8f925fe2cbb?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Portable Bluetooth Speaker",
    description: "Water-resistant speaker with deep bass and a rugged fabric finish for parties and the outdoors.",
    price: 35000,
    category: "Electronics",
    stockQuantity: 25,
    imageUrl: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Wired Studio Headphones",
    description: "Closed-back headphones with a detailed, balanced sound for music, gaming and editing.",
    price: 18500,
    category: "Electronics",
    stockQuantity: 30,
    imageUrl: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Slim Wireless Keyboard",
    description: "Quiet, low-profile keyboard that connects wirelessly to computers and tablets.",
    price: 14500,
    category: "Electronics",
    stockQuantity: 35,
    imageUrl: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Fast Charger and Cable Set",
    description: "Fast wall charger with a durable braided cable for phones, tablets and earbuds.",
    price: 9500,
    category: "Electronics",
    stockQuantity: 60,
    imageUrl: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Velvet Three-Seater Sofa",
    description: "Deep-green velvet sofa with solid wood legs and a supportive, comfortable seat.",
    price: 285000,
    category: "Home & Office",
    stockQuantity: 4,
    imageUrl: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Modern Wooden Stool",
    description: "Light timber stool that works as extra seating, a plant stand or a bedside table.",
    price: 22000,
    category: "Home & Office",
    stockQuantity: 18,
    imageUrl: 'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Scented Soy Candle",
    description: "Hand-poured soy wax candle in a glass jar with a warm, relaxing fragrance.",
    price: 6500,
    category: "Home & Office",
    stockQuantity: 70,
    imageUrl: 'https://images.unsplash.com/photo-1602874801007-bd458bb1b8b6?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "High-Speed Blender",
    description: "Powerful blender for smoothies, sauces and soups, with a large glass jar that is easy to clean.",
    price: 38000,
    category: "Kitchen",
    stockQuantity: 22,
    imageUrl: 'https://images.unsplash.com/photo-1585515320310-259814833e62?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Coffee Grinder and Brew Station",
    description: "Burr grinder paired with a brewing station for fresh, café-style coffee at home.",
    price: 120000,
    category: "Kitchen",
    stockQuantity: 8,
    imageUrl: 'https://images.unsplash.com/photo-1570222094114-d054a817e56b?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Roasted Coffee Beans 1kg",
    description: "Medium-roast whole coffee beans with a rich, smooth flavour, packed fresh.",
    price: 12500,
    category: "Kitchen",
    stockQuantity: 80,
    imageUrl: 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Classic White T-Shirt",
    description: "Soft, breathable cotton tee with a relaxed fit that goes with everything.",
    price: 8500,
    category: "Fashion",
    stockQuantity: 100,
    imageUrl: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Everyday Black Tee",
    description: "Comfortable black cotton tee with a minimal chest print and a durable stitch.",
    price: 9000,
    category: "Fashion",
    stockQuantity: 90,
    imageUrl: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Comfort Pullover Sweatshirt",
    description: "Warm, soft crew-neck sweatshirt for cool evenings and relaxed weekends.",
    price: 16500,
    category: "Fashion",
    stockQuantity: 45,
    imageUrl: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Hooded Sweatshirt",
    description: "Mid-weight hoodie with a roomy hood and a cosy brushed lining.",
    price: 22000,
    category: "Fashion",
    stockQuantity: 40,
    imageUrl: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Slim-Fit Denim Jeans",
    description: "Dark-wash stretch denim with a modern slim fit and reinforced stitching.",
    price: 26000,
    category: "Fashion",
    stockQuantity: 50,
    imageUrl: 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Tailored Three-Piece Suit",
    description: "Sharp, well-structured suit with jacket, waistcoat and trousers for weddings and the office.",
    price: 145000,
    category: "Fashion",
    stockQuantity: 7,
    imageUrl: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Leather Satchel Bag",
    description: "Structured satchel with buckle straps and a roomy interior for daily essentials.",
    price: 48000,
    category: "Fashion",
    stockQuantity: 14,
    imageUrl: 'https://images.unsplash.com/photo-1605733513597-a8f8341084e6?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Woven Top-Handle Handbag",
    description: "Hand-woven handbag with a leather handle and a bright, summery finish.",
    price: 42000,
    category: "Fashion",
    stockQuantity: 12,
    imageUrl: 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Casual Leather Shoes",
    description: "Hand-finished leather shoes with a flexible sole, smart enough for work and casual enough for weekends.",
    price: 39000,
    category: "Fashion",
    stockQuantity: 20,
    imageUrl: 'https://images.unsplash.com/photo-1560343090-f0409e92791a?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Everyday Running Trainers",
    description: "Lightweight trainers with a cushioned sole and breathable upper for daily runs and workouts.",
    price: 34500,
    category: "Fashion",
    stockQuantity: 35,
    imageUrl: 'https://images.unsplash.com/photo-1491553895911-0055eca6402d?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Everyday Navy Backpack",
    description: "Clean-lined backpack with a padded back, laptop sleeve and plenty of room for the day.",
    price: 24000,
    category: "Fashion",
    stockQuantity: 28,
    imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Makeup Brush and Palette Set",
    description: "Soft makeup brushes with a blendable palette for everyday and evening looks.",
    price: 15500,
    category: "Beauty & Care",
    stockQuantity: 40,
    imageUrl: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Natural Skincare Gift Set",
    description: "Plant-based skincare set with cleanser, serum and moisturiser in a gift-ready box.",
    price: 32000,
    category: "Beauty & Care",
    stockQuantity: 25,
    imageUrl: 'https://images.unsplash.com/photo-1612817288484-6f916006741a?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Dumbbell Training Pair",
    description: "Coated hex dumbbells with a comfortable grip for strength training at home or in the gym.",
    price: 28000,
    category: "Fitness & Outdoors",
    stockQuantity: 30,
    imageUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Resistance Exercise Bands",
    description: "Set of resistance bands in several strengths for stretching, rehab and full-body workouts.",
    price: 7500,
    category: "Fitness & Outdoors",
    stockQuantity: 60,
    imageUrl: 'https://images.unsplash.com/photo-1599058917212-d750089bc07e?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Insulated Water Bottle 750ml",
    description: "Double-wall steel bottle that keeps drinks cold for hours and hot for even longer.",
    price: 9500,
    category: "Fitness & Outdoors",
    stockQuantity: 75,
    imageUrl: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: "Exercise Floor Mat",
    description: "Non-slip, cushioned mat for yoga, stretching and floor exercises.",
    price: 11000,
    category: "Fitness & Outdoors",
    stockQuantity: 50,
    imageUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=600&q=80',
  },
];

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    let created = 0;
    let skipped = 0;

    for (const productData of products) {
      const exists = await Product.findOne({ name: productData.name });
      if (exists) {
        skipped++;
        continue;
      }
      await Product.create(productData);
      created++;
    }

    console.log(`Done. Created ${created} new products, skipped ${skipped} that already existed.`);
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
};

run();