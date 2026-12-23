import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Admin } from '../models/Admin.js';
import { Product } from '../models/Product.js';
import { Orders } from '../models/Orders.js';
import { Review } from '../models/Review.js';
import { Coupon } from '../models/Coupon.js';
import { Wishlist } from '../models/Wishlist.js';
import { Cart } from '../models/Cart.js';
import { calcDiscountedUnitPrice, formatIsoDate, addDaysIso, generateOrderCode, generateTrackingNumber } from './pricing.js';

const img = (id, w = 900) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

const CATEGORY_META = [
  {
    name: 'Kecantikan & Skincare',
    slug: 'kecantikan-skincare',
    description: 'Perawatan kulit harian BPOM, lip tint, dan hair care viral.',
    imageUrl: img('1620916566398-39f1143ab7be', 700),
  },
  {
    name: 'Rumah & Living',
    slug: 'rumah-living',
    description: 'Dekorasi kamar estetik, tumbler, dan organizer rapi.',
    imageUrl: img('1513694203232-719a280e022f', 700),
  },
  {
    name: 'Gadget & Setup',
    slug: 'gadget-setup',
    description: 'Aksesoris konten kreator, lampu meja, dan perangkat kerja.',
    imageUrl: img('1593640408182-31c70c8268f5', 700),
  },
  {
    name: 'Fashion & OOTD',
    slug: 'fashion-ootd',
    description: 'Outfit kasual harian, rajut lembut, dan tas tote kekinian.',
    imageUrl: img('1483985988355-763728e1935b', 700),
  },
  {
    name: 'Dapur & Camilan',
    slug: 'dapur-camilan',
    description: 'Peralatan masak ringkas, matcha ceremonial, dan camilan lokal.',
    imageUrl: img('1556911220-bff31c812dba', 700),
  },
  {
    name: 'Hobi & Aktif',
    slug: 'hobi-aktif',
    description: 'Perlengkapan olahraga ringan, piknik, dan kamera instan.',
    imageUrl: img('1526170375885-4d8ecf77b99f', 700),
  },
];

const BANNERS = [
  {
    title: 'Mega Flash Sale 12.12',
    subtitle: 'Diskon langsung hingga 55% + voucher LIVE30 & gratis ongkir tanpa minimum ribet.',
    imageUrl: img('1607082348824-0a96f2a4b9da', 1600),
    ctaLabel: 'Serbu Promo',
    ctaLink: '/products?sort=discount',
    isActive: true,
  },
  {
    title: 'Skincare Viral Pilihan Kreator',
    subtitle: 'Rangkaian serum niacinamide, sunscreen ringan, dan lip velvet dengan ribuan ulasan asli.',
    imageUrl: img('1596462502278-27bfdc403348', 1600),
    ctaLabel: 'Cek Skincare',
    ctaLink: '/products?category=Kecantikan+%26+Skincare',
    isActive: true,
  },
  {
    title: 'Upgrade Desk Setup & Konten',
    subtitle: 'Mic wireless dual, screenbar monitor, dan gimbal stabilizer untuk produktivitas harian.',
    imageUrl: img('1593640408182-31c70c8268f5', 1600),
    ctaLabel: 'Lihat Gadget',
    ctaLink: '/products?category=Gadget+%26+Setup',
    isActive: true,
  },
];

