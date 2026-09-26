import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { 
  FileText, Plus, FileStack, Receipt, ShieldCheck, 
  ChevronRight, ChevronLeft, Download, CheckCircle, Printer, Save, Trash2
} from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { 
  detectMarketZone, calculatePrice, getCompetitorRange, 
  getProfitabilityEstimate, detectLanguages 
} from '../utils/PricingEngine';
import { generateContractHTML } from '../utils/ContractGenerator';

export default function Contracts() {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('new'); // new, all, invoices, maintenance
  
  // Data State
  const [config, setConfig] = useState(null);
  const [leads, setLeads] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const loadData = async () => {
      try {
        const [configRes, leadsRes, contractsRes] = await Promise.all([
          axios.get('http://localhost:3001/api/pricing-config'),
          axios.get('http://localhost:3001/api/leads'),
          axios.get('http://localhost:3001/api/contracts')
        ]);
        setConfig(configRes.data);
        setLeads(leadsRes.data);
        setContracts(contractsRes.data);
        setLoading(false);
      } catch (err) {
        console.error("Error loading contracts data:", err);
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // WIZARD STATE
  const [step, setStep] = useState(1);
  
  // Step 1: Client
  const [clientSource, setClientSource] = useState('manual');
  const [selectedLeadId, setSelectedLeadId] = useState('');
  const [clientData, setClientData] = useState({ name: '', company: '', phone: '', country: '', address: '', activity: '' });

  // Handle incoming lead from router state
  useEffect(() => {
    if (location.state?.leadId) {
      setClientSource('bot');
      setSelectedLeadId(location.state.leadId);
      setActiveTab('new');
    }
  }, [location.state]);

  // Step 2: Zone
  const [zone, setZone] = useState('');

  // Step 3: Pricing
  const [baseProject, setBaseProject] = useState('');
  const [selectedModules, setSelectedModules] = useState([]);
  const [estHours, setEstHours] = useState(40);
  const [tranchesSplit, setTranchesSplit] = useState(2);
  
  // Step 4: Details
  const [timeline, setTimeline] = useState('2 semaines');
  const [description, setDescription] = useState('');
  const [selectedLangs, setSelectedLangs] = useState(['EN', 'FR']);
  const [hourlyRate, setHourlyRate] = useState(3000);
  const [warrantyDays, setWarrantyDays] = useState(30);

  // Derived state
  const currentLead = leads.find(l => l.id === selectedLeadId);
  
  // Handle client selection changes
  useEffect(() => {
    if (clientSource === 'bot' && currentLead) {
      setClientData({
        name: currentLead.OwnerName || '',
        company: currentLead.Businessname || '',
        phone: currentLead.Phonenumber || '',
        country: currentLead.Wilaya || 'Algeria', // Assuming mainly DZ unless specified
        address: currentLead.Address || '',
        activity: currentLead.Categories || ''
      });
    }
  }, [clientSource, currentLead]);

  // Auto-detect zone and languages when client country changes
  useEffect(() => {
    if (config && clientData.country) {
      const detectedZone = detectMarketZone(clientData.country, config);
      if (detectedZone) setZone(detectedZone.zone);
      setSelectedLangs(detectLanguages(clientData.country));
    }
  }, [clientData.country, config]);
  
  // Base project init
  useEffect(() => {
    if (config && config.baseProjects.length > 0 && !baseProject) {
      setBaseProject(config.baseProjects[0].id);
    }
  }, [config]);

  const handleNext = () => setStep(s => Math.min(s + 1, 5));
  const handlePrev = () => setStep(s => Math.max(s - 1, 1));

  const toggleModule = (id) => {
    if (selectedModules.includes(id)) {
      setSelectedModules(selectedModules.filter(m => m !== id));
    } else {
      setSelectedModules([...selectedModules, id]);
    }
  };

  const toggleLang = (lang) => {
    if (selectedLangs.includes(lang)) {
      setSelectedLangs(selectedLangs.filter(l => l !== lang));
    } else {
      setSelectedLangs([...selectedLangs, lang]);
    }
  };

  // Build contract data object
  const getContractData = () => {
    if (!config) return null;
    const activeZone = config.marketZones.find(z => z.zone === zone);
    const pricing = calculatePrice(baseProject, selectedModules, activeZone, config);
    const baseProjObj = config.baseProjects.find(p => p.id === baseProject);

    if (!pricing) return null;
    return {
      ref: `HA-${new Date().getFullYear()}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
      date: new Date().toLocaleDateString('fr-FR'),
      client: clientData,
      project: { title: baseProjObj?.label || '', description },
      pricing: { ...pricing, tranchesSplit },
      languages: selectedLangs,
      timeline,
      hourlyRate,
      warrantyDays
    };
  };

  const saveContract = async () => {
    const data = getContractData();
    if (!data) return;
    try {
      const res = await axios.post('http://localhost:3001/api/contracts', data);
      setContracts([...contracts, res.data.contract]);
      alert("Contract saved successfully!");
      setActiveTab('all');
      setStep(1);
    } catch (err) {
      console.error(err);
      alert("Failed to save contract.");
    }
  };

  if (loading || !config) return <div className="p-8 text-white">Loading Contracts System...</div>;

  const currentZoneObj = config.marketZones.find(z => z.zone === zone);
  const currentPricing = calculatePrice(baseProject, selectedModules, currentZoneObj, config);
  const compRange = getCompetitorRange(baseProject, currentZoneObj);
  const profit = currentPricing ? getProfitabilityEstimate(currentPricing.totalDA, estHours, config) : null;

  const finalHtml = step === 5 ? generateContractHTML(getContractData(), config) : '';

  return (
    <div className="min-h-screen bg-slate-900 text-slate-300 p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-8 flex items-center space-x-3">
          <FileText size={32} className="text-accent" />
          <span>Contracts & Pricing</span>
        </h1>

        {/* TABS */}
        <div className="flex space-x-2 mb-8 border-b border-slate-700 pb-2">
          <button onClick={() => setActiveTab('new')} className={`px-4 py-2 font-semibold rounded-t-lg transition flex items-center space-x-2 ${activeTab === 'new' ? 'bg-accent text-white' : 'hover:bg-slate-800'}`}>
            <Plus size={18} /><span>New Contract</span>
          </button>
          <button onClick={() => setActiveTab('all')} className={`px-4 py-2 font-semibold rounded-t-lg transition flex items-center space-x-2 ${activeTab === 'all' ? 'bg-accent text-white' : 'hover:bg-slate-800'}`}>
            <FileStack size={18} /><span>All Contracts ({contracts.length})</span>
          </button>
          <button onClick={() => setActiveTab('invoices')} className={`px-4 py-2 font-semibold rounded-t-lg transition flex items-center space-x-2 ${activeTab === 'invoices' ? 'bg-accent text-white' : 'hover:bg-slate-800'}`}>
            <Receipt size={18} /><span>Invoices</span>
          </button>
          <button onClick={() => setActiveTab('maintenance')} className={`px-4 py-2 font-semibold rounded-t-lg transition flex items-center space-x-2 ${activeTab === 'maintenance' ? 'bg-accent text-white' : 'hover:bg-slate-800'}`}>
            <ShieldCheck size={18} /><span>Maintenance</span>
          </button>
        </div>

        {/* TAB CONTENT: NEW CONTRACT */}
        {activeTab === 'new' && (
          <div className="bg-slate-800 rounded-xl p-8 border border-slate-700 shadow-xl">
            {/* Stepper Header */}
            <div className="flex items-center justify-between mb-8">
              {[1, 2, 3, 4, 5].map((s) => (
                <div key={s} className={`flex-1 text-center font-bold pb-4 border-b-4 transition ${s === step ? 'border-accent text-white' : s < step ? 'border-green-500 text-green-500' : 'border-slate-700 text-slate-500'}`}>
                  Step {s}
                  <div className="text-sm font-normal mt-1 hidden sm:block">
                    {s===1?'Client':s===2?'Zone':s===3?'Pricing':s===4?'Details':'Export'}
                  </div>
                </div>
              ))}
            </div>

            {/* STEP 1: CLIENT */}
            {step === 1 && (
              <div className="animate-fade-in">
                <h2 className="text-2xl font-bold text-white mb-6">Select Client Source</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                  <div onClick={() => setClientSource('bot')} className={`cursor-pointer p-6 rounded-xl border-2 transition ${clientSource === 'bot' ? 'border-accent bg-accent/10' : 'border-slate-700 hover:border-slate-500'}`}>
                    <h3 className="text-xl font-bold text-white mb-2">🤖 From Bot Lead</h3>
                    <p className="text-slate-400 text-sm">Select a lead scraped from Google Maps</p>
                  </div>
                  <div onClick={() => setClientSource('manual')} className={`cursor-pointer p-6 rounded-xl border-2 transition ${clientSource === 'manual' ? 'border-accent bg-accent/10' : 'border-slate-700 hover:border-slate-500'}`}>
                    <h3 className="text-xl font-bold text-white mb-2">👤 Manual Entry</h3>
                    <p className="text-slate-400 text-sm">Type in client details manually</p>
                  </div>
                </div>

                {clientSource === 'bot' && (
                  <div className="mb-6">
                    <label className="block text-sm font-bold text-slate-400 mb-2">Select Lead</label>
                    <select className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white" value={selectedLeadId} onChange={(e) => setSelectedLeadId(e.target.value)}>
                      <option value="">-- Choose a lead --</option>
                      {leads.map(l => (
                        <option key={l.id} value={l.id}>{l.Businessname} ({l.Wilaya})</option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <input type="text" placeholder="Client Name" className="bg-slate-900 border border-slate-700 rounded-lg p-3 text-white" value={clientData.name} onChange={e => setClientData({...clientData, name: e.target.value})} />
                  <input type="text" placeholder="Company" className="bg-slate-900 border border-slate-700 rounded-lg p-3 text-white" value={clientData.company} onChange={e => setClientData({...clientData, company: e.target.value})} />
                  <input type="text" placeholder="Country" className="bg-slate-900 border border-slate-700 rounded-lg p-3 text-white" value={clientData.country} onChange={e => setClientData({...clientData, country: e.target.value})} />
                  <input type="text" placeholder="Phone" className="bg-slate-900 border border-slate-700 rounded-lg p-3 text-white" value={clientData.phone} onChange={e => setClientData({...clientData, phone: e.target.value})} />
                </div>
              </div>
            )}

            {/* STEP 2: ZONE */}
            {step === 2 && (
              <div className="animate-fade-in">
                <h2 className="text-2xl font-bold text-white mb-6">Market Zone & Currency</h2>
                <p className="mb-6 text-slate-400">Based on the country <strong>"{clientData.country}"</strong>, the system auto-detected:</p>
                
                <div className="mb-8">
                  <select className="w-full text-xl font-bold bg-slate-900 border border-accent rounded-lg p-4 text-white" value={zone} onChange={e => setZone(e.target.value)}>
                    <option value="">-- Select Zone --</option>
                    {config.marketZones.map(z => (
                      <option key={z.zone} value={z.zone}>{z.zone} (Currency: {z.currency}, Multiplier: x{z.multiplier})</option>
                    ))}
                  </select>
                </div>

                {currentZoneObj && (
                  <div className="bg-slate-900 p-6 rounded-xl border border-slate-700">
                    <h3 className="font-bold text-white mb-2">Market Settings Applied:</h3>
                    <ul className="list-disc pl-5 text-slate-300 space-y-2">
                      <li>Base pricing will be multiplied by <strong>{currentZoneObj.multiplier}x</strong>.</li>
                      <li>Final contract currency will be displayed in <strong>{currentZoneObj.currency}</strong> (alongside DZD equivalent).</li>
                      {currentZoneObj.currency !== 'DA' && (
                        <li>Using Black Market Rate: <strong>1 {currentZoneObj.currency} = {config.blackMarketRates[currentZoneObj.currency]} DZD</strong>.</li>
                      )}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* STEP 3: PRICING (THE ENGINE) */}
            {step === 3 && (
              <div className="animate-fade-in grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Left Panel: Config */}
                <div>
                  <h2 className="text-2xl font-bold text-white mb-6">Project Configuration</h2>
                  
                  <div className="mb-6">
                    <label className="block text-sm font-bold text-slate-400 mb-2">Base Project Type</label>
                    <div className="space-y-2">
                      {config.baseProjects.map(p => (
                        <label key={p.id} className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition ${baseProject === p.id ? 'bg-accent/20 border-accent' : 'bg-slate-900 border-slate-700 hover:border-slate-500'}`}>
                          <div className="flex items-center space-x-3">
                            <input type="radio" name="baseProj" checked={baseProject === p.id} onChange={() => setBaseProject(p.id)} className="w-4 h-4 text-accent" />
                            <span className="font-semibold text-white">{p.label}</span>
                          </div>
                          <span className="text-slate-400">{p.baseDA.toLocaleString()} DA</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="mb-6">
                    <label className="block text-sm font-bold text-slate-400 mb-2">Additional Modules</label>
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-2">
                      {config.modules.map(m => (
                        <label key={m.id} className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition ${selectedModules.includes(m.id) ? 'bg-green-900/20 border-green-500' : 'bg-slate-900 border-slate-700 hover:border-slate-500'}`}>
                          <div className="flex items-center space-x-3">
                            <input type="checkbox" checked={selectedModules.includes(m.id)} onChange={() => toggleModule(m.id)} className="w-4 h-4 text-green-500 rounded" />
                            <span className="font-semibold text-white">{m.label}</span>
                          </div>
                          <span className="text-slate-400">+{m.baseDA.toLocaleString()} DA</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-slate-400 mb-2">Estimated Hours</label>
                      <input type="number" className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white" value={estHours} onChange={e => setEstHours(Number(e.target.value))} />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-400 mb-2">Payment Tranches</label>
                      <select className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white" value={tranchesSplit} onChange={e => setTranchesSplit(Number(e.target.value))}>
                        <option value={2}>2 Tranches (50% / 50%)</option>
                        <option value={3}>3 Tranches (30% / 30% / 40%)</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Right Panel: Live Pricing */}
                <div className="bg-slate-900 rounded-xl border border-slate-700 p-6 flex flex-col font-mono text-sm">
                  <h3 className="font-bold text-lg text-white mb-4 border-b border-slate-700 pb-2">Pricing Breakdown (Zone: {zone})</h3>
                  
                  {currentPricing && (
                    <div className="flex-1 overflow-y-auto">
                      {currentPricing.breakdown.map((item, idx) => (
                        <div key={idx} className="flex justify-between mb-2">
                          <span className="text-slate-300">{idx === 0 ? 'Base: ' : '+ '}{item.label}</span>
                          <span className="text-accent font-bold">{item.priceDA.toLocaleString()} DA</span>
                        </div>
                      ))}
                      
                      <div className="border-t border-slate-700 my-4 pt-4">
                        <div className="flex justify-between text-lg font-bold text-white mb-1">
                          <span>TOTAL DZD:</span>
                          <span className="text-accent">{currentPricing.totalDA.toLocaleString()} DA</span>
                        </div>
                        {currentPricing.currency !== 'DA' && (
                          <div className="flex justify-between text-md font-bold text-green-400">
                            <span>TOTAL {currentPricing.currency}:</span>
                            <span>≈ {currentPricing.currency === 'USD' ? '$' : '€'}{currentPricing.totalForeign.toLocaleString()}</span>
                          </div>
                        )}
                      </div>

                      {compRange && (
                        <div className="bg-slate-800 p-3 rounded mt-6 border border-slate-700">
                          <p className="text-slate-400 mb-1">Market Range (Competitors):</p>
                          <p className="font-bold text-white">{compRange.currency === 'USD'?'$':(compRange.currency==='EUR'?'€':'')}{compRange.min.toLocaleString()} — {compRange.max.toLocaleString()} {compRange.currency}</p>
                        </div>
                      )}

                      {profit && (
                        <div className="bg-slate-800 p-3 rounded mt-3 border border-slate-700 flex justify-between items-center">
                          <div>
                            <p className="text-slate-400 mb-1">Your Est. Hourly Rate:</p>
                            <p className="font-bold text-white">${profit.hourlyRateUSD}/hr</p>
                          </div>
                          <div className={`px-3 py-1 rounded font-bold ${profit.verdict === 'Excellent' ? 'bg-green-500/20 text-green-400' : profit.verdict === 'Good' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-red-500/20 text-red-400'}`}>
                            {profit.verdict}
                          </div>
                        </div>
                      )}

                      <div className="mt-6 pt-4 border-t border-slate-700 text-slate-400">
                        <p className="font-bold mb-2">Payment Schedule:</p>
                        {tranchesSplit === 2 ? (
                          <>
                            <div className="flex justify-between"><span>Tranche 1 (50%):</span><span>{(currentPricing.totalDA * 0.5).toLocaleString()} DA</span></div>
                            <div className="flex justify-between"><span>Tranche 2 (50%):</span><span>{(currentPricing.totalDA * 0.5).toLocaleString()} DA</span></div>
                          </>
                        ) : (
                          <>
                            <div className="flex justify-between"><span>Tranche 1 (30%):</span><span>{(currentPricing.totalDA * 0.3).toLocaleString()} DA</span></div>
                            <div className="flex justify-between"><span>Tranche 2 (30%):</span><span>{(currentPricing.totalDA * 0.3).toLocaleString()} DA</span></div>
                            <div className="flex justify-between"><span>Tranche 3 (40%):</span><span>{(currentPricing.totalDA * 0.4).toLocaleString()} DA</span></div>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 4: DETAILS */}
            {step === 4 && (
              <div className="animate-fade-in max-w-2xl">
                <h2 className="text-2xl font-bold text-white mb-6">Contract Details</h2>
                
                <div className="mb-6">
                  <label className="block text-sm font-bold text-slate-400 mb-2">Estimated Timeline</label>
                  <input type="text" className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white" value={timeline} onChange={e => setTimeline(e.target.value)} />
                </div>
                
                <div className="mb-6">
                  <label className="block text-sm font-bold text-slate-400 mb-2">Custom Project Description (Art 1)</label>
                  <textarea rows="4" className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white" placeholder="Describe the specific purpose of the project..." value={description} onChange={e => setDescription(e.target.value)}></textarea>
                </div>

                <div className="mb-6">
                  <label className="block text-sm font-bold text-slate-400 mb-2">Contract Languages (Tri-Grid)</label>
                  <div className="flex gap-4">
                    {['EN', 'FR', 'AR', 'ES'].map(lang => (
                      <label key={lang} className={`flex items-center space-x-2 px-4 py-2 rounded-lg border cursor-pointer ${selectedLangs.includes(lang) ? 'bg-accent/20 border-accent text-white' : 'bg-slate-900 border-slate-700 text-slate-400'}`}>
                        <input type="checkbox" className="hidden" checked={selectedLangs.includes(lang)} onChange={() => toggleLang(lang)} />
                        <span className="font-bold">{lang}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-slate-400 mb-2">Extra Hourly Rate (DA)</label>
                    <input type="number" className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white" value={hourlyRate} onChange={e => setHourlyRate(Number(e.target.value))} />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-400 mb-2">Warranty (Days)</label>
                    <input type="number" className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white" value={warrantyDays} onChange={e => setWarrantyDays(Number(e.target.value))} />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 5: PREVIEW */}
            {step === 5 && (
              <div className="animate-fade-in">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-white">Contract Preview</h2>
                  <div className="flex space-x-3">
                    <button onClick={saveContract} className="flex items-center space-x-2 bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-lg font-bold transition">
                      <Save size={18} /><span>Save Contract</span>
                    </button>
                    <button onClick={() => {
                        const blob = new Blob([finalHtml], { type: 'text/html' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `Contract_${clientData.company || clientData.name}.html`;
                        a.click();
                      }} 
                      className="flex items-center space-x-2 bg-accent hover:bg-accent/80 text-white px-4 py-2 rounded-lg font-bold transition">
                      <Download size={18} /><span>Download HTML</span>
                    </button>
                  </div>
                </div>
                <div className="bg-white rounded-xl overflow-hidden h-[800px] border border-slate-700">
                  <iframe srcDoc={finalHtml} className="w-full h-full" title="Contract Preview"></iframe>
                </div>
              </div>
            )}

            {/* Stepper Navigation */}
            <div className="flex justify-between items-center mt-12 pt-6 border-t border-slate-700">
              <button 
                onClick={handlePrev} 
                disabled={step === 1}
                className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-bold transition ${step === 1 ? 'opacity-50 cursor-not-allowed bg-slate-800 text-slate-500' : 'bg-slate-700 hover:bg-slate-600 text-white'}`}
              >
                <ChevronLeft size={20} /><span>Previous</span>
              </button>
              
              {step < 5 ? (
                <button 
                  onClick={handleNext} 
                  className="flex items-center space-x-2 px-8 py-3 rounded-lg font-bold bg-accent hover:bg-accent/80 text-white transition shadow-lg shadow-accent/20"
                >
                  <span>Next Step</span><ChevronRight size={20} />
                </button>
              ) : (
                <button onClick={saveContract} className="flex items-center space-x-2 px-8 py-3 rounded-lg font-bold bg-green-600 hover:bg-green-500 text-white transition shadow-lg shadow-green-600/20">
                  <CheckCircle size={20} /><span>Finish & Save</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* TAB CONTENT: ALL CONTRACTS */}
        {activeTab === 'all' && (
          <div className="bg-slate-800 rounded-xl p-8 border border-slate-700 shadow-xl">
            <h2 className="text-2xl font-bold text-white mb-6">Generated Contracts</h2>
            {contracts.length === 0 ? (
              <p className="text-slate-400 italic">No contracts generated yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-700 text-slate-400 text-sm uppercase">
                      <th className="p-4">Ref & Date</th>
                      <th className="p-4">Client</th>
                      <th className="p-4">Project</th>
                      <th className="p-4">Total Amount</th>
                      <th className="p-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contracts.map((c, i) => (
                      <tr key={i} className="border-b border-slate-700/50 hover:bg-slate-700/20 transition">
                        <td className="p-4">
                          <div className="font-bold text-white">{c.ref}</div>
                          <div className="text-xs text-slate-400">{c.date}</div>
                        </td>
                        <td className="p-4">
                          <div className="font-bold text-slate-200">{c.client.company || c.client.name}</div>
                          <div className="text-xs text-slate-400">{c.client.country}</div>
                        </td>
                        <td className="p-4">
                          <div className="text-slate-300 font-semibold">{c.project.title}</div>
                        </td>
                        <td className="p-4">
                          <div className="font-bold text-accent">{c.pricing.totalDA.toLocaleString()} DA</div>
                          {c.pricing.currency !== 'DA' && (
                            <div className="text-xs text-green-400">≈ {c.pricing.currency === 'USD'?'$':'€'}{c.pricing.totalForeign.toLocaleString()}</div>
                          )}
                        </td>
                        <td className="p-4 flex space-x-2">
                          <button className="p-2 bg-slate-700 hover:bg-slate-600 rounded text-white" title="Re-download HTML">
                            <Download size={16} />
                          </button>
                          <button className="p-2 bg-red-900/30 hover:bg-red-800/50 text-red-400 rounded" title="Delete">
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB CONTENT: INVOICES & MAINTENANCE (Placeholders for now) */}
        {activeTab === 'invoices' && (
           <div className="bg-slate-800 rounded-xl p-8 border border-slate-700 flex items-center justify-center min-h-[400px]">
             <div className="text-center">
               <Receipt size={64} className="mx-auto text-slate-600 mb-4" />
               <h2 className="text-2xl font-bold text-slate-300 mb-2">Invoices System</h2>
               <p className="text-slate-500">Auto-generated invoices will appear here. (Coming soon)</p>
             </div>
           </div>
        )}

        {activeTab === 'maintenance' && (
           <div className="bg-slate-800 rounded-xl p-8 border border-slate-700 flex items-center justify-center min-h-[400px]">
             <div className="text-center">
               <ShieldCheck size={64} className="mx-auto text-slate-600 mb-4" />
               <h2 className="text-2xl font-bold text-slate-300 mb-2">Maintenance Contracts</h2>
               <p className="text-slate-500">Monthly retainer agreements wizard will appear here. (Coming soon)</p>
             </div>
           </div>
        )}
      </div>
    </div>
  );
}
