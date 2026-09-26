import fs from 'fs';
import path from 'path';

// Note: since PricingEngine uses ES modules and React structure, we will just read the file directly or mock import if needed.
// Actually, Node can import it if package.json has "type": "module" or we use a .mjs extension.
// Let's create a quick self-contained test file that imports from the newly created PricingEngine.js.

import { detectMarketZone, calculatePrice, getCompetitorRange, getProfitabilityEstimate, detectLanguages } from './Dashboard/src/utils/PricingEngine.js';

// Read config
const configPath = path.join(process.cwd(), 'Server', 'pricing-config.json');
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

console.log("--- TEST SCENARIO 1: Algeria client, site vitrine basic, no modules ---");
const zone1 = detectMarketZone('Algeria', config);
const price1 = calculatePrice('vitrine', [], zone1, config);
const profit1 = getProfitabilityEstimate(price1.totalDA, 20, config);
console.log("Zone:", zone1.zone);
console.log("Languages:", detectLanguages('Algeria'));
console.log("Price:", price1);
console.log("Profitability (20 hours):", profit1);
console.log("\n");

console.log("--- TEST SCENARIO 2: Greece client, custom + admin panel, with booking + payment modules ---");
const zone2 = detectMarketZone('Greece', config);
const price2 = calculatePrice('custom_admin', ['booking', 'payment'], zone2, config);
const profit2 = getProfitabilityEstimate(price2.totalDA, 80, config);
console.log("Zone:", zone2.zone);
console.log("Languages:", detectLanguages('Greece'));
console.log("Price:", price2);
console.log("Profitability (80 hours):", profit2);
console.log("\n");

console.log("--- TEST SCENARIO 3: Saudi Arabia client, full platform, with all modules ---");
const zone3 = detectMarketZone('Saudi Arabia', config);
const allModules = config.modules.map(m => m.id);
const price3 = calculatePrice('full_platform', allModules, zone3, config);
const profit3 = getProfitabilityEstimate(price3.totalDA, 160, config);
console.log("Zone:", zone3.zone);
console.log("Languages:", detectLanguages('Saudi Arabia'));
console.log("Price:", price3);
console.log("Profitability (160 hours):", profit3);
console.log("\n");
