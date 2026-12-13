import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

export async function seedDatabase() {
  const staffCount = await prisma.staff.count();
  if (staffCount > 0) {
    console.log("Database sudah terisi data awal, melewati proses seeding.");
    return;
  }

  const adminPassword = await bcrypt.hash("admin123", 10);
  const kitchenPassword = await bcrypt.hash("dapur123", 10);

  const admin = await prisma.staff.create({
    data: {
      username: "admin",
      password: adminPassword,
      nama_staff: "Rangga Satria",
    },
  });

  const siti = await prisma.staff.create({
    data: {
      username: "dapur1",
      password: kitchenPassword,
      nama_staff: "Siti Aminah",
    },
  });

  const gofood = await prisma.platformMitra.create({
    data: { nama_platform: "GoFood", fee_komisi: 20 },
  });
  const grabfood = await prisma.platformMitra.create({
    data: { nama_platform: "GrabFood", fee_komisi: 20 },
  });
  const shopeefood = await prisma.platformMitra.create({
    data: { nama_platform: "ShopeeFood", fee_komisi: 22 },
  });

  const menus = await Promise.all([
    prisma.menu.create({
      data: {
        nama_menu: "Rice Bowl Ayam Sambal Matah",
        deskripsi:
          "Nasi hangat dengan ayam fillet crispy bertopping sambal matah Bali segar dan telur mata sapi.",
        harga: 28000,
        status_ketersediaan: "Tersedia",
        kategori: "Rice Bowl",
        gambar_url: "/images/menu/rice-bowl-matah.jpg",
      },
    }),
    prisma.menu.create({
      data: {
        nama_menu: "Beef Teriyaki Bowl",
        deskripsi:
          "Irisan daging sapi US shortplate tumis saus teriyaki autentik dengan wijen sangrai dan salad kol.",
        harga: 36000,
        status_ketersediaan: "Tersedia",
        kategori: "Rice Bowl",
        gambar_url: "/images/menu/beef-teriyaki.jpg",
      },
    }),
    prisma.menu.create({
      data: {
        nama_menu: "Mie Goreng Spesial",
        deskripsi:
          "Mie kuning goreng wok-hei dengan ayam suwir, bakso sapi, sawi hijau, acar, dan kerupuk.",
        harga: 25000,
        status_ketersediaan: "Tersedia",
        kategori: "Mie & Wok",
        gambar_url: "/images/menu/mie-goreng.jpg",
      },
    }),
    prisma.menu.create({
      data: {
        nama_menu: "Es Kopi Susu Gula Aren",
        deskripsi:
          "Double shot espresso Arabika house blend dipadukan susu segar creamy dan gula aren murni.",
        harga: 18000,
        status_ketersediaan: "Tersedia",
        kategori: "Minuman",
        gambar_url: "/images/menu/es-kopi-aren.jpg",
      },
    }),
    prisma.menu.create({
      data: {
        nama_menu: "Dimsum Mentai",
        deskripsi:
          "6 pcs dimsum ayam udang kukus lembut disiram saus mentai torched dan taburan nori.",
        harga: 26000,
        status_ketersediaan: "Tersedia",
        kategori: "Snack",
        gambar_url: "/images/menu/dimsum-mentai.jpg",
      },
    }),
    prisma.menu.create({
      data: {
        nama_menu: "Chicken Katsu Curry Rice",
        deskripsi:
          "Ayam katsu renyah panko disajikan dengan kuah kari Jepang gurih, kentang, dan wortel.",
        harga: 34000,
        status_ketersediaan: "Tersedia",
        kategori: "Rice Bowl",
        gambar_url: "/images/menu/katsu-curry.jpg",
      },
    }),
    prisma.menu.create({
      data: {
        nama_menu: "Matcha Latte Iced",
        deskripsi:
          "Pure Uji matcha Jepang dikocok dengan susu oat/fresh milk dingin yang menyegarkan.",
        harga: 22000,
        status_ketersediaan: "Habis",
        kategori: "Minuman",
        gambar_url: "/images/menu/matcha-latte.jpg",
      },
    }),
    prisma.menu.create({
      data: {
        nama_menu: "Tahu Crispy Lada Garam",
        deskripsi:
          "Potongan tahu sutra goreng tepung renyah ditumis cabai rawit, bawang putih, dan daun bawang.",
        harga: 16000,
        status_ketersediaan: "Tersedia",
        kategori: "Snack",
        gambar_url: "/images/menu/tahu-crispy.jpg",
      },
    }),
  ]);

  const [matah, teriyaki, mie, kopi, dimsum, katsu, , tahu] = menus;

  const now = new Date();
  const minsAgo = (m) => new Date(now.getTime() - m * 60 * 1000);
  const daysAgo = (d, hour = 13) => {
    const dt = new Date(now);
    dt.setDate(dt.getDate() - d);
    dt.setHours(hour, 25, 0, 0);
    return dt;
  };

  const ordersData = [
    // 1. Menunggu (GoFood)
    {
      id_pesanan: "GF-1001",
      id_staff: null,
      id_platform: gofood.id_platform,
      waktu_pesanan: minsAgo(4),
      status_pesanan: "Menunggu",
      items: [
        {
          id_menu: matah.id_menu,
          qty: 2,
          harga: matah.harga,
          catatan_khusus: "Pedas sedang, sambal dipisah",
        },
        {
          id_menu: kopi.id_menu,
          qty: 2,
          harga: kopi.harga,
          catatan_khusus: "Less sugar, es terpisah",
        },
      ],
    },
    // 2. Menunggu (ShopeeFood)
    {
      id_pesanan: "SPF-1002",
      id_staff: null,
      id_platform: shopeefood.id_platform,
      waktu_pesanan: minsAgo(2),
      status_pesanan: "Menunggu",
      items: [
        {
          id_menu: mie.id_menu,
          qty: 1,
          harga: mie.harga,
          catatan_khusus: "Tanpa daun bawang, ekstra acar",
        },
        {
          id_menu: dimsum.id_menu,
          qty: 1,
          harga: dimsum.harga,
          catatan_khusus: "Saus mentai agak banyak",
        },
      ],
    },
    // 3. Sedang Disiapkan (GrabFood)
    {
      id_pesanan: "GRB-1003",
      id_staff: admin.id_staff,
      id_platform: grabfood.id_platform,
      waktu_pesanan: minsAgo(11),
      status_pesanan: "Sedang Disiapkan",
      items: [
        {
          id_menu: teriyaki.id_menu,
          qty: 2,
          harga: teriyaki.harga,
          catatan_khusus: "Daging matang sempurna",
        },
        {
          id_menu: tahu.id_menu,
          qty: 1,
          harga: tahu.harga,
          catatan_khusus: "Cabai dipisah",
        },
      ],
    },
    // 4. Sedang Disiapkan (GoFood)
    {
      id_pesanan: "GF-1004",
      id_staff: siti.id_staff,
      id_platform: gofood.id_platform,
      waktu_pesanan: minsAgo(9),
      status_pesanan: "Sedang Disiapkan",
      items: [
        {
          id_menu: katsu.id_menu,
          qty: 1,
          harga: katsu.harga,
          catatan_khusus: "Kuah kari dipisah di cup",
        },
        {
          id_menu: kopi.id_menu,
          qty: 1,
          harga: kopi.harga,
          catatan_khusus: null,
        },
      ],
    },
    // 5. Siap Pick-up (ShopeeFood)
    {
      id_pesanan: "SPF-1005",
      id_staff: admin.id_staff,
      id_platform: shopeefood.id_platform,
      waktu_pesanan: minsAgo(18),
      status_pesanan: "Siap Pick-up",
      items: [
        {
          id_menu: dimsum.id_menu,
          qty: 2,
          harga: dimsum.harga,
          catatan_khusus: "Tambah chili oil",
        },
        {
          id_menu: matah.id_menu,
          qty: 1,
          harga: matah.harga,
          catatan_khusus: null,
        },
      ],
    },
    // 6. Siap Pick-up (GrabFood)
    {
      id_pesanan: "GRB-1006",
      id_staff: admin.id_staff,
      id_platform: grabfood.id_platform,
      waktu_pesanan: minsAgo(15),
      status_pesanan: "Siap Pick-up",
      items: [
        {
          id_menu: mie.id_menu,
          qty: 2,
          harga: mie.harga,
          catatan_khusus: "Level pedas 2",
        },
      ],
    },
    // 7. Selesai (Hari ini - GoFood)
    {
      id_pesanan: "GF-0998",
      id_staff: admin.id_staff,
      id_platform: gofood.id_platform,
      waktu_pesanan: minsAgo(48),
      status_pesanan: "Selesai",
      items: [
        {
          id_menu: matah.id_menu,
          qty: 2,
          harga: matah.harga,
          catatan_khusus: null,
        },
        {
          id_menu: kopi.id_menu,
          qty: 2,
          harga: kopi.harga,
          catatan_khusus: "Normal ice",
        },
      ],
    },
    // 8. Selesai (Hari ini - GrabFood)
    {
      id_pesanan: "GRB-0997",
      id_staff: siti.id_staff,
      id_platform: grabfood.id_platform,
      waktu_pesanan: minsAgo(95),
      status_pesanan: "Selesai",
      items: [
        {
          id_menu: teriyaki.id_menu,
          qty: 1,
          harga: teriyaki.harga,
          catatan_khusus: null,
        },
        {
          id_menu: dimsum.id_menu,
          qty: 1,
          harga: dimsum.harga,
          catatan_khusus: null,
        },
      ],
    },
    // 9. Selesai (2 hari lalu - ShopeeFood)
    {
      id_pesanan: "SPF-0991",
      id_staff: admin.id_staff,
      id_platform: shopeefood.id_platform,
      waktu_pesanan: daysAgo(2, 12),
      status_pesanan: "Selesai",
      items: [
        {
          id_menu: katsu.id_menu,
          qty: 2,
          harga: katsu.harga,
          catatan_khusus: "Ekstra sambal",
        },
        {
          id_menu: tahu.id_menu,
          qty: 2,
          harga: tahu.harga,
          catatan_khusus: null,
        },
      ],
    },
    // 10. Selesai (5 hari lalu - GoFood)
    {
      id_pesanan: "GF-0985",
      id_staff: admin.id_staff,
      id_platform: gofood.id_platform,
      waktu_pesanan: daysAgo(5, 19),
      status_pesanan: "Selesai",
      items: [
        {
          id_menu: teriyaki.id_menu,
          qty: 2,
          harga: teriyaki.harga,
          catatan_khusus: null,
        },
        {
          id_menu: mie.id_menu,
          qty: 1,
          harga: mie.harga,
          catatan_khusus: "Tanpa seledri",
        },
        {
          id_menu: kopi.id_menu,
          qty: 3,
          harga: kopi.harga,
          catatan_khusus: null,
        },
      ],
    },
  ];

  for (const order of ordersData) {
    const total_pembayaran = order.items.reduce(
      (sum, item) => sum + item.qty * item.harga,
      0
    );

    await prisma.pesanan.create({
      data: {
        id_pesanan: order.id_pesanan,
        id_staff: order.id_staff,
        id_platform: order.id_platform,
        waktu_pesanan: order.waktu_pesanan,
        status_pesanan: order.status_pesanan,
        total_pembayaran,
        detail_pesanan: {
          create: order.items.map((item) => ({
            id_menu: item.id_menu,
            qty: item.qty,
            subtotal: item.qty * item.harga,
            catatan_khusus: item.catatan_khusus,
          })),
        },
      },
    });
  }

  console.log("Seeding SODAPOS berhasil: 2 staff, 3 platform_mitra, 8 menu, 10 pesanan.");
}

const isDirectRun =
  typeof process !== "undefined" &&
  process.argv[1] &&
  process.argv[1].endsWith("seed.mjs");

if (isDirectRun) {
  seedDatabase()
    .catch((e) => {
      console.error("Gagal seeding:", e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}

