import fs from 'fs';
import path from 'path';
import { generateContractHTML } from './Dashboard/src/utils/ContractGenerator.js';

// Read config
const configPath = path.join(process.cwd(), 'Server', 'pricing-config.json');
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

// Mock Contract Data
const mockData = {
  ref: "HA-2026-TEST",
  date: "10 / 07 / 2026",
  client: { name: "Client Test", company: "Company Inc", phone: "+33 6 12 34 56 78", country: "France", address: "Paris", activity: "E-Commerce" },
  project: { title: "Site Vitrine + SEO", description: "Développement d'un site vitrine optimisé pour les moteurs de recherche." },
  pricing: { 
    totalDA: 80000, 
    totalForeign: 296, 
    currency: "EUR", 
    breakdown: [
      { id: "vitrine_seo", label: "Site Vitrine + SEO", priceDA: 80000 }
    ],
    tranchesSplit: 2
  },
  languages: ["EN", "FR"],
  timeline: "2 semaines",
  hourlyRate: 3000, 
  warrantyDays: 30
};

// 1. Generate EN_FR
const html_en_fr = generateContractHTML(mockData, config);
fs.writeFileSync('test_en_fr.html', html_en_fr);
console.log('Saved test_en_fr.html');

// 2. Generate EN_FR_AR
const mockDataAr = {
  ...mockData,
  client: { ...mockData.client, country: "Algeria", phone: "+213 555 000 000" },
  pricing: { 
    ...mockData.pricing,
    currency: "DA",
    tranchesSplit: 3
  },
  languages: ["EN", "FR", "AR"]
};
const html_en_fr_ar = generateContractHTML(mockDataAr, config);
fs.writeFileSync('test_en_fr_ar.html', html_en_fr_ar);
console.log('Saved test_en_fr_ar.html');