const PRODUCTS = [
  // 1. Kecantikan & Skincare (5)
  {
    title: 'Sunscreen Watery Gel SPF 50+ PA++++',
    brand: 'LumaSkin',
    category: 'Kecantikan & Skincare',
    gender: 'Unisex',
    price: 119000,
    discount: 35,
    stock: 46,
    soldCount: 1284,
    isFeatured: true,
    sizes: ['30 ml', '50 ml'],
    mainImg: img('1620916566398-39f1143ab7be'),
    carousel: [
      img('1620916566398-39f1143ab7be'),
      img('1556228578-0d85b1a4d571'),
      img('1608248543803-ba4f8c70ae0b'),
    ],
    description:
      'Sunscreen bertekstur gel ringan tanpa whitecast yang cepat meresap di kulit tropis. Diperkaya centella asiatica dan hyaluronic acid, nyaman dipakai di bawah riasan.',
    tags: ['sunscreen', 'spf50', 'skincare', 'viral', 'flash'],
  },
  {
    title: 'Serum Brightening Niacinamide 10% + Zinc',
    brand: 'LumaSkin',
    category: 'Kecantikan & Skincare',
    gender: 'Unisex',
    price: 145000,
    discount: 40,
    stock: 32,
    soldCount: 942,
    isFeatured: true,
    sizes: ['20 ml', '30 ml'],
    mainImg: img('1608248543803-ba4f8c70ae0b'),
    carousel: [img('1608248543803-ba4f8c70ae0b'), img('1620916566398-39f1143ab7be')],
    description:
      'Formula lembut untuk menyamarkan noda hitam, mengontrol minyak berlebih, dan meratakan tekstur kulit dalam 14 hari pemakaian rutin pagi dan malam.',
    tags: ['serum', 'niacinamide', 'glowing', 'skincare', 'flash'],
  },
  {
    title: 'Lip Tint Velvet Blur — Shade Terracotta',
    brand: 'Sora Beauty',
    category: 'Kecantikan & Skincare',
    gender: 'Wanita',
    price: 89000,
    discount: 30,
    stock: 54,
    soldCount: 1620,
    isFeatured: true,
    sizes: ['Terracotta', 'Berry Rose', 'Warm Nude'],
    mainImg: img('1586495777744-4413f21062fa'),
    carousel: [img('1586495777744-4413f21062fa'), img('1596462502278-27bfdc403348')],
    description:
      'Lip tint ringan dengan hasil akhir velvet matte yang tidak membuat bibir kering. Transferproof dan meninggalkan stain natural hingga 8 jam.',
    tags: ['liptint', 'makeup', 'bibir', 'viral'],
  },
  {
    title: 'Cleansing Balm Green Tea Melt 90g',
    brand: 'Aroen Care',
    category: 'Kecantikan & Skincare',
    gender: 'Unisex',
    price: 169000,
    discount: 25,
    stock: 19,
    soldCount: 418,
    isFeatured: false,
    sizes: ['90 gram'],
    mainImg: img('1556228578-0d85b1a4d571'),
    carousel: [img('1556228578-0d85b1a4d571'), img('1608248543803-ba4f8c70ae0b')],
    description:
      'Pembersih tahap pertama berbentuk balm yang lumer seketika menjadi minyak halus untuk mengangkat sunscreen tahan air dan makeup tanpa perih di mata.',
    tags: ['cleanser', 'balm', 'matcha', 'skincare'],
  },
  {
    title: 'Hair Tonic Rosemary & Biotin Spray',
    brand: 'Aroen Care',
    category: 'Kecantikan & Skincare',
    gender: 'Unisex',
    price: 129000,
    discount: 28,
    stock: 5,
    soldCount: 511,
    isFeatured: false,
    sizes: ['100 ml'],
    mainImg: img('1608571423902-eed4a5ad8108'),
    carousel: [img('1608571423902-eed4a5ad8108'), img('1620916566398-39f1143ab7be')],
    description:
      'Tonic kulit kepala ringan tidak lengket dengan ekstrak rosemary, ginseng, dan biotin untuk membantu mengurangi kerontokan dan menyegarkan akar rambut.',
    tags: ['hair tonic', 'rambut', 'rosemary'],
  },

  // 2. Rumah & Living (5)
  {
    title: 'Tumbler Vacuum Handle Stainless 1,2 Liter',
    brand: 'Aroen Home',
    category: 'Rumah & Living',
    gender: 'Unisex',
    price: 279000,
    discount: 45,
    stock: 38,
    soldCount: 1120,
    isFeatured: true,
    sizes: ['Cream', 'Sage', 'Charcoal'],
    mainImg: img('1602143407151-7111542de6e8'),
    carousel: [img('1602143407151-7111542de6e8'), img('1523362628745-0c100150b504')],
    description:
      'Botol jumbo berpegangan ergonomis lengkap dengan sedotan flip-top anti bocor. Menahan es tetap dingin hingga 28 jam dan pas di cup holder mobil.',
    tags: ['tumbler', 'viral', 'botol', 'stainless', 'flash'],
  },
  {
    title: 'Diffuser & Humidifier Aroma Kayu Ultrasonic',
    brand: 'Teduh Living',
    category: 'Rumah & Living',
    gender: 'Unisex',
    price: 249000,
    discount: 32,
    stock: 21,
    soldCount: 684,
    isFeatured: true,
    sizes: ['300 ml', '500 ml'],
    mainImg: img('1608571423539-e951b9b3871e'),
    carousel: [img('1608571423539-e951b9b3871e'), img('1513694203232-719a280e022f')],
    description:
      'Pelembap udara super senyap (25dB) dengan lampu malam hangat dan fitur mati otomatis saat air habis. Cocok untuk ruang tidur dan meja kerja ber-AC.',
    tags: ['diffuser', 'humidifier', 'kamar', 'estetik'],
  },
  {
    title: 'Lampu Proyektor Sunset RGB Remote',
    brand: 'Nyala Ruang',
    category: 'Rumah & Living',
    gender: 'Unisex',
    price: 159000,
    discount: 50,
    stock: 4,
    soldCount: 892,
    isFeatured: true,
    sizes: ['USB 16 Warna'],
    mainImg: img('1513506003901-1e6a229e2d15'),
    carousel: [img('1513506003901-1e6a229e2d15'), img('1507473885765-e6ed057f782c')],
    description:
      'Ciptakan nuansa senja estetik untuk latar foto produk, konten TikTok, atau suasana kamar santai. Dilengkapi remote control 16 warna dan rotasi 180 derajat.',
    tags: ['lampu', 'sunset', 'estetik', 'konten', 'flash'],
  },
  {
    title: 'Organizer Meja Akrilik Transparan 3 Laci',
    brand: 'Rapi Studio',
    category: 'Rumah & Living',
    gender: 'Unisex',
    price: 185000,
    discount: 22,
    stock: 29,
    soldCount: 447,
    isFeatured: false,
    sizes: ['Medium', 'Large'],
    mainImg: img('1513694203232-719a280e022f'),
    carousel: [img('1513694203232-719a280e022f'), img('1493663284031-b7e3aefcae8e')],
    description:
      'Kotak penyimpanan serbaguna untuk merapikan skincare, alat tulis, dan aksesoris meja agar mudah ditemukan dan bebas debu.',
    tags: ['organizer', 'meja', 'penyimpanan'],
  },
  {
    title: 'Set Sprei Katun Tencel Dingin 180x200',
    brand: 'Teduh Living',
    category: 'Rumah & Living',
    gender: 'Unisex',
    price: 499000,
    discount: 30,
    stock: 15,
    soldCount: 318,
    isFeatured: false,
    sizes: ['160x200', '180x200'],
    mainImg: img('1522771739844-6a9f6d5f14af'),
    carousel: [img('1522771739844-6a9f6d5f14af'), img('1505693416388-ac5ce068fe85')],
    description:
      'Serat lembut sejuk dengan karet keliling tinggi 30cm yang tidak mudah bergeser. Termasuk 2 sarung bantal dan 2 sarung guling.',
    tags: ['sprei', 'kamar tidur', 'tencel'],
  },

  // 3. Gadget & Setup (5)
  {
    title: 'Kipas Mini Turbo Handheld 100 Speed LED',
    brand: 'Breeze Tech',
    category: 'Gadget & Setup',
    gender: 'Unisex',
    price: 215000,
    discount: 42,
    stock: 62,
    soldCount: 1530,
    isFeatured: true,
    sizes: ['Putih', 'Hitam', 'Pink'],
    mainImg: img('1585338107529-13afc5f02586'),
    carousel: [img('1585338107529-13afc5f02586'), img('1609091839311-d5365f9ff1c5')],
    description:
      'Hembusan angin kencang dengan layar LED digital penunjuk persen baterai dan kecepatan 1–100. Muat masuk tas kecil dan tahan hingga 12 jam.',
    tags: ['kipas', 'portable', 'viral', 'travel', 'flash'],
  },
  {
    title: 'Mic Wireless Clip-On Dual Noise Cancel',
    brand: 'SuaraKit',
    category: 'Gadget & Setup',
    gender: 'Unisex',
    price: 349000,
    discount: 36,
    stock: 24,
    soldCount: 738,
    isFeatured: true,
    sizes: ['USB-C', 'Lightning'],
    mainImg: img('1590602847861-f357a9332bbc'),
    carousel: [img('1590602847861-f357a9332bbc'), img('1593640408182-31c70c8268f5')],
    description:
      'Dua mikrofon lavalier nirkabel plug-and-play tanpa aplikasi tambahan. Cocok untuk live streaming, podcast, wawancara, dan video singkat.',
    tags: ['mic', 'wireless', 'live', 'kreator', 'tiktok'],
  },
  {
    title: 'Lampu Monitor Screenbar LED Touch Control',
    brand: 'Meja Pro',
    category: 'Gadget & Setup',
    gender: 'Unisex',
    price: 389000,
    discount: 28,
    stock: 16,
    soldCount: 412,
    isFeatured: false,
    sizes: ['40 cm', '50 cm'],
    mainImg: img('1593640408182-31c70c8268f5'),
    carousel: [img('1593640408182-31c70c8268f5'), img('1587829741301-dc798b83add3')],
    description:
      'Desain optik asimetris yang menerangi area meja tanpa memantulkan silau ke layar monitor. Dilengkapi tombol sentuh kecerahan dan temperatur warna.',
    tags: ['screenbar', 'desk setup', 'lampu monitor'],
  },
  {
    title: 'Mouse Ergonomis Silent Click Tri-Mode',
    brand: 'Meja Pro',
    category: 'Gadget & Setup',
    gender: 'Unisex',
    price: 259000,
    discount: 25,
    stock: 27,
    soldCount: 604,
    isFeatured: false,
    sizes: ['Hitam', 'Abu Terang'],
    mainImg: img('1527864550417-7fd91fc51a46'),
    carousel: [img('1527864550417-7fd91fc51a46'), img('1587829741301-dc798b83add3')],
    description:
      'Klik hening ramah kafe dan kantor dengan dukungan Bluetooth 5.2, dongle 2.4GHz, dan baterai isi ulang USB-C tahan hingga 45 hari.',
    tags: ['mouse', 'wireless', 'ergonomis', 'kantor'],
  },
  {
    title: 'Gimbal Stabilizer HP 3-Axis Lipat',
    brand: 'SuaraKit',
    category: 'Gadget & Setup',
    gender: 'Unisex',
    price: 899000,
    discount: 22,
    stock: 3,
    soldCount: 289,
    isFeatured: false,
    sizes: ['Standard Kit'],
    mainImg: img('1516035069371-29a1b244cc32'),
    carousel: [img('1516035069371-29a1b244cc32'), img('1590602847861-f357a9332bbc')],
    description:
      'Rekam video mulus bebas goyang dengan fitur auto-tracking wajah, tripod mini terintegrasi, dan tombol cepat ganti orientasi vertikal/horizontal.',
    tags: ['gimbal', 'stabilizer', 'kamera', 'vlog'],
  },

  // 4. Fashion & OOTD (5)
  {
    title: 'Cardigan Rajut Oversize Ribbed Soft',
    brand: 'Aroen Studio',
    category: 'Fashion & OOTD',
    gender: 'Wanita',
    price: 219000,
    discount: 35,
    stock: 36,
    soldCount: 1084,
    isFeatured: true,
    sizes: ['All Size (Fit to XL)'],
    mainImg: img('1434389677669-e08b4cac3105'),
    carousel: [img('1434389677669-e08b4cac3105'), img('1483985988355-763728e1935b')],
    description:
      'Rajut premium adem tidak gatal dengan potongan bahu turun santai dan kancing tortoiseshell. Mudah dipadukan dengan rok plisket maupun jeans.',
    tags: ['cardigan', 'rajut', 'ootd', 'korean style'],
  },
  {
    title: 'Celana Cargo Parasut Quick-Dry Loose',
    brand: 'Urban Kode',
    category: 'Fashion & OOTD',
    gender: 'Unisex',
    price: 199000,
    discount: 30,
    stock: 41,
    soldCount: 836,
    isFeatured: false,
    sizes: ['M', 'L', 'XL'],
    mainImg: img('1542272604-787c3835535d'),
    carousel: [img('1542272604-787c3835535d'), img('1503342217505-b0a15ec3261c')],
    description:
      'Bahan nilon parasut ringan anti-kusut dengan tali serut di pinggang dan pergelangan kaki. Cocok untuk outfit streetwear maupun traveling.',
    tags: ['cargo', 'parasut', 'celana', 'streetwear'],
  },
  {
    title: 'Tas Tote Kanvas Tebal Resleting Muat Laptop',
    brand: 'Aroen Studio',
    category: 'Fashion & OOTD',
    gender: 'Unisex',
    price: 139000,
    discount: 40,
    stock: 48,
    soldCount: 1310,
    isFeatured: true,
    sizes: ['Ivory', 'Hitam', 'Olive'],
    mainImg: img('1597484661643-2f5fef640dd1'),
    carousel: [img('1597484661643-2f5fef640dd1'), img('1584917865442-de89df76afd3')],
    description:
      'Kanvas 14oz kokoh dengan saku laptop empuk 14 inci, slot botol minum di dalam, dan resleting penuh agar barang tetap aman.',
    tags: ['totebag', 'kanvas', 'kuliah', 'flash'],
  },
  {
    title: 'Pashmina Silk Matte Premium 180x75',
    brand: 'Nara Modest',
    category: 'Fashion & OOTD',
    gender: 'Wanita',
    price: 79000,
    discount: 25,
    stock: 75,
    soldCount: 2140,
    isFeatured: false,
    sizes: ['Mocca', 'Dusty Pink', 'Hitam'],
    mainImg: img('1483985988355-763728e1935b'),
    carousel: [img('1483985988355-763728e1935b'), img('1434389677669-e08b4cac3105')],
    description:
      'Tekstur kilau lembut mewah namun tetap mudah dibentuk dan tidak licin di kepala. Jahit tepi rapi untuk tampilan harian maupun kondangan.',
    tags: ['hijab', 'pashmina', 'silk', 'ootd'],
  },
  {
    title: 'Sandal Platform Cloud EVA Anti-Slip',
    brand: 'Pijakan Co',
    category: 'Fashion & OOTD',
    gender: 'Unisex',
    price: 129000,
    discount: 35,
    stock: 34,
    soldCount: 1495,
    isFeatured: false,
    sizes: ['36-37', '38-39', '40-41', '42-43'],
    mainImg: img('1543163521-1bf539c55dd2'),
    carousel: [img('1543163521-1bf539c55dd2'), img('1549298916-b41d501d3772')],
    description:
      'Sol tebal 4cm super empuk berbahan EVA ringan tahan air yang nyaman dipakai jalan jauh atau di dalam rumah sepanjang hari.',
    tags: ['sandal', 'cloud', 'eva', 'empuk'],
  },

  // 5. Dapur & Camilan (5)
  {
    title: 'Air Fryer Mini Digital Low-Watt 3,5L',
    brand: 'Dapur Klik',
    category: 'Dapur & Camilan',
    gender: 'Unisex',
    price: 549000,
    discount: 32,
    stock: 14,
    soldCount: 468,
    isFeatured: true,
    sizes: ['3,5 Liter'],
    mainImg: img('1556911220-bff31c812dba'),
    carousel: [img('1556911220-bff31c812dba'), img('1556909114-f6e7ad7d3136')],
    description:
      'Daya hemat 650W ramah listrik rumah dengan panel sentuh 8 menu otomatis. Goreng renyah tanpa minyak berlebih dan keranjang anti lengket mudah dicuci.',
    tags: ['air fryer', 'dapur', 'low watt', 'masak'],
  },
  {
    title: 'Blender Jus Portable Wireless USB-C',
    brand: 'Dapur Klik',
    category: 'Dapur & Camilan',
    gender: 'Unisex',
    price: 165000,
    discount: 38,
    stock: 31,
    soldCount: 924,
    isFeatured: false,
    sizes: ['380 ml'],
    mainImg: img('1570197788417-0e82375c9371'),
    carousel: [img('1570197788417-0e82375c9371'), img('1556911220-bff31c812dba')],
    description:
      'Enam mata pisau stainless kuat menghancurkan es batu kecil untuk smoothie sehat di kantor atau gym. Sekali cas cukup hingga 12 kali blend.',
    tags: ['blender', 'portable', 'jus', 'sehat'],
  },
  {
    title: 'Kotak Bekal Bento Stainless Anti-Tumpah',
    brand: 'Aroen Home',
    category: 'Dapur & Camilan',
    gender: 'Unisex',
    price: 149000,
    discount: 20,
    stock: 28,
    soldCount: 537,
    isFeatured: false,
    sizes: ['850 ml', '1200 ml'],
    mainImg: img('1546069901-ba9599a7e63c'),
    carousel: [img('1546069901-ba9599a7e63c'), img('1556911220-bff31c812dba')],
    description:
      'Sekat rapi dengan seal silikon kedap udara, dilengkapi sendok sumpit dalam tutupnya. Aman menyimpan lauk berkuah tanpa rembes di tas.',
    tags: ['bento', 'bekal', 'stainless'],
  },
  {
    title: 'Matcha Latte Ceremonial Tin Uji 100g',
    brand: 'Daun Pagi',
    category: 'Dapur & Camilan',
    gender: 'Unisex',
    price: 175000,
    discount: 18,
    stock: 22,
    soldCount: 791,
    isFeatured: false,
    sizes: ['50 g', '100 g'],
    mainImg: img('1515823064-d6e0c04616a7'),
    carousel: [img('1515823064-d6e0c04616a7'), img('1544787219-7f47ccb76574')],
    description:
      'Bubuk matcha hijau cerah beraroma umami lembut tanpa pahit tajam. Praktis diseduh dingin dengan susu oat maupun panas klasik.',
    tags: ['matcha', 'minuman', 'viral', 'teh'],
  },
  {
    title: 'Keripik Pisang Lumer Matcha & Cokelat 250g',
    brand: 'Rasa Lokal',
    category: 'Dapur & Camilan',
    gender: 'Unisex',
    price: 55000,
    discount: 25,
    stock: 80,
    soldCount: 1940,
    isFeatured: false,
    sizes: ['Cokelat', 'Matcha', 'Tiramisu'],
    mainImg: img('1599490659213-e2b9527bd087'),
    carousel: [img('1599490659213-e2b9527bd087'), img('1515823064-d6e0c04616a7')],
    description:
      'Irisan pisang kepok renyah dibalut lelehan cokelat tebal melimpah dalam pouch ziplock kedap udara. Favorit teman nonton dan kerja.',
    tags: ['camilan', 'snack', 'keripik', 'cokelat'],
  },

  // 6. Hobi & Aktif (5)
  {
    title: 'Kamera Instan Retro Mini + Bonus 10 Film',
    brand: 'Jepret Lab',
    category: 'Hobi & Aktif',
    gender: 'Unisex',
    price: 1150000,
    discount: 18,
    stock: 9,
    soldCount: 214,
    isFeatured: true,
    sizes: ['Lilac', 'Putih', 'Mint'],
    mainImg: img('1526170375885-4d8ecf77b99f'),
    carousel: [img('1526170375885-4d8ecf77b99f'), img('1516035069371-29a1b244cc32')],
    description:
      'Cetak foto kenangan seketika dalam ukuran kartu dengan eksposur otomatis dan cermin selfie di samping lensa.',
    tags: ['kamera', 'instan', 'retro', 'kado'],
  },
  {
    title: 'Skipping Rope Digital Counter Beban',
    brand: 'Gerak Harian',
    category: 'Hobi & Aktif',
    gender: 'Unisex',
    price: 115000,
    discount: 30,
    stock: 42,
    soldCount: 643,
    isFeatured: false,
    sizes: ['Hitam', 'Biru'],
    mainImg: img('1517836357463-d25dfeac3438'),
    carousel: [img('1517836357463-d25dfeac3438'), img('1583454110551-21f2fa2afe61')],
    description:
      'Tali lompat cardio berlayar penghitung putaran dan estimasi kalori. Termasuk bola tanpa tali untuk latihan nyaman di dalam kamar.',
    tags: ['skipping', 'kardio', 'olahraga', 'rumah'],
  },
  {
    title: 'Raket Padel Carbon Fiber Lightweight',
    brand: 'Gerak Harian',
    category: 'Hobi & Aktif',
    gender: 'Unisex',
    price: 1390000,
    discount: 20,
    stock: 7,
    soldCount: 96,
    isFeatured: false,
    sizes: ['360 g'],
    mainImg: img('1554068865-24cecd4e34b8'),
    carousel: [img('1554068865-24cecd4e34b8'), img('1517836357463-d25dfeac3438')],
    description:
      'Konstruksi permukaan karbon seimbang antara kontrol dan power untuk pemain pemula hingga menengah, lengkap dengan tas pelindung.',
    tags: ['padel', 'raket', 'olahraga'],
  },
  {
    title: 'Matras Piknik Lipat Waterproof 200x200',
    brand: 'Luar Ruang',
    category: 'Hobi & Aktif',
    gender: 'Unisex',
    price: 169000,
    discount: 25,
    stock: 23,
    soldCount: 382,
    isFeatured: false,
    sizes: ['Motif Kotak', 'Polos Sage'],
    mainImg: img('1529333166437-7750a6dd5a70'),
    carousel: [img('1529333166437-7750a6dd5a70'), img('1501785888041-af3ef285b470')],
    description:
      'Alas piknik motif estetik berlapis bawah tahan lembap, mudah dilipat menjadi tas tenteng ringkas untuk akhir pekan di taman atau pantai.',
    tags: ['piknik', 'matras', 'camping', 'estetik'],
  },
  {
    title: 'Tas Slempang Crossbody Anti-Air Ringkas',
    brand: 'Luar Ruang',
    category: 'Hobi & Aktif',
    gender: 'Unisex',
    price: 189000,
    discount: 28,
    stock: 30,
    soldCount: 579,
    isFeatured: false,
    sizes: ['Hitam', 'Olive', 'Navy'],
    mainImg: img('1553062407-98eeb64c6a62'),
    carousel: [img('1553062407-98eeb64c6a62'), img('1597484661643-2f5fef640dd1')],
    description:
      'Sling bag ringan berbahan nilon tahan percikan air dengan 5 kompartemen terorganisir untuk HP, dompet, power bank, dan kunci.',
    tags: ['slingbag', 'tas', 'sepeda', 'travel'],
  },
];

