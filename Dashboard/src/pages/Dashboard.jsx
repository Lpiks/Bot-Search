import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import LeadCard from '../components/LeadCard';
import LeadModal from '../components/LeadModal';
import Dropdown from '../components/Dropdown';
import { generatePitches } from '../utils/PitchGenerator';

export default function Dashboard() {
  const [allLeads, setAllLeads] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [stats, setStats] = useState({ totalLeads: 0, contacted: 0, responded: 0, conversionRate: '0%' });
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  const [wilayaFilter, setWilayaFilter] = useState('all');
  const [nicheFilter, setNicheFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [campaignFilter, setCampaignFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState(false);
  const [noWebsiteOnly, setNoWebsiteOnly] = useState(false);
  const [contactedFilter, setContactedFilter] = useState('all');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [triggerRender, setTriggerRender] = useState(0);
  
  const [selectedLead, setSelectedLead] = useState(null);
  const [modalData, setModalData] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const leadsRes = await axios.get('http://localhost:3001/api/leads');
        setAllLeads(leadsRes.data);
        const statsRes = await axios.get('http://localhost:3001/api/stats');
        setStats(statsRes.data);
        const settingsRes = await axios.get('http://localhost:3001/api/settings');
        setSettings(settingsRes.data);
        const contractsRes = await axios.get('http://localhost:3001/api/contracts');
        setContracts(contractsRes.data);
      } catch (err) {
        console.error('Error fetching data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    const handleContacted = () => setTriggerRender(t => t + 1);
    window.addEventListener('lead-contacted', handleContacted);
    return () => window.removeEventListener('lead-contacted', handleContacted);
  }, []);

  const processedLeads = useMemo(() => {
    return allLeads.map(lead => {
      const data = generatePitches(lead, settings);
      return { ...lead, computedStatus: data.status, computedPriority: data.priority };
    });
  }, [allLeads, settings]);

  const wilayas = [...new Set(allLeads.map(l => l.Wilaya))].filter(Boolean);
  const niches = [...new Set(allLeads.map(l => l.Niche))].filter(Boolean);
  const campaigns = [...new Set(allLeads.map(l => l.CampaignID))].filter(Boolean);
  const statuses = [...new Set(processedLeads.map(l => l.computedStatus))].filter(Boolean);

  const campaignOptions = [{ label: 'All Campaigns', value: 'all' }, ...campaigns.map(c => ({ label: c, value: c }))];
  const wilayaOptions = [{ label: 'All Cities', value: 'all' }, ...wilayas.map(w => ({ label: w, value: w }))];
  const nicheOptions = [{ label: 'All Niches', value: 'all' }, ...niches.map(n => ({ label: n, value: n }))];
  const statusOptions = [{ label: 'All Statuses', value: 'all' }, ...statuses.map(s => ({ label: s, value: s }))];
  const contactedOptions = [
    { label: 'All Contacted Status', value: 'all' },
    { label: 'Contacted', value: 'contacted' },
    { label: 'Not Contacted', value: 'not_contacted' }
  ];

  const filteredLeads = processedLeads.filter(lead => {
    // Re-evaluate isContacted dynamically to respond to triggerRender updates
    const isContacted = !!lead.ContactedAt || localStorage.getItem(`contacted_${lead.Businessname}_${lead.Phonenumber}`) === 'true';
    const matchContacted = contactedFilter === 'all' || 
                           (contactedFilter === 'contacted' && isContacted) || 
                           (contactedFilter === 'not_contacted' && !isContacted);
                           
    const matchW = wilayaFilter === 'all' || lead.Wilaya === wilayaFilter;
    const matchN = nicheFilter === 'all' || (lead.Niche || 'Unknown') === nicheFilter;
    const matchS = statusFilter === 'all' || lead.computedStatus === statusFilter;
    const matchC = campaignFilter === 'all' || lead.RunDate === campaignFilter || lead.CampaignID === campaignFilter;
    const matchSearch = lead.Businessname?.toLowerCase().includes(search.toLowerCase());
    const matchP = !priorityFilter || lead.computedPriority === true;
    const matchNoWeb = !noWebsiteOnly || !lead.Website;
    return matchW && matchN && matchS && matchC && matchSearch && matchP && matchNoWeb && matchContacted;
  }).sort((a, b) => (b.computedPriority ? 1 : 0) - (a.computedPriority ? 1 : 0));

  const openModal = (lead, data) => {
    setSelectedLead(lead);
    setModalData(data);
  };

  const closeModal = () => {
    setSelectedLead(null);
    setModalData(null);
  };

  const hasAdvancedFilters = wilayaFilter !== 'all' || campaignFilter !== 'all' || priorityFilter || noWebsiteOnly;
  const hasAnyFilter = hasAdvancedFilters || nicheFilter !== 'all' || statusFilter !== 'all' || contactedFilter !== 'all' || search !== '';
  
  const resetFilters = () => {
    setWilayaFilter('all');
    setNicheFilter('all');
    setStatusFilter('all');
    setCampaignFilter('all');
    setSearch('');
    setPriorityFilter(false);
    setNoWebsiteOnly(false);
    setContactedFilter('all');
  };

  if (loading) return <div className="p-8 text-slate-400 flex items-center justify-center min-h-screen">Loading Command Center...</div>;

  const totalContractValue = contracts.reduce((acc, c) => acc + (c.pricing?.totalDA || 0), 0);

  return (
    <div className="min-h-screen text-slate-200">
      <div className="max-w-7xl mx-auto">
        
        {/* Stats Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 mb-8">
          <div className="bg-slate-800 p-4 rounded-xl shadow border border-slate-700">
            <h3 className="text-sm font-semibold text-slate-400 uppercase">Total Leads</h3>
            <p className="text-3xl font-bold text-white mt-2">{stats.totalLeads}</p>
          </div>
          <div className="bg-slate-800 p-4 rounded-xl shadow border border-slate-700">
            <h3 className="text-sm font-semibold text-slate-400 uppercase">Contacted</h3>
            <p className="text-3xl font-bold text-blue-400 mt-2">{stats.contacted}</p>
          </div>
          <div className="bg-slate-800 p-4 rounded-xl shadow border border-slate-700">
            <h3 className="text-sm font-semibold text-slate-400 uppercase">Responded</h3>
            <p className="text-3xl font-bold text-green-400 mt-2">{stats.responded}</p>
          </div>
          <div className="bg-slate-800 p-4 rounded-xl shadow border border-slate-700">
            <h3 className="text-sm font-semibold text-slate-400 uppercase">Conversion</h3>
            <p className="text-3xl font-bold text-purple-400 mt-2">{stats.conversionRate}</p>
          </div>
          <div className="bg-slate-800 p-4 rounded-xl shadow border border-slate-700 md:col-span-4 lg:col-span-2">
            <h3 className="text-sm font-semibold text-slate-400 uppercase">Contracts Generated</h3>
            <div className="mt-2 flex items-baseline justify-between">
              <div>
                <span className="text-3xl font-bold text-accent">{contracts.length}</span>
                <span className="text-xl text-slate-500 ml-2">Total</span>
              </div>
              <div className="text-right">
                <span className="text-lg font-bold text-green-400">{totalContractValue.toLocaleString()} DA</span>
                <div className="text-xs text-slate-500 uppercase font-bold">Pipeline Value</div>
              </div>
            </div>
          </div>
        </div>

        <header className="mb-10 pb-8 border-b border-slate-800">
          <div className="flex justify-between items-end mb-6">
            <h1 className="text-4xl font-extrabold tracking-tight text-white m-0">Dashboard</h1>
            {hasAnyFilter && (
              <button onClick={resetFilters} className="text-sm font-bold text-slate-400 hover:text-red-400 transition-colors flex items-center gap-1">
                ✖ Reset Filters
              </button>
            )}
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            <div>
              <label className={`block text-xs font-bold uppercase mb-2 ${search ? 'text-blue-400' : 'text-slate-500'}`}>Search</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 opacity-70">🔍</span>
                <input 
                  type="text" 
                  placeholder="Business Name..." 
                  className={`w-full rounded-xl py-3 pr-3 pl-10 text-sm outline-none transition-all h-[46px] shadow-sm border ${
                    search 
                      ? 'bg-blue-500/10 border-blue-500/50 focus:border-blue-400 text-white shadow-[0_0_10px_rgba(59,130,246,0.15)]' 
                      : 'bg-slate-800/80 border-slate-700 hover:bg-slate-800 hover:border-slate-500 focus:border-blue-400 text-white'
                  }`}
                  value={search} 
                  onChange={e => setSearch(e.target.value)} 
                />
              </div>
            </div>
            <Dropdown label="Niche" icon="🏷️" value={nicheFilter} onChange={setNicheFilter} options={nicheOptions} />
            <Dropdown label="Lead Status" icon="🚦" value={statusFilter} onChange={setStatusFilter} options={statusOptions} />
            <Dropdown label="Contacted" icon="📞" value={contactedFilter} onChange={setContactedFilter} options={contactedOptions} />
          </div>

          <div className="flex items-center">
            <button 
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={`flex items-center gap-2 text-sm font-bold transition-colors ${hasAdvancedFilters ? 'text-blue-400' : 'text-slate-400 hover:text-slate-300'}`}
            >
              <span>⚙️ Advanced Filters</span>
              <svg className={`w-4 h-4 transition-transform duration-300 ${showAdvancedFilters ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
            </button>
          </div>

          {showAdvancedFilters && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4 pt-4 border-t border-slate-800">
              <Dropdown label="Campaign Date" icon="📅" value={campaignFilter} onChange={setCampaignFilter} options={campaignOptions} />
              <Dropdown label="Wilaya" icon="📍" value={wilayaFilter} onChange={setWilayaFilter} options={wilayaOptions} />
              
              <div className="flex flex-col justify-end">
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2 opacity-0 select-none">No Web</label>
                <button
                  onClick={() => setNoWebsiteOnly(!noWebsiteOnly)}
                  className={`flex items-center justify-center space-x-2 px-4 rounded-xl transition-all w-full h-[46px] text-sm font-bold shadow-sm border ${
                    noWebsiteOnly 
                      ? 'bg-red-500/10 border-red-500/50 text-red-400 shadow-[0_0_10px_rgba(239,68,68,0.15)]' 
                      : 'bg-slate-800/80 border-slate-700 hover:bg-slate-800 hover:border-slate-500 text-slate-400'
                  }`}
                >
                  <span>{noWebsiteOnly ? '🔴 No Website: ON' : '⭕ No Website: OFF'}</span>
                </button>
              </div>
              <div className="flex flex-col justify-end">
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2 opacity-0 select-none">Priority</label>
                <button
                  onClick={() => setPriorityFilter(!priorityFilter)}
                  className={`flex items-center justify-center space-x-2 px-4 rounded-xl transition-all w-full h-[46px] text-sm font-bold shadow-sm border ${
                    priorityFilter 
                      ? 'bg-purple-500/10 border-purple-500/50 text-purple-400 shadow-[0_0_10px_rgba(168,85,247,0.15)]' 
                      : 'bg-slate-800/80 border-slate-700 hover:bg-slate-800 hover:border-slate-500 text-slate-400'
                  }`}
                >
                  <span>{priorityFilter ? '⭐ Priority: ON' : '🔲 Priority: OFF'}</span>
                </button>
              </div>
            </div>
          )}
        </header>

        <main>
          <div className="mb-6 flex justify-between items-center text-slate-400">
            <span>Showing <strong className="text-white">{filteredLeads.length}</strong> leads</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredLeads.map((lead) => (
              <LeadCard key={lead.id || lead.Businessname} lead={lead} onClick={openModal} />
            ))}
          </div>
          {filteredLeads.length === 0 && (
            <div className="text-center py-20 text-slate-500">
              <p className="text-xl">No leads found matching these filters.</p>
            </div>
          )}
        </main>
      </div>

      <LeadModal lead={selectedLead} data={modalData} onClose={closeModal} />
    </div>
  );
}
