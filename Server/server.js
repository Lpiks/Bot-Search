import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

const leadsPath = path.join(process.cwd(), 'Dashboard', 'src', 'assets', 'all_leads.json');
const settingsPath = path.join(process.cwd(), 'Server', 'settings.json');
const contractsPath = path.join(process.cwd(), 'Server', 'contracts.json');
const invoicesPath = path.join(process.cwd(), 'Server', 'invoices.json');
const pricingConfigPath = path.join(process.cwd(), 'Server', 'pricing-config.json');

// Helper to read JSON
const readJson = (filePath, defaultValue = []) => {
    try {
        if (fs.existsSync(filePath)) {
            const data = fs.readFileSync(filePath, 'utf8');
            return JSON.parse(data);
        }
    } catch (err) {
        console.error(`Error reading ${filePath}:`, err);
    }
    return defaultValue;
};

// Helper to write JSON
const writeJson = (filePath, data) => {
    try {
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    } catch (err) {
        console.error(`Error writing ${filePath}:`, err);
    }
};

// Endpoints
app.get('/api/leads', (req, res) => {
    const leads = readJson(leadsPath, []);
    res.json(leads);
});

app.put('/api/leads/:id', (req, res) => {
    const { id } = req.params;
    const updates = req.body;
    let leads = readJson(leadsPath, []);
    
    const index = leads.findIndex(l => l.id === id);
    if (index !== -1) {
        leads[index] = { ...leads[index], ...updates };
        writeJson(leadsPath, leads);
        res.json({ success: true, lead: leads[index] });
    } else {
        res.status(404).json({ error: 'Lead not found' });
    }
});

app.delete('/api/campaigns/:campaignId', (req, res) => {
    const { campaignId } = req.params;
    let leads = readJson(leadsPath, []);
    
    const initialLength = leads.length;
    leads = leads.filter(l => l.CampaignID !== campaignId);
    
    if (leads.length < initialLength) {
        writeJson(leadsPath, leads);
        res.json({ success: true, deletedCount: initialLength - leads.length });
    } else {
        res.status(404).json({ error: 'Campaign not found' });
    }
});

app.get('/api/settings', (req, res) => {
    const settings = readJson(settingsPath, {});
    res.json(settings);
});

app.put('/api/settings', (req, res) => {
    const newSettings = req.body;
    writeJson(settingsPath, newSettings);
    res.json({ success: true, settings: newSettings });
});

app.get('/api/stats', (req, res) => {
    const leads = readJson(leadsPath, []);
    const totalLeads = leads.length;
    const contacted = leads.filter(l => l.ContactedAt).length;
    const responded = leads.filter(l => l.RespondedAt).length;
    
    const conversionRate = contacted > 0 ? ((responded / contacted) * 100).toFixed(1) + '%' : '0%';
    
    res.json({
        totalLeads,
        contacted,
        responded,
        conversionRate
    });
});

// --- Contract Endpoints ---
app.get('/api/contracts', (req, res) => {
    res.json(readJson(contractsPath, []));
});

app.post('/api/contracts', (req, res) => {
    const newContract = { id: Date.now().toString(), ...req.body };
    const contracts = readJson(contractsPath, []);
    contracts.push(newContract);
    writeJson(contractsPath, contracts);
    res.json({ success: true, contract: newContract });
});

app.put('/api/contracts/:id', (req, res) => {
    const { id } = req.params;
    const updates = req.body;
    let contracts = readJson(contractsPath, []);
    const index = contracts.findIndex(c => c.id === id);
    
    if (index !== -1) {
        contracts[index] = { ...contracts[index], ...updates };
        writeJson(contractsPath, contracts);
        res.json({ success: true, contract: contracts[index] });
    } else {
        res.status(404).json({ error: 'Contract not found' });
    }
});

// --- Invoice Endpoints ---
app.get('/api/invoices', (req, res) => {
    res.json(readJson(invoicesPath, []));
});

app.post('/api/invoices', (req, res) => {
    const newInvoice = { id: Date.now().toString(), ...req.body };
    const invoices = readJson(invoicesPath, []);
    invoices.push(newInvoice);
    writeJson(invoicesPath, invoices);
    res.json({ success: true, invoice: newInvoice });
});

// --- Pricing Config Endpoints ---
app.get('/api/pricing-config', (req, res) => {
    res.json(readJson(pricingConfigPath, {}));
});

app.put('/api/pricing-config', (req, res) => {
    const newConfig = req.body;
    writeJson(pricingConfigPath, newConfig);
    res.json({ success: true, config: newConfig });
});

app.listen(PORT, () => {
    console.log(`Backend server running on http://localhost:${PORT}`);
});
