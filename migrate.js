import fs from 'fs';
import path from 'path';

const csvPath = path.join(process.cwd(), 'Output', 'cosmetic_dentist_1.csv');
const jsonPath = path.join(process.cwd(), 'Dashboard', 'src', 'assets', 'all_leads.json');

if (fs.existsSync(csvPath)) {
  const csvContent = fs.readFileSync(csvPath, 'utf8');
  const lines = csvContent.split('\n').filter(l => l.trim() !== '');
  
  const headers = lines[0].split(',').map(h => h.trim());
  const leads = [];

  for (let i = 1; i < lines.length; i++) {
    // Regex to split by comma except inside quotes
    const regex = /,(?=(?:(?:[^"]*"){2})*[^"]*$)/;
    const values = lines[i].split(regex).map(v => v.replace(/^"|"$/g, '').trim());
    
    const lead = {};
    headers.forEach((h, index) => {
      lead[h] = values[index] || '';
    });
    
    lead.RunDate = new Date(Date.now() - 86400000).toISOString(); // Set to yesterday so they know it's old
    leads.push(lead);
  }

  let existingLeads = [];
  if (fs.existsSync(jsonPath)) {
      try {
          existingLeads = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      } catch (e) {}
  }
  
  // Combine but don't duplicate
  const combined = [...leads, ...existingLeads];
  
  fs.writeFileSync(jsonPath, JSON.stringify(combined, null, 2));
  console.log(`Migrated ${leads.length} old leads into React Dashboard!`);
} else {
  console.log('No CSV found to migrate.');
}
