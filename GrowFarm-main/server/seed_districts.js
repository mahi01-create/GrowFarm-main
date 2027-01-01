const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const mongoose = require('mongoose');
const fs = require('fs');
const District = require('./models/district');

const MONGO_URI = process.env.MONGO_URI;

const clean = (s) => String(s || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

function loadEntries() {
  const gujaratPath = path.join(__dirname, 'gujarat_districts.json');
  if (fs.existsSync(gujaratPath)) {
    const tree = JSON.parse(fs.readFileSync(gujaratPath, 'utf-8'));
    const entries = [];
    for (const [d, talukas] of Object.entries(tree)) {
      for (const [t, villages] of Object.entries(talukas)) {
        for (const v of villages) {
          entries.push({ District: clean(d), Taluka: clean(t), Village: clean(v) });
        }
      }
    }
    return entries;
  }

  const raw = fs.readFileSync(path.join(__dirname, 'farminfo.json'), 'utf-8');
  const data = JSON.parse(raw);
  return data
    .filter((x) => x.District && x.Taluka && x.Village)
    .map((x) => ({
      District: clean(x.District),
      Taluka: clean(x.Taluka),
      Village: clean(x.Village),
    }));
}

async function seed() {
  if (!MONGO_URI) {
    console.error('ERROR: MONGO_URI not found in .env file. Add it first.');
    process.exit(1);
  }

  mongoose.set('strictQuery', false);
  await mongoose.connect(MONGO_URI);
  console.log('Connected to database...');

  const entries = loadEntries();

  await District.deleteMany({});
  console.log('Cleared old District/Taluka/Village entries.');

  const batchSize = 2000;
  for (let i = 0; i < entries.length; i += batchSize) {
    await District.insertMany(entries.slice(i, i + batchSize));
  }
  console.log(`Inserted ${entries.length} District/Taluka/Village entries.`);

  await mongoose.disconnect();
  console.log('Done!');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