const COUPONS = [
  {
    code: 'LIVE30',
    title: 'Voucher Live Shopping 30%',
    description: 'Potongan 30% maks. Rp 120.000 untuk transaksi minimal Rp 150.000.',
    discountType: 'percent',
    discountValue: 30,
    maxDiscount: 120000,
    minPurchase: 150000,
    usageLimit: 500,
    usedCount: 142,
    expiresAt: new Date(Date.now() + 60 * 86400000),
    isActive: true,
  },
  {
    code: 'FLASH20',
    title: 'Diskon Kilat Rp 20.000',
    description: 'Potongan langsung Rp 20.000 untuk semua produk minimal Rp 100.000.',
    discountType: 'fixed',
    discountValue: 20000,
    maxDiscount: 20000,
    minPurchase: 100000,
    usageLimit: 800,
    usedCount: 286,
    expiresAt: new Date(Date.now() + 30 * 86400000),
    isActive: true,
  },
  {
    code: 'PAYDAY50',
    title: 'Cashback Gajian Rp 50.000',
    description: 'Hemat Rp 50.000 khusus pembelanjaan minimal Rp 300.000.',
    discountType: 'fixed',
    discountValue: 50000,
    maxDiscount: 50000,
    minPurchase: 300000,
    usageLimit: 400,
    usedCount: 95,
    expiresAt: new Date(Date.now() + 45 * 86400000),
    isActive: true,
  },
  {
    code: 'AROEN15',
    title: 'Ekstra Diskon 15% Kurasi',
    description: 'Potongan 15% hingga Rp 100.000 untuk kategori Skincare & Living.',
    discountType: 'percent',
    discountValue: 15,
    maxDiscount: 100000,
    minPurchase: 120000,
    usageLimit: 600,
    usedCount: 74,
    expiresAt: new Date(Date.now() + 90 * 86400000),
    isActive: true,
  },
];

