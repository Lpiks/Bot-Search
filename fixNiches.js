import fs from 'fs';
import path from 'path';

const dbPath = path.join(process.cwd(), 'Dashboard', 'src', 'assets', 'all_leads.json');

const keywordMap = {
  "Dentists": ["dental", "dentist", "smile", "dds", "orthodontic", "periodontic", "tooth", "teeth", "maxillofacial", "clinic", "medical"],
  "Car Rental": ["rent a car", "car rental", "rental car", "rentals", "auto rent", "rent", "drive", "car", "cars", "hire"]
};

function detectNiche(businessName) {
  if (!businessName) return null;
  const lowerName = businessName.toLowerCase();
  
  for (const [niche, keywords] of Object.entries(keywordMap)) {
    for (const kw of keywords) {
      if (lowerName.includes(kw)) {
        return niche;
      }
    }
  }
  return null;
}

async function run() {
  console.log("Reading all_leads.json...");
  if (!fs.existsSync(dbPath)) {
    console.error("all_leads.json not found at", dbPath);
    process.exit(1);
  }

  const rawData = fs.readFileSync(dbPath, 'utf8');
  const leads = JSON.parse(rawData);

  let updatedCount = 0;
  let unknownCount = 0;

  for (const lead of leads) {
    const detected = detectNiche(lead.Businessname);
    if (detected) {
      lead.Niche = detected;
      updatedCount++;
    } else {
      delete lead.Niche;
      unknownCount++;
    }
  }

  fs.writeFileSync(dbPath, JSON.stringify(leads, null, 2));
  console.log(`✅ Update complete! Reset and updated niches for ${updatedCount} leads.`);
  console.log(`⚠️ Could not detect niches for ${unknownCount} leads (they will show as 'Unknown Niche').`);
}

run();
