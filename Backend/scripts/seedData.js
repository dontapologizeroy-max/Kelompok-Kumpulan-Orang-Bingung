require("dotenv").config();

const bcrypt = require("bcrypt");
const {
  Computer,
  ComputerType,
  Customer,
  Package,
  Role,
  User,
  sequelize
} = require("../src/models");

const DEFAULT_ROLES = [
  { name: "ADMIN", description: "Administrator sistem" },
  { name: "OPERATOR", description: "Operator dan kasir" },
  { name: "TEKNISI", description: "Teknisi komputer" },
  { name: "OWNER", description: "Pemilik usaha" }
];

const DEFAULT_TYPES = [
  {
    name: "REGULER",
    description: "Area standar untuk browsing, tugas, dan game ringan"
  },
  {
    name: "VIP",
    description: "Area gaming spesifikasi menengah ke atas dengan kenyamanan ekstra"
  },
  {
    name: "VVIP",
    description: "Ruangan privat dengan spesifikasi flagship dan kursi premium"
  }
];

async function seedData() {
  await sequelize.authenticate();

  for (const role of DEFAULT_ROLES) {
    await Role.findOrCreate({
      where: { name: role.name },
      defaults: { ...role, createdAt: new Date() }
    });
  }

  const typeMap = {};
  for (const typeItem of DEFAULT_TYPES) {
    const [record] = await ComputerType.findOrCreate({
      where: { name: typeItem.name },
      defaults: { ...typeItem, createdAt: new Date() }
    });
    typeMap[typeItem.name] = record;
  }

  const adminRole = await Role.findOne({ where: { name: "ADMIN" } });
  const existingAdminCount = await User.count({ where: { roleId: adminRole.id } });
  if (existingAdminCount === 0 && process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD) {
    await User.create({
      roleId: adminRole.id,
      username: process.env.ADMIN_USERNAME.trim(),
      passwordHash: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12),
      fullName: (process.env.ADMIN_FULL_NAME || "Administrator").trim(),
      status: "AKTIF",
      createdAt: new Date(),
      updatedAt: new Date()
    });
    console.log(`Seeded admin account "${process.env.ADMIN_USERNAME.trim()}".`);
  }

  if ((await Computer.count()) === 0) {
    const now = new Date();
    const computers = [
      { typeId: typeMap.REGULER.id, code: "REG-01", specifications: "Intel Core i3-12100F | 16GB RAM | GTX 1650 | 24\" 100Hz", status: "TERSEDIA" },
      { typeId: typeMap.REGULER.id, code: "REG-02", specifications: "Intel Core i3-12100F | 16GB RAM | GTX 1650 | 24\" 100Hz", status: "TERSEDIA" },
      { typeId: typeMap.REGULER.id, code: "REG-03", specifications: "Intel Core i3-12100F | 16GB RAM | GTX 1650 | 24\" 100Hz", status: "TERSEDIA" },
      { typeId: typeMap.REGULER.id, code: "REG-04", specifications: "Intel Core i3-12100F | 16GB RAM | GTX 1650 | 24\" 100Hz", status: "TERSEDIA" },
      { typeId: typeMap.VIP.id, code: "VIP-01", specifications: "Intel Core i5-13400F | 32GB RAM | RTX 3060 | 27\" 165Hz", status: "TERSEDIA" },
      { typeId: typeMap.VIP.id, code: "VIP-02", specifications: "Intel Core i5-13400F | 32GB RAM | RTX 3060 | 27\" 165Hz", status: "TERSEDIA" },
      { typeId: typeMap.VIP.id, code: "VIP-03", specifications: "Intel Core i5-13400F | 32GB RAM | RTX 3060 | 27\" 165Hz", status: "TERSEDIA" },
      { typeId: typeMap.VVIP.id, code: "VVIP-01", specifications: "Ryzen 7 7800X3D | 32GB DDR5 | RTX 4070 Super | 27\" 240Hz OLED", status: "TERSEDIA" },
      { typeId: typeMap.VVIP.id, code: "VVIP-02", specifications: "Ryzen 7 7800X3D | 32GB DDR5 | RTX 4070 Super | 27\" 240Hz OLED", status: "TERSEDIA" }
    ];
    await Computer.bulkCreate(computers.map((item) => ({ ...item, createdAt: now, updatedAt: now })));
    console.log("Seeded default REGULER, VIP, and VVIP computers.");
  }

  if ((await Package.count()) === 0) {
    const now = new Date();
    const packages = [
      { typeId: typeMap.REGULER.id, name: "Reguler 1 Jam", tariffType: "PAKET", durationMinutes: 60, price: 6000, status: "AKTIF", description: "Paket standar 1 jam area Reguler" },
      { typeId: typeMap.REGULER.id, name: "Reguler 3 Jam", tariffType: "PAKET", durationMinutes: 180, price: 15000, status: "AKTIF", description: "Hemat 3 jam area Reguler" },
      { typeId: typeMap.REGULER.id, name: "Reguler Paket Malam", tariffType: "PAKET_MALAM", durationMinutes: 360, price: 25000, status: "AKTIF", description: "Paket malam 6 jam area Reguler" },
      { typeId: typeMap.VIP.id, name: "VIP 1 Jam", tariffType: "PAKET", durationMinutes: 60, price: 10000, status: "AKTIF", description: "Paket gaming 1 jam area VIP" },
      { typeId: typeMap.VIP.id, name: "VIP 3 Jam", tariffType: "PAKET", durationMinutes: 180, price: 27000, status: "AKTIF", description: "Hemat 3 jam area VIP" },
      { typeId: typeMap.VIP.id, name: "VIP Paket Malam", tariffType: "PAKET_MALAM", durationMinutes: 360, price: 45000, status: "AKTIF", description: "Paket malam 6 jam area VIP" },
      { typeId: typeMap.VVIP.id, name: "VVIP 1 Jam", tariffType: "PAKET", durationMinutes: 60, price: 18000, status: "AKTIF", description: "Paket privat 1 jam ruangan VVIP" },
      { typeId: typeMap.VVIP.id, name: "VVIP 3 Jam", tariffType: "PAKET", durationMinutes: 180, price: 48000, status: "AKTIF", description: "Hemat 3 jam ruangan VVIP" },
      { typeId: typeMap.VVIP.id, name: "VVIP Paket Malam", tariffType: "PAKET_MALAM", durationMinutes: 360, price: 80000, status: "AKTIF", description: "Paket malam 6 jam ruangan VVIP" }
    ];
    await Package.bulkCreate(packages.map((item) => ({ ...item, createdAt: now, updatedAt: now })));
    console.log("Seeded default packages for REGULER, VIP, and VVIP.");
  }

  if ((await Customer.count()) === 0) {
    const now = new Date();
    await Customer.bulkCreate([
      { name: "Andi Pratama", phone: "081234567890", memberCode: "MBR-001", isMember: true, createdAt: now, updatedAt: now },
      { name: "Budi Santoso", phone: "081298765432", memberCode: "MBR-002", isMember: true, createdAt: now, updatedAt: now },
      { name: "Tamu Walk-In", phone: null, memberCode: null, isMember: false, createdAt: now, updatedAt: now }
    ]);
    console.log("Seeded default customers.");
  }

  console.log("Database seed completed successfully.");
}

seedData()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