async function runSeed() {
  const shouldReset = process.argv.includes('--reset');
  await connectDB();

  if (shouldReset) {
    await Promise.all([
      User.deleteMany({}),
      Admin.deleteMany({}),
      Product.deleteMany({}),
      Orders.deleteMany({}),
      Review.deleteMany({}),
      Coupon.deleteMany({}),
      Wishlist.deleteMany({}),
      Cart.deleteMany({}),
    ]);
    console.log('[SEED] Database dibersihkan (--reset).');
  }

  const existingAdminCfg = await Admin.findOne();
  if (!existingAdminCfg) {
    await Admin.create({
      banner: BANNERS[0].imageUrl,
      categories: CATEGORY_META.map((c) => c.name),
      banners: BANNERS,
      categoryMeta: CATEGORY_META,
      storeSettings: {
        storeName: 'KarsaMart',
        tagline: 'Belanja Seru, Harga Juara',
        flatShippingFee: 12000,
        freeShippingThreshold: 150000,
        supportEmail: 'bantuan@karsamart.id',
        supportPhone: '+62 21 5088 2026',
      },
    });
    console.log('[SEED] Pengaturan toko, banner & kategori baru dibuat.');
  }

  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@karsamart.id').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'AdminKarsa2026';
  const userEmail = (process.env.SEED_USER_EMAIL || 'sari@karsamart.id').toLowerCase();
  const userPassword = process.env.SEED_USER_PASSWORD || 'BelanjaAman2026';

  let adminUser = await User.findOne({ email: adminEmail });
  if (!adminUser) {
    adminUser = await User.create({
      username: process.env.SEED_ADMIN_NAME || 'Pengelola KarsaMart',
      email: adminEmail,
      password: await bcrypt.hash(adminPassword, 12),
      usertype: 'admin',
      phone: '081200000001',
    });
  }

  let customerUser = await User.findOne({ email: userEmail });
  if (!customerUser) {
    customerUser = await User.create({
      username: process.env.SEED_USER_NAME || 'Dina Pratiwi',
      email: userEmail,
      password: await bcrypt.hash(userPassword, 12),
      usertype: 'customer',
      phone: '081290887766',
      defaultAddress: {
        recipientName: 'Dina Pratiwi',
        mobile: '081290887766',
        address: 'Jl. Senopati No. 54, Kebayoran Baru',
        city: 'Jakarta Selatan',
        province: 'DKI Jakarta',
        pincode: '12190',
      },
    });
  }

  let secondUser = await User.findOne({ email: 'raka@karsamart.id' });
  if (!secondUser) {
    secondUser = await User.create({
      username: 'Raka Pratama',
      email: 'raka@karsamart.id',
      password: await bcrypt.hash('RakaBelanja2026', 12),
      usertype: 'customer',
      phone: '081355667788',
      defaultAddress: {
        recipientName: 'Raka Pratama',
        mobile: '081355667788',
        address: 'Jl. Braga No. 89, Sumur Bandung',
        city: 'Bandung',
        province: 'Jawa Barat',
        pincode: '40111',
      },
    });
  }

  let productDocs = [];
  const productCount = await Product.countDocuments();
  if (productCount === 0) {
    productDocs = await Product.insertMany(PRODUCTS);
    console.log(`[SEED] ${productDocs.length} produk tren baru ditambahkan.`);
  } else {
    productDocs = await Product.find();
    console.log(`[SEED] Melewati produk (sudah ada ${productCount} produk).`);
  }

  for (const coupon of COUPONS) {
    await Coupon.updateOne({ code: coupon.code }, { $setOnInsert: coupon }, { upsert: true });
  }
  console.log(`[SEED] ${COUPONS.length} kupon promo siap digunakan.`);

  const existingOrders = await Orders.countDocuments();
  if (existingOrders === 0 && productDocs.length >= 15) {
    const sampleSpecs = [
      { prodIdx: 0, user: customerUser, qty: 2, status: 'delivered', pay: 'QRIS', daysAgo: 9 },
      { prodIdx: 5, user: customerUser, qty: 1, status: 'in-transit', pay: 'E-Wallet', daysAgo: 2 },
      { prodIdx: 10, user: secondUser, qty: 1, status: 'delivered', pay: 'Transfer Bank (VA)', daysAgo: 7 },
      { prodIdx: 15, user: customerUser, qty: 1, status: 'delivered', pay: 'QRIS', daysAgo: 5 },
      { prodIdx: 11, user: secondUser, qty: 1, status: 'order placed', pay: 'COD', daysAgo: 1 },
      { prodIdx: 20, user: secondUser, qty: 1, status: 'delivered', pay: 'Transfer Bank (VA)', daysAgo: 11 },
      { prodIdx: 23, user: customerUser, qty: 2, status: 'delivered', pay: 'E-Wallet', daysAgo: 4 },
      { prodIdx: 2, user: customerUser, qty: 2, status: 'in-transit', pay: 'QRIS', daysAgo: 2 },
      { prodIdx: 7, user: secondUser, qty: 1, status: 'delivered', pay: 'QRIS', daysAgo: 6 },
      { prodIdx: 24, user: secondUser, qty: 3, status: 'cancelled', pay: 'COD', daysAgo: 3 },
    ];

    for (const s of sampleSpecs) {
      const p = productDocs[s.prodIdx];
      if (!p) continue;
      const orderTime = new Date(Date.now() - s.daysAgo * 86400000);
      const unitFinal = calcDiscountedUnitPrice(p.price, p.discount);
      const subtotal = unitFinal * s.qty;
      const shipping = subtotal >= 150000 ? 0 : 12000;
      const total = subtotal + shipping;
      const order = await Orders.create({
        userId: String(s.user._id),
        name: s.user.username,
        email: s.user.email,
        mobile: s.user.phone || '081290887766',
        address: s.user.defaultAddress?.address || 'Jl. Sudirman No. 12, Jakarta',
        pincode: s.user.defaultAddress?.pincode || '12190',
        title: p.title,
        description: p.description,
        mainImg: p.mainImg,
        size: p.sizes[0] || 'All Size',
        quantity: s.qty,
        price: unitFinal,
        discount: p.discount,
        paymentMethod: s.pay,
        orderDate: formatIsoDate(orderTime),
        deliveryDate: addDaysIso(3, orderTime),
        orderStatus: s.status,
        orderCode: generateOrderCode(),
        productId: p._id,
        category: p.category,
        originalPrice: p.price,
        shippingFee: shipping,
        totalAmount: total,
        paymentStatus: s.status === 'cancelled' ? 'refunded' : s.status === 'delivered' ? 'paid' : 'unpaid',
        trackingNumber: s.status === 'in-transit' || s.status === 'delivered' ? generateTrackingNumber() : '',
        restocked: s.status === 'cancelled',
        statusHistory: [
          { status: 'order placed', note: 'Pesanan berhasil dibuat.', updatedAt: orderTime },
          ...(s.status !== 'order placed'
            ? [{ status: s.status, note: `Status diperbarui menjadi ${s.status}.`, updatedAt: new Date(orderTime.getTime() + 86400000) }]
            : []),
        ],
        createdAt: orderTime,
        updatedAt: orderTime,
      });

      if (s.status === 'delivered') {
        await Review.updateOne(
          { productId: p._id, userId: String(s.user._id) },
          {
            $setOnInsert: {
              userName: s.user.username,
              orderId: order._id,
              rating: 5,
              comment:
                s.prodIdx === 0
                  ? 'Sunscreen-nya beneran ringan tanpa whitecast, langsung checkout lagi pas flash sale!'
                  : 'Barang ori, pengemasan tebal aman, pengiriman super cepat. Recommended banget!',
              verifiedPurchase: true,
            },
          },
          { upsert: true }
        );
      }
    }

    const reviewAgg = await Review.aggregate([
      { $group: { _id: '$productId', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    for (const r of reviewAgg) {
      await Product.updateOne(
        { _id: r._id },
        { ratingAvg: Number(r.avg.toFixed(1)), reviewCount: r.count }
      );
    }

    await Product.updateMany({ reviewCount: 0 }, [
      {
        $set: {
          ratingAvg: { $round: [{ $add: [4.6, { $multiply: [{ $mod: ['$soldCount', 4] }, 0.1] }] }, 1] },
        },
      },
    ]);

    console.log(`[SEED] ${sampleSpecs.length} pesanan awal & ulasan ditambahkan.`);
  }

  await disconnectDB();
  console.log('[SEED] Selesai!');
}

runSeed().catch(async (err) => {
  console.error('[SEED] Error:', err);
  await disconnectDB();
  process.exit(1);
});
