import React, { useState } from 'react';
import axios from 'axios';

export default function LeadModal({ lead, data, onClose }) {
  if (!lead) return null;

  const [lang, setLang] = useState('en');

  const [isContacted, setIsContacted] = useState(!!lead.ContactedAt);

  React.useEffect(() => {
    setIsContacted(!!lead.ContactedAt);
  }, [lead]);

  const toggleContacted = async () => {
    const newState = !isContacted;
    setIsContacted(newState);
    
    const leadKey = `contacted_${lead.Businessname}_${lead.Phonenumber}`;
    localStorage.setItem(leadKey, newState ? 'true' : 'false');
    window.dispatchEvent(new Event('lead-contacted'));

    try {
      await axios.put(`http://localhost:3001/api/leads/${lead.id}`, {
        ContactedAt: newState ? new Date().toISOString() : null,
        PipelineStage: newState ? 'Contacted' : 'New'
      });
    } catch (err) {
      console.error('Failed to update lead:', err);
    }
  };

  const handleWhatsAppClick = async () => {
    if (!isContacted) {
      setIsContacted(true);
      
      const leadKey = `contacted_${lead.Businessname}_${lead.Phonenumber}`;
      localStorage.setItem(leadKey, 'true');
      window.dispatchEvent(new Event('lead-contacted'));

      try {
        await axios.put(`http://localhost:3001/api/leads/${lead.id}`, {
          ContactedAt: new Date().toISOString(),
          PipelineStage: 'Contacted'
        });
      } catch (err) {
        console.error('Failed to update lead:', err);
      }
    }
  };

  const { status, badgeClass, pitches } = data;
  const currentPitch = pitches[lang];

  const cleanPhone = (lead.Phonenumber || '').replace(/\\D/g, '');
  const waPhone = cleanPhone.startsWith('0') ? '213' + cleanPhone.substring(1) : cleanPhone;
  
  // If the bot found a specific WhatsApp link on their website, prefer it! Otherwise, use the map's phone number.
  const generatedWaLink = `https://wa.me/${waPhone}?text=${encodeURIComponent(currentPitch)}`;
  const waLink = lead.WhatsAppLink || generatedWaLink;

  const copyMsg = () => {
    navigator.clipboard.writeText(currentPitch);
    alert('Message copied to clipboard!');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-card w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl border border-slate-700 p-8" onClick={e => e.stopPropagation()}>
        
        <div className="flex justify-between items-start mb-6">
          <div>
            <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase border mb-3 ${badgeClass}`}>
              {status}
            </span>
            {isContacted && (
              <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase border mb-3 ml-2 bg-green-500/20 text-green-400 border-green-500/50">
                ✅ Contacted
              </span>
            )}
            {!lead.Website && (
              <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase border mb-3 ml-2 bg-red-500/20 text-red-400 border-red-500/50">
                🔴 NO WEBSITE
              </span>
            )}
            <h2 className="text-3xl font-bold text-white mb-1">{lead.Businessname}</h2>
            {lead.OwnerName && <p className="text-blue-400 font-semibold mb-2">👨‍💼 Owner: {lead.OwnerName}</p>}
            <p className="text-slate-400 mb-1">📍 {lead.Wilaya} | 📞 {lead.Phonenumber || 'No Phone'}</p>
            <p className="text-slate-400">✉️ {lead.Emailaddress || 'No Email'}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-2xl">&times;</button>
        </div>

        {/* Audit Section */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700">
            <p className="text-sm text-slate-400 font-semibold uppercase mb-1">Google Rating</p>
            <p className="text-2xl font-bold text-yellow-400">★ {lead.Googlemapsscore || 'N/A'}</p>
          </div>
          <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700">
            <p className="text-sm text-slate-400 font-semibold uppercase mb-1">Website Score</p>
            <p className={`text-2xl font-bold ${lead.WebsiteScore > 7 ? 'text-green-400' : lead.WebsiteScore > 4 ? 'text-yellow-400' : 'text-red-400'}`}>
              {lead.WebsiteScore !== undefined ? `${lead.WebsiteScore}/10` : 'N/A'}
            </p>
          </div>
        </div>

        {lead.Weaknesses && lead.Weaknesses.length > 0 && (
          <div className="mb-8">
            <h3 className="text-lg font-bold text-white mb-3">⚠️ Website Weaknesses</h3>
            <ul className="list-disc pl-5 text-red-400 space-y-1">
              {lead.Weaknesses.map((w, i) => <li key={i}>{w}</li>)}
            </ul>
          </div>
        )}

        {/* Pitch Generator Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold text-white">💬 Auto-Generated Pitch</h3>
            <div className="flex gap-2">
              <button onClick={() => setLang('en')} className={`px-3 py-1 rounded text-sm font-semibold ${lang === 'en' ? 'bg-accent text-white' : 'bg-slate-700 text-slate-300'}`}>ENG</button>
              <button onClick={() => setLang('fr')} className={`px-3 py-1 rounded text-sm font-semibold ${lang === 'fr' ? 'bg-accent text-white' : 'bg-slate-700 text-slate-300'}`}>FRA</button>
              <button onClick={() => setLang('ar')} className={`px-3 py-1 rounded text-sm font-semibold ${lang === 'ar' ? 'bg-accent text-white' : 'bg-slate-700 text-slate-300'}`}>ARB</button>
            </div>
          </div>
          
          <div className="bg-slate-800/80 p-5 rounded-xl border border-slate-600 font-medium text-slate-300 italic mb-4">
            "{currentPitch}"
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            {waPhone && <a href={waLink} target="_blank" rel="noreferrer" onClick={handleWhatsAppClick} className="flex-1 bg-green-600 hover:bg-green-500 text-white font-bold py-3 px-4 rounded-xl text-center transition">🚀 Send via WhatsApp</a>}
            <button onClick={copyMsg} className="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-bold py-3 px-4 rounded-xl transition">📋 Copy Message</button>
            <button 
              onClick={toggleContacted} 
              className={`flex-1 font-bold py-3 px-4 rounded-xl transition ${
                isContacted ? 'bg-green-600/20 text-green-400 border border-green-500/50 hover:bg-green-600/30' : 'bg-slate-700 hover:bg-slate-600 text-slate-300'
              }`}
            >
              {isContacted ? 'Undo Contacted' : '✅ Mark as Contacted'}
            </button>
          </div>
        </div>

        {/* Links */}
        <div className="flex flex-wrap gap-2 pt-4 border-t border-slate-700">
          {lead.Website && <a href={lead.Website} target="_blank" rel="noreferrer" className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm text-slate-300">🌍 Visit Website</a>}
          {lead.OwnerLinkedIn && <a href={lead.OwnerLinkedIn} target="_blank" rel="noreferrer" className="px-4 py-2 bg-[#0077b5] hover:bg-blue-600 rounded-lg text-sm text-white">👨‍💼 Owner LinkedIn</a>}
          {lead.Instagramlink && <a href={lead.Instagramlink} target="_blank" rel="noreferrer" className="px-4 py-2 bg-[#E1306C] hover:bg-pink-600 rounded-lg text-sm text-white">📸 Instagram</a>}
          {lead.WhatsAppLink && <a href={lead.WhatsAppLink} target="_blank" rel="noreferrer" className="px-4 py-2 bg-green-600 hover:bg-green-500 rounded-lg text-sm text-white font-semibold">🟢 Official WhatsApp</a>}
        </div>

      </div>
    </div>
  );
}
