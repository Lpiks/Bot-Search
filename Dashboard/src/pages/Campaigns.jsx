import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { Download, Trash2 } from 'lucide-react';
import { generatePitches } from '../utils/PitchGenerator';

export default function Campaigns() {
  const [leads, setLeads] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleteConfirm, setDeleteConfirm] = useState({ isOpen: false, campaignId: null, error: null });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const leadsRes = await axios.get('http://localhost:3001/api/leads');
        setLeads(leadsRes.data);
        const settingsRes = await axios.get('http://localhost:3001/api/settings');
        setSettings(settingsRes.data);
      } catch (err) {
        console.error('Error fetching data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const campaignStats = useMemo(() => {
    const groups = {};
    
    leads.forEach(lead => {
      const campId = lead.CampaignID || 'Unknown Campaign';
      if (!groups[campId]) {
        groups[campId] = {
          id: campId,
          name: campId,
          date: lead.RunDate || 'N/A',
          area: lead.Wilaya || 'Mixed',
          niche: lead.Niche || 'Mixed',
          totalLeads: 0,
          priorityLeads: 0,
          totalScore: 0,
          scoredLeads: 0,
          rawLeads: [] 
        };
      }
      
      const group = groups[campId];
      group.totalLeads += 1;
      group.rawLeads.push(lead);
      
      const { priority } = generatePitches(lead, settings);
      if (priority) {
        group.priorityLeads += 1;
      }
      
      if (lead.WebsiteScore !== undefined && lead.WebsiteScore !== null) {
        group.totalScore += lead.WebsiteScore;
        group.scoredLeads += 1;
      }
    });

    return Object.values(groups).map(g => ({
      ...g,
      avgScore: g.scoredLeads > 0 ? (g.totalScore / g.scoredLeads).toFixed(1) : 'N/A'
    })).sort((a, b) => b.id.localeCompare(a.id));
  }, [leads]);

  const exportCSV = (campaign) => {
    if (campaign.rawLeads.length === 0) return;
    
    // Get headers
    const headers = Object.keys(campaign.rawLeads[0]);
    const csvRows = [];
    csvRows.push(headers.join(',')); // Add headers
    
    campaign.rawLeads.forEach(lead => {
      const values = headers.map(header => {
        let val = lead[header];
        if (val === undefined || val === null) val = '';
        if (typeof val === 'object') val = JSON.stringify(val);
        // Escape quotes and commas
        val = String(val).replace(/"/g, '""');
        return `"${val}"`;
      });
      csvRows.push(values.join(','));
    });
    
    const csvData = csvRows.join('\n');
    const blob = new Blob([csvData], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', `${campaign.id}_leads.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const confirmDelete = async () => {
    const campaignId = deleteConfirm.campaignId;
    try {
      await axios.delete(`http://localhost:3001/api/campaigns/${campaignId}`);
      setLeads(leads.filter(l => l.CampaignID !== campaignId));
      setDeleteConfirm({ isOpen: false, campaignId: null, error: null });
    } catch (err) {
      console.error('Error deleting campaign:', err);
      // Show error in the modal instead of a native alert
      setDeleteConfirm(prev => ({ ...prev, error: 'Failed to delete. Did you restart the server?' }));
    }
  };

  if (loading) return <div className="p-8 text-slate-400 flex items-center justify-center min-h-screen">Loading Campaigns...</div>;

  return (
    <div className="h-full flex flex-col pb-6 overflow-hidden text-slate-200">
      <header className="mb-6 flex-shrink-0">
        <h1 className="text-4xl font-extrabold tracking-tight text-white">Campaigns</h1>
        <p className="text-slate-400 mt-2">View historical runs and export data.</p>
      </header>
      
      <div className="flex-1 overflow-auto bg-slate-800 border border-slate-700 rounded-xl shadow-xl">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-900 border-b border-slate-700 text-sm font-bold text-slate-400 uppercase tracking-wider sticky top-0 shadow">
              <th className="p-4">Campaign ID</th>
              <th className="p-4">Area / Niche</th>
              <th className="p-4 text-center">Total Leads</th>
              <th className="p-4 text-center">Priority</th>
              <th className="p-4 text-center">Avg Score</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700">
            {campaignStats.map(camp => (
              <tr key={camp.id} className="hover:bg-slate-800/80 transition">
                <td className="p-4">
                  <div className="font-bold text-white">{camp.id}</div>
                  <div className="text-xs text-slate-500 mt-1">{camp.date}</div>
                </td>
                <td className="p-4">
                  <div className="font-semibold text-blue-400">{camp.area}</div>
                  <div className="text-xs text-slate-400 mt-1">{camp.niche}</div>
                </td>
                <td className="p-4 text-center text-xl font-bold">{camp.totalLeads}</td>
                <td className="p-4 text-center">
                  <span className="bg-purple-500/20 text-purple-400 px-3 py-1 rounded-full font-bold">{camp.priorityLeads}</span>
                </td>
                <td className="p-4 text-center">
                  <span className={`font-bold ${camp.avgScore > 7 ? 'text-green-400' : camp.avgScore > 4 ? 'text-yellow-400' : 'text-red-400'}`}>
                    {camp.avgScore}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <div className="flex items-center justify-end space-x-2">
                    <button onClick={() => exportCSV(camp)} className="inline-flex items-center space-x-2 bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-lg font-semibold transition">
                      <Download size={16} />
                      <span>Export CSV</span>
                    </button>
                    <button onClick={() => setDeleteConfirm({ isOpen: true, campaignId: camp.id })} className="inline-flex items-center space-x-2 bg-red-900/40 hover:bg-red-800/60 text-red-400 px-4 py-2 rounded-lg font-semibold transition">
                      <Trash2 size={16} />
                      <span>Delete</span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {campaignStats.length === 0 && (
              <tr>
                <td colSpan="6" className="p-8 text-center text-slate-500">No campaigns found.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {deleteConfirm.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setDeleteConfirm({isOpen: false, campaignId: null, error: null})}>
          <div className="bg-slate-800 w-full max-w-md rounded-2xl shadow-2xl border border-slate-700 p-8" onClick={e => e.stopPropagation()}>
            <h2 className="text-2xl font-bold text-white mb-4">Confirm Deletion</h2>
            <p className="text-slate-300 mb-6">Are you sure you want to delete all leads for campaign <span className="font-bold text-white">"{deleteConfirm.campaignId}"</span>? This action cannot be undone.</p>
            
            {deleteConfirm.error && (
              <div className="mb-6 p-3 bg-red-900/30 border border-red-500/50 rounded-lg text-red-400 text-sm font-semibold">
                ⚠️ {deleteConfirm.error}
              </div>
            )}

            <div className="flex justify-end space-x-3">
              <button onClick={() => setDeleteConfirm({isOpen: false, campaignId: null, error: null})} className="px-5 py-2.5 rounded-xl font-semibold bg-slate-700 hover:bg-slate-600 text-white transition">Cancel</button>
              <button onClick={confirmDelete} className="px-5 py-2.5 rounded-xl font-semibold bg-red-600 hover:bg-red-500 text-white transition">Yes, Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
