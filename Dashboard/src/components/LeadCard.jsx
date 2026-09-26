// Src/components/LeadCard.jsx
import React from 'react';
import { generatePitches } from '../utils/PitchGenerator.js';

export default function LeadCard({ lead, onClick }) {
  const data = generatePitches(lead);
  const scoreStr = (lead.Googlemapsscore || '0').replace(',', '.');
  const score = parseFloat(scoreStr) || 0;
  const roundedScore = Math.round(score);

  const leadKey = `contacted_${lead.Businessname}_${lead.Phonenumber}`;
  const [isContacted, setIsContacted] = React.useState(() => !!lead.ContactedAt || localStorage.getItem(leadKey) === 'true');

  React.useEffect(() => {
    const checkContacted = () => setIsContacted(!!lead.ContactedAt || localStorage.getItem(leadKey) === 'true');
    window.addEventListener('storage', checkContacted);
    window.addEventListener('lead-contacted', checkContacted);
    return () => {
      window.removeEventListener('storage', checkContacted);
      window.removeEventListener('lead-contacted', checkContacted);
    };
  }, [leadKey, lead.ContactedAt]);

  return (
    <div 
      className={`bg-card border p-6 rounded-2xl hover:border-accent hover:shadow-lg hover:shadow-accent/20 cursor-pointer transition-all duration-300 group ${isContacted ? 'border-green-500/50 opacity-70' : 'border-slate-700'}`}
      onClick={() => onClick(lead, data)}
    >
      <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase border mb-4 ${data.badgeClass}`}>
        {data.status}
      </span>
      {lead.Niche ? (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase border mb-4 ml-2 bg-blue-500/20 text-blue-400 border-blue-500/50">
          {lead.Niche}
        </span>
      ) : (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase border mb-4 ml-2 bg-slate-500/20 text-slate-400 border-slate-500/50">
          Unknown Niche
        </span>
      )}
      {isContacted ? (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase border mb-4 ml-2 bg-green-500/20 text-green-400 border-green-500/50">
          ✅ Contacted
        </span>
      ) : (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase border mb-4 ml-2 bg-slate-500/20 text-slate-400 border-slate-500/50">
          ⏳ Not Contacted Yet
        </span>
      )}
      {data.priority && (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase border mb-4 ml-2 bg-purple-500/20 text-purple-400 border-purple-500/50 shadow-[0_0_10px_rgba(168,85,247,0.4)]">
          ⭐ Priority
        </span>
      )}
      {!lead.Website && (
        <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase border mb-4 ml-2 bg-red-500/20 text-red-400 border-red-500/50 shadow-[0_0_10px_rgba(239,68,68,0.4)]">
          🔴 NO WEBSITE
        </span>
      )}
      
      <h3 className="text-xl font-bold text-white mb-1 group-hover:text-accent transition-colors">{lead.Businessname}</h3>
      <p className="text-slate-400 text-sm mb-1">📞 {lead.Phonenumber || 'No Phone'}</p>
      <p className="text-slate-400 text-sm mb-4">✉️ {lead.Emailaddress || 'No Email'}</p>

      <div className="flex items-center gap-4 text-sm font-semibold">
        <div className="flex items-center gap-1">
          <span className="text-yellow-400 text-lg">{'★'.repeat(roundedScore)}{'☆'.repeat(Math.max(0, 5 - roundedScore))}</span>
          <span className="bg-slate-800 px-2 py-0.5 rounded text-slate-300">{score > 0 ? scoreStr : 'N/A'}</span>
        </div>
        
        {lead.WebsiteScore !== undefined && (
          <div className="flex items-center gap-1">
            <span className="text-slate-400">Web Score:</span>
            <span className={`${lead.WebsiteScore > 7 ? 'text-green-400' : lead.WebsiteScore > 4 ? 'text-yellow-400' : 'text-red-400'}`}>
              {lead.WebsiteScore}/10
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
