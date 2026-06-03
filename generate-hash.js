const bcrypt = require('bcryptjs');
async function main() {
  const h1 = await bcrypt.hash('PioHouse2024!', 10);
  const h2 = await bcrypt.hash('Admin@Deluxe1', 10);
  console.log(JSON.stringify({ pio: h1, admin: h2 }));
}
main();
