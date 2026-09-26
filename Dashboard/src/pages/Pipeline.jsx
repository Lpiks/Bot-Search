import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { useNavigate } from 'react-router-dom';
import { FileText } from 'lucide-react';

const COLUMNS = [
  { id: 'New', title: '🔵 New', color: 'border-blue-500 bg-blue-500/10 text-blue-400' },
  { id: 'Contacted', title: '📨 Contacted', color: 'border-amber-500 bg-amber-500/10 text-amber-400' },
  { id: 'Responded', title: '💬 Responded', color: 'border-purple-500 bg-purple-500/10 text-purple-400' },
  { id: 'Negotiating', title: '🤝 Negotiating', color: 'border-orange-500 bg-orange-500/10 text-orange-400' },
  { id: 'Closed', title: '✅ Closed', color: 'border-green-500 bg-green-500/10 text-green-400' },
  { id: 'Lost', title: '❌ Lost', color: 'border-red-500 bg-red-500/10 text-red-400' }
];

export default function Pipeline() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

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

  useEffect(() => {
    fetchLeads();
  }, []);

  const onDragEnd = async (result) => {
    const { destination, source, draggableId } = result;

    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    // Optimistically update UI
    const leadIndex = leads.findIndex(l => l.id === draggableId);
    if (leadIndex === -1) return;

    const newStage = destination.droppableId;
    
    // Create new array to trigger re-render
    const newLeads = [...leads];
    const updatedLead = { ...newLeads[leadIndex], PipelineStage: newStage };
    
    // Auto-set ContactedAt timestamp if moving to Contacted and it hasn't been set
    if (newStage === 'Contacted' && !updatedLead.ContactedAt) {
      updatedLead.ContactedAt = new Date().toISOString();
    }
    
    newLeads[leadIndex] = updatedLead;
    setLeads(newLeads);

    try {
      await axios.put(`http://localhost:3001/api/leads/${draggableId}`, {
        PipelineStage: newStage,
        ContactedAt: updatedLead.ContactedAt
      });
    } catch (err) {
      console.error('Failed to save pipeline stage:', err);
      // Revert on failure
      fetchLeads();
    }
  };

  const handleNotesChange = async (leadId, newNotes) => {
    // Optimistic update
    setLeads(leads.map(l => l.id === leadId ? { ...l, Notes: newNotes } : l));
    
    try {
      await axios.put(`http://localhost:3001/api/leads/${leadId}`, {
        Notes: newNotes
      });
    } catch (err) {
      console.error('Failed to save notes:', err);
    }
  };

  const handleNotesBlur = (e, leadId) => {
    handleNotesChange(leadId, e.target.value);
  };

  if (loading) return <div className="p-8 text-slate-400 flex items-center justify-center min-h-screen">Loading Pipeline...</div>;

  return (
    <div className="h-full flex flex-col pb-6 overflow-hidden">
      <header className="mb-6 flex-shrink-0">
        <h1 className="text-4xl font-extrabold tracking-tight text-white">Pipeline</h1>
        <p className="text-slate-400 mt-2">Manage your active conversations and deal flow.</p>
      </header>

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex gap-6 overflow-x-auto h-[calc(100vh-140px)] pb-4 items-start">
          {COLUMNS.map(column => {
            const columnLeads = leads.filter(l => (l.PipelineStage || 'New') === column.id);

            return (
              <div key={column.id} className="w-80 flex-shrink-0 flex flex-col bg-slate-800/40 rounded-2xl border border-slate-700 max-h-full">
                <div className={`p-4 font-bold border-b rounded-t-2xl ${column.color}`}>
                  {column.title} <span className="ml-2 text-sm opacity-70">({columnLeads.length})</span>
                </div>
                
                <Droppable droppableId={column.id}>
                  {(provided, snapshot) => (
                    <div 
                      ref={provided.innerRef} 
                      {...provided.droppableProps}
                      className={`flex-1 overflow-y-auto p-4 space-y-4 transition-colors ${snapshot.isDraggingOver ? 'bg-slate-800/60' : ''}`}
                    >
                      {columnLeads.map((lead, index) => (
                        <Draggable key={lead.id} draggableId={lead.id} index={index}>
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              className={`bg-slate-800 border border-slate-700 rounded-xl p-4 shadow-lg ${snapshot.isDragging ? 'ring-2 ring-blue-500 rotate-2 opacity-90' : 'hover:border-slate-500'}`}
                            >
                              <div className="flex justify-between items-start mb-2">
                                <h3 className="font-bold text-white truncate pr-2" title={lead.Businessname}>{lead.Businessname}</h3>
                                <span className={`flex-shrink-0 text-[10px] font-bold px-2 py-1 rounded-md ${lead.WebsiteScore > 7 ? 'bg-green-500/20 text-green-400' : lead.WebsiteScore > 4 ? 'bg-yellow-500/20 text-yellow-400' : 'bg-red-500/20 text-red-400'}`}>
                                  {lead.WebsiteScore}/10
                                </span>
                              </div>
                              <p className="text-xs text-slate-400 mb-3 truncate">{lead.Wilaya} • {lead.Niche}</p>
                              
                              <div className="mt-3">
                                <label className="text-[10px] uppercase font-bold text-slate-500 mb-1 block">Notes</label>
                                <textarea 
                                  defaultValue={lead.Notes || ''}
                                  onBlur={(e) => handleNotesBlur(e, lead.id)}
                                  placeholder="Add conversation notes..."
                                  className="w-full bg-slate-900/50 hover:bg-slate-900 border border-slate-700 text-xs text-slate-300 rounded p-2 focus:ring-1 focus:ring-blue-500 outline-none resize-none h-16 transition"
                                />
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            );
          })}
        </div>
      </DragDropContext>
    </div>
  );
}
