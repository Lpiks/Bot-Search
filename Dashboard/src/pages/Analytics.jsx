import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend
} from 'recharts';

const COLORS = ['#ef4444', '#f59e0b', '#10b981', '#64748b'];

export default function Analytics() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeads = async () => {
      try {
        const res = await axios.get('http://localhost:3001/api/leads');
        setLeads(res.data);
      } catch (err) {
        console.error('Error fetching leads:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchLeads();
  }, []);

  const { cityData, scoreData, funnelData, timelineData } = useMemo(() => {
    if (leads.length === 0) return { cityData: [], scoreData: [], funnelData: [], timelineData: [] };

    // 1. City Performance
    const cities = {};
    leads.forEach(l => {
      const city = l.Wilaya || 'Unknown';
      if (!cities[city]) cities[city] = 0;
      cities[city]++;
    });
    const cityData = Object.entries(cities)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10); // Top 10

    // 2. Score Distribution
    const scores = { '0-3 (Poor)': 0, '4-6 (Average)': 0, '7-10 (Good)': 0, 'Unscored': 0 };
    leads.forEach(l => {
      if (l.WebsiteScore === undefined || l.WebsiteScore === null) scores['Unscored']++;
      else if (l.WebsiteScore <= 3) scores['0-3 (Poor)']++;
      else if (l.WebsiteScore <= 6) scores['4-6 (Average)']++;
      else scores['7-10 (Good)']++;
    });
    const scoreData = Object.entries(scores).map(([name, value]) => ({ name, value }));

    // 3. Pipeline Funnel
    const funnel = { New: 0, Contacted: 0, Responded: 0, Negotiating: 0, Closed: 0, Lost: 0 };
    leads.forEach(l => {
      const stage = l.PipelineStage || 'New';
      if (funnel[stage] !== undefined) funnel[stage]++;
    });
    const funnelData = Object.entries(funnel).map(([name, value]) => ({ name, value }));

    // 4. Outreach Timeline (Count of contacted leads by date)
    const timeline = {};
    leads.forEach(l => {
      if (l.ContactedAt) {
        const date = new Date(l.ContactedAt).toLocaleDateString();
        if (!timeline[date]) timeline[date] = 0;
        timeline[date]++;
      }
    });
    const timelineData = Object.entries(timeline)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => new Date(a.date) - new Date(b.date));

    return { cityData, scoreData, funnelData, timelineData };
  }, [leads]);

  if (loading) return <div className="p-8 text-slate-400 flex items-center justify-center min-h-screen">Loading Analytics...</div>;

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-800 border border-slate-600 p-3 rounded-lg shadow-xl">
          <p className="text-white font-bold">{label}</p>
          <p className="text-blue-400">{`${payload[0].name === 'value' ? 'Count' : payload[0].name}: ${payload[0].value}`}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="h-full flex flex-col pb-6 overflow-x-hidden overflow-y-auto text-slate-200">
      <header className="mb-6 flex-shrink-0">
        <h1 className="text-4xl font-extrabold tracking-tight text-white">Analytics</h1>
        <p className="text-slate-400 mt-2">Data-driven insights into your outreach performance.</p>
      </header>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-8">
        
        {/* Pipeline Funnel */}
        <div className="bg-slate-800 border border-slate-700 p-6 rounded-2xl shadow-xl">
          <h3 className="text-lg font-bold text-white mb-6">Pipeline Distribution</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
                <XAxis type="number" stroke="#94a3b8" />
                <YAxis dataKey="name" type="category" stroke="#94a3b8" width={80} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" name="Leads" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Outreach Timeline */}
        <div className="bg-slate-800 border border-slate-700 p-6 rounded-2xl shadow-xl">
          <h3 className="text-lg font-bold text-white mb-6">Daily Outreach History</h3>
          <div className="h-72">
            {timelineData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timelineData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                  <XAxis dataKey="date" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="count" name="Leads Contacted" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4, fill: '#3b82f6' }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500 italic">No outreach data yet. Contact some leads!</div>
            )}
          </div>
        </div>

        {/* Score Distribution */}
        <div className="bg-slate-800 border border-slate-700 p-6 rounded-2xl shadow-xl">
          <h3 className="text-lg font-bold text-white mb-6">Website Score Distribution</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={scoreData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {scoreData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Cities */}
        <div className="bg-slate-800 border border-slate-700 p-6 rounded-2xl shadow-xl">
          <h3 className="text-lg font-bold text-white mb-6">Top 10 Regions</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cityData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 12 }} angle={-45} textAnchor="end" height={60} />
                <YAxis stroke="#94a3b8" />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" name="Leads" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
}
