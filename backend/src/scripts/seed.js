require('dotenv').config()
const connectDB = require('../utils/db');
const User = require('../models/User');

async function ensureUser({ name, email, password, role }) {
  let user = await User.findOne({ email }).select('+password');
  if (!user) {
    user = new User({ name, email, password, role });
    await user.save();
    // eslint-disable-next-line no-console
    console.log(`Created user: ${email} (${role})`);
  } else {
    let changed = false;
    if (role && user.role !== role) {
      user.role = role;
      changed = true;
    }
    if (password) {
      user.password = password;
      changed = true;
    }
    if (changed) {
      await user.save();
      // eslint-disable-next-line no-console
      console.log(`Updated user: ${email}`);
    } else {
      // eslint-disable-next-line no-console
      console.log(`User exists: ${email}`);
    }
  }
}

async function run() {
  await connectDB();
  await ensureUser({ name: 'Admin', email: 'admin@ayush.local', password: 'Passw0rd!', role: 'admin' });
  await ensureUser({ name: 'Center', email: 'center@ayush.local', password: 'Passw0rd!', role: 'center' });
  await ensureUser({ name: 'User', email: 'user@ayush.local', password: 'Passw0rd!', role: 'user' });
  process.exit(0);
}

run().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e);
  process.exit(1);
});

