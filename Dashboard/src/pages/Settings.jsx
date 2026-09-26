import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Save, Plus, Trash2 } from 'lucide-react';

const SCENARIOS = [
  { id: 'priority_no_site', label: 'Priority (No Site + High Rating)' },
  { id: 'no_site', label: 'No Website' },
  { id: 'bad_site', label: 'Bad Website (Score 1-3)' },
  { id: 'weak_site', label: 'Website Weaknesses (Score 4-6)' },
  { id: 'good_site', label: 'Good Website (Upgrade)' }
];

const LANGUAGES = [
  { id: 'en', label: 'English' },
  { id: 'fr', label: 'French' },
  { id: 'ar', label: 'Arabic' }
];

export default function Settings() {
  const [activeTab, setActiveTab] = useState('general'); // 'general' or 'pricing'
  
  // Settings State
  const [settings, setSettings] = useState(null);
  const [pricingConfig, setPricingConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  
  const [activeScenario, setActiveScenario] = useState(SCENARIOS[0].id);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [setRes, priceRes] = await Promise.all([
          axios.get('http://localhost:3001/api/settings'),
          axios.get('http://localhost:3001/api/pricing-config')
        ]);
        
        const data = setRes.data;
        if (!data.pitchTemplates) data.pitchTemplates = {};
        setSettings(data);
        
        setPricingConfig(priceRes.data);
      } catch (err) {
        console.error('Error fetching settings:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  // --- GENERAL SETTINGS HANDLERS ---
  const handleChange = (field, value) => {
    setSettings(prev => ({ ...prev, [field]: value }));
  };

  const handleAreasChange = (e) => {
    const areas = e.target.value.split(',').map(a => a.trim());
    setSettings(prev => ({ ...prev, defaultAreas: areas }));
  };

  const handlePitchChange = (scenarioId, lang, value) => {
    setSettings(prev => ({
      ...prev,
      pitchTemplates: {
        ...prev.pitchTemplates,
        [scenarioId]: {
          ...(prev.pitchTemplates?.[scenarioId] || {}),
          [lang]: value
        }
      }
    }));
  };

  // --- PRICING CONFIG HANDLERS ---
  const handleRateChange = (currency, value) => {
    setPricingConfig(prev => ({
      ...prev,
      blackMarketRates: {
        ...prev.blackMarketRates,
        [currency]: Number(value)
      }
    }));
  };

  const handleArrayChange = (arrayName, index, field, value) => {
    setPricingConfig(prev => {
      const newArray = [...prev[arrayName]];
      newArray[index] = { ...newArray[index], [field]: value };
      
      // Handle comma-separated countries in market zones
      if (arrayName === 'marketZones' && field === 'countriesStr') {
        newArray[index].countries = value.split(',').map(s => s.trim());
      }
      return { ...prev, [arrayName]: newArray };
    });
  };

  const addArrayItem = (arrayName, defaultItem) => {
    setPricingConfig(prev => ({
      ...prev,
      [arrayName]: [...prev[arrayName], defaultItem]
    }));
  };

  const removeArrayItem = (arrayName, index) => {
    setPricingConfig(prev => {
      const newArray = [...prev[arrayName]];
      newArray.splice(index, 1);
      return { ...prev, [arrayName]: newArray };
    });
  };

  // --- SAVE HANDLERS ---
  const saveCurrentSettings = async () => {
    setSaving(true);
    setMessage('');
    try {
      if (activeTab === 'general') {
        await axios.put('http://localhost:3001/api/settings', settings);
      } else {
        await axios.put('http://localhost:3001/api/pricing-config', pricingConfig);
      }
      setMessage(`${activeTab === 'general' ? 'General settings' : 'Pricing config'} saved successfully!`);
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      console.error('Error saving:', err);
      setMessage('Failed to save.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8 text-slate-400 flex items-center justify-center min-h-screen">Loading Settings...</div>;

  return (
    <div className="h-full flex flex-col pb-6 overflow-x-hidden overflow-y-auto text-slate-200">
      <header className="mb-6 flex-shrink-0 flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight text-white">System Settings</h1>
          <p className="text-slate-400 mt-2">Configure bot defaults, pitches, and pricing rules.</p>
        </div>
        <button 
          onClick={saveCurrentSettings} 
          disabled={saving}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-6 rounded-xl transition disabled:opacity-50 shadow-lg"
        >
          <Save size={20} />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </header>
      
      {message && (
        <div className={`p-4 rounded-xl mb-6 font-bold ${message.includes('success') ? 'bg-green-500/20 text-green-400 border border-green-500/50' : 'bg-red-500/20 text-red-400 border border-red-500/50'}`}>
          {message}
        </div>
      )}

      {/* TABS */}
      <div className="flex space-x-2 mb-6 border-b border-slate-700 pb-2">
        <button 
          onClick={() => setActiveTab('general')} 
          className={`px-4 py-2 font-semibold rounded-t-lg transition ${activeTab === 'general' ? 'bg-blue-600 text-white' : 'hover:bg-slate-800 text-slate-400'}`}
        >
          General (Bot & Pitches)
        </button>
        <button 
          onClick={() => setActiveTab('pricing')} 
          className={`px-4 py-2 font-semibold rounded-t-lg transition ${activeTab === 'pricing' ? 'bg-accent text-white' : 'hover:bg-slate-800 text-slate-400'}`}
        >
          Pricing & Contracts
        </button>
      </div>

      {/* --- TAB: GENERAL --- */}
      {activeTab === 'general' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="bg-slate-800 border border-slate-700 p-6 rounded-2xl shadow-xl xl:col-span-1 h-fit">
            <h3 className="text-lg font-bold text-white mb-6">Scraper Defaults</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Default Search Query</label>
                <input 
                  type="text" 
                  value={settings?.defaultQuery || ''} 
                  onChange={e => handleChange('defaultQuery', e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-sm focus:border-blue-500 shadow-sm outline-none transition-all text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Target Areas (Comma separated)</label>
                <textarea 
                  value={settings?.defaultAreas?.join(', ') || ''} 
                  onChange={handleAreasChange}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-sm focus:border-blue-500 shadow-sm outline-none transition-all text-white resize-none h-24"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Result Count per Run</label>
                <input 
                  type="number" 
                  value={settings?.resultCount || 0} 
                  onChange={e => handleChange('resultCount', parseInt(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-sm focus:border-blue-500 shadow-sm outline-none transition-all text-white"
                />
              </div>
            </div>
          </div>

          <div className="bg-slate-800 border border-slate-700 p-6 rounded-2xl shadow-xl xl:col-span-2">
            <div className="mb-6">
              <h3 className="text-lg font-bold text-white">Pitch Templates Editor</h3>
              <p className="text-sm text-slate-400 mt-1">Variables: <code className="text-blue-400 bg-slate-900 px-1 py-0.5 rounded">{`{shortName}`}</code>, <code className="text-blue-400 bg-slate-900 px-1 py-0.5 rounded">{`{scoreStr}`}</code></p>
            </div>
            
            <div className="flex flex-wrap gap-2 mb-6">
              {SCENARIOS.map(scenario => (
                <button
                  key={scenario.id}
                  onClick={() => setActiveScenario(scenario.id)}
                  className={`px-4 py-2 rounded-lg font-bold text-sm transition ${activeScenario === scenario.id ? 'bg-blue-600 text-white shadow-md' : 'bg-slate-900 text-slate-400 hover:bg-slate-700 hover:text-white border border-slate-700'}`}
                >
                  {scenario.label}
                </button>
              ))}
            </div>

            <div className="space-y-6 bg-slate-900/50 p-6 rounded-xl border border-slate-700">
              {LANGUAGES.map(lang => (
                <div key={lang.id}>
                  <label className="block text-sm font-bold text-slate-300 mb-2 flex items-center justify-between">
                    <span>{lang.label}</span>
                    <span className="text-[10px] uppercase bg-slate-800 text-slate-500 px-2 py-1 rounded">{lang.id}</span>
                  </label>
                  <textarea
                    value={settings?.pitchTemplates?.[activeScenario]?.[lang.id] || ''}
                    onChange={e => handlePitchChange(activeScenario, lang.id, e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl p-4 text-sm focus:border-blue-500 shadow-sm outline-none transition-all text-white resize-y min-h-[100px]"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* --- TAB: PRICING CONFIG --- */}
      {activeTab === 'pricing' && pricingConfig && (
        <div className="space-y-6">
          
          {/* Black Market Rates */}
          <div className="bg-slate-800 border border-slate-700 p-6 rounded-2xl shadow-xl">
            <h3 className="text-lg font-bold text-white mb-4">Black Market Currency Rates (vs DZD)</h3>
            <div className="grid grid-cols-3 gap-6">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">USD ($)</label>
                <input type="number" value={pricingConfig.blackMarketRates.USD} onChange={e => handleRateChange('USD', e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">EUR (€)</label>
                <input type="number" value={pricingConfig.blackMarketRates.EUR} onChange={e => handleRateChange('EUR', e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">GBP (£)</label>
                <input type="number" value={pricingConfig.blackMarketRates.GBP} onChange={e => handleRateChange('GBP', e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-white" />
              </div>
            </div>
          </div>

          {/* Base Projects */}
          <div className="bg-slate-800 border border-slate-700 p-6 rounded-2xl shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-white">Base Projects</h3>
              <button onClick={() => addArrayItem('baseProjects', { id: 'new_proj', label: 'New Project', baseDA: 0 })} className="bg-slate-700 hover:bg-slate-600 px-3 py-1 rounded text-sm font-bold flex items-center space-x-1">
                <Plus size={16} /><span>Add Project</span>
              </button>
            </div>
            <div className="space-y-3">
              {pricingConfig.baseProjects.map((p, i) => (
                <div key={i} className="flex gap-4 items-center bg-slate-900 p-3 rounded-lg border border-slate-700">
                  <input type="text" placeholder="ID" value={p.id} onChange={e => handleArrayChange('baseProjects', i, 'id', e.target.value)} className="bg-slate-800 border border-slate-700 rounded p-2 text-white flex-1" />
                  <input type="text" placeholder="Label" value={p.label} onChange={e => handleArrayChange('baseProjects', i, 'label', e.target.value)} className="bg-slate-800 border border-slate-700 rounded p-2 text-white flex-2 w-1/3" />
                  <div className="flex items-center space-x-2">
                    <input type="number" placeholder="Base DA" value={p.baseDA} onChange={e => handleArrayChange('baseProjects', i, 'baseDA', Number(e.target.value))} className="bg-slate-800 border border-slate-700 rounded p-2 text-white w-32" />
                    <span className="text-slate-400">DA</span>
                  </div>
                  <button onClick={() => removeArrayItem('baseProjects', i)} className="text-red-400 hover:text-red-300 p-2"><Trash2 size={18} /></button>
                </div>
              ))}
            </div>
          </div>

          {/* Modules */}
          <div className="bg-slate-800 border border-slate-700 p-6 rounded-2xl shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-white">Additional Modules</h3>
              <button onClick={() => addArrayItem('modules', { id: 'new_mod', label: 'New Module', baseDA: 0 })} className="bg-slate-700 hover:bg-slate-600 px-3 py-1 rounded text-sm font-bold flex items-center space-x-1">
                <Plus size={16} /><span>Add Module</span>
              </button>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {pricingConfig.modules.map((m, i) => (
                <div key={i} className="flex gap-2 items-center bg-slate-900 p-3 rounded-lg border border-slate-700">
                  <input type="text" placeholder="Label" value={m.label} onChange={e => handleArrayChange('modules', i, 'label', e.target.value)} className="bg-slate-800 border border-slate-700 rounded p-2 text-white flex-1" />
                  <div className="flex items-center space-x-2">
                    <input type="number" value={m.baseDA} onChange={e => handleArrayChange('modules', i, 'baseDA', Number(e.target.value))} className="bg-slate-800 border border-slate-700 rounded p-2 text-white w-24 text-sm" />
                    <span className="text-slate-400 text-xs">DA</span>
                  </div>
                  <button onClick={() => removeArrayItem('modules', i)} className="text-red-400 hover:text-red-300 p-1"><Trash2 size={16} /></button>
                </div>
              ))}
            </div>
          </div>

          {/* Market Zones */}
          <div className="bg-slate-800 border border-slate-700 p-6 rounded-2xl shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-white">Market Zones & Multipliers</h3>
              <button onClick={() => addArrayItem('marketZones', { zone: 'New Zone', countries: [], currency: 'USD', multiplier: 1 })} className="bg-slate-700 hover:bg-slate-600 px-3 py-1 rounded text-sm font-bold flex items-center space-x-1">
                <Plus size={16} /><span>Add Zone</span>
              </button>
            </div>
            <div className="space-y-4">
              {pricingConfig.marketZones.map((z, i) => (
                <div key={i} className="flex flex-col sm:flex-row gap-4 items-start sm:items-center bg-slate-900 p-4 rounded-lg border border-slate-700">
                  <input type="text" placeholder="Zone Name" value={z.zone} onChange={e => handleArrayChange('marketZones', i, 'zone', e.target.value)} className="bg-slate-800 border border-slate-700 rounded p-2 text-white font-bold w-full sm:w-40" />
                  
                  <div className="flex-1 w-full">
                    <input type="text" placeholder="Countries (comma separated)" value={z.countriesStr !== undefined ? z.countriesStr : z.countries.join(', ')} onChange={e => handleArrayChange('marketZones', i, 'countriesStr', e.target.value)} className="bg-slate-800 border border-slate-700 rounded p-2 text-white text-sm w-full" />
                  </div>
                  
                  <div className="flex gap-2 w-full sm:w-auto">
                    <select value={z.currency} onChange={e => handleArrayChange('marketZones', i, 'currency', e.target.value)} className="bg-slate-800 border border-slate-700 rounded p-2 text-white text-sm">
                      <option value="DA">DA</option>
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                      <option value="GBP">GBP</option>
                    </select>
                    <div className="flex items-center space-x-2">
                      <span className="text-slate-400">Mult:</span>
                      <input type="number" step="0.1" value={z.multiplier} onChange={e => handleArrayChange('marketZones', i, 'multiplier', Number(e.target.value))} className="bg-slate-800 border border-slate-700 rounded p-2 text-accent font-bold w-20" />
                    </div>
                  </div>
                  <button onClick={() => removeArrayItem('marketZones', i)} className="text-red-400 hover:text-red-300 p-2"><Trash2 size={18} /></button>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
