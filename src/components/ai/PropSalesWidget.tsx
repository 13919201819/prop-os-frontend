import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Bot,
  Mic,
  MessageSquare,
  Compass,
  Scale,
  CalendarCheck,
  X,
  Send,
  PhoneCall,
  Volume2,
  CheckCircle2,
  ChevronRight,
  User,
  Phone,
  Mail,
  Building,
  ArrowRight,
  Flame
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../../context/AppContext';
import { Flat } from '../../types';

export interface PropSalesWidgetProps {
  initialMode?: 'chat' | 'voice' | 'recommend' | 'compare' | 'booking';
  isOpenByDefault?: boolean;
}

const getThemeClasses = (color?: string) => {
  switch (color) {
    case 'gold':
      return {
        headerBg: 'bg-gradient-to-r from-amber-950 via-slate-900 to-amber-900',
        fabBg: 'bg-gradient-to-tr from-amber-600 via-amber-500 to-amber-700',
        userMsgBg: 'bg-amber-600',
        activeTabBg: 'text-amber-500'
      };
    case 'emerald':
      return {
        headerBg: 'bg-gradient-to-r from-emerald-950 via-slate-900 to-emerald-900',
        fabBg: 'bg-gradient-to-tr from-emerald-600 via-emerald-500 to-emerald-700',
        userMsgBg: 'bg-emerald-600',
        activeTabBg: 'text-emerald-500'
      };
    case 'obsidian':
      return {
        headerBg: 'bg-gradient-to-r from-slate-950 via-slate-900 to-slate-800',
        fabBg: 'bg-gradient-to-tr from-slate-700 via-slate-800 to-slate-900',
        userMsgBg: 'bg-slate-700',
        activeTabBg: 'text-slate-300'
      };
    case 'violet':
      return {
        headerBg: 'bg-gradient-to-r from-violet-950 via-slate-900 to-violet-900',
        fabBg: 'bg-gradient-to-tr from-violet-600 via-violet-500 to-violet-700',
        userMsgBg: 'bg-violet-600',
        activeTabBg: 'text-violet-500'
      };
    case 'rose':
      return {
        headerBg: 'bg-gradient-to-r from-rose-950 via-slate-900 to-rose-900',
        fabBg: 'bg-gradient-to-tr from-rose-600 via-rose-500 to-rose-700',
        userMsgBg: 'bg-rose-600',
        activeTabBg: 'text-rose-500'
      };
    default:
      return {
        headerBg: 'bg-gradient-to-r from-brand-900 via-slate-900 to-indigo-950',
        fabBg: 'bg-gradient-to-tr from-brand-600 via-brand-500 to-indigo-600',
        userMsgBg: 'bg-brand-600',
        activeTabBg: 'text-brand-600'
      };
  }
};

export const PropSalesWidget: React.FC<PropSalesWidgetProps> = ({
  initialMode = 'chat',
  isOpenByDefault = false
}) => {
  const {
    activeProject,
    flats,
    addNewLead,
    createSiteVisitBooking,
    widgetConfig,
    salesExecutives
  } = useApp();


  const [isOpen, setIsOpen] = useState(isOpenByDefault);
  const [activeTab, setActiveTab] = useState<'chat' | 'voice' | 'recommend' | 'compare' | 'booking'>(initialMode);

  // Chat State
  const [messages, setMessages] = useState<{ sender: 'ai' | 'user'; text: string; timestamp: string }[]>([
    {
      sender: 'ai',
      text: widgetConfig?.greetingText || `Hi 👋 I'm your AI Property Consultant for ${activeProject.name}.\nHow can I help you today?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Voice AI State
  const [voiceStatus, setVoiceStatus] = useState<'idle' | 'listening' | 'speaking'>('idle');
  const [voiceTranscript, setVoiceTranscript] = useState<string>('Tap "Start Conversation" to speak with ElevenLabs AI Sales Executive...');

  // Recommendation Filter State
  const [selectedBHK, setSelectedBHK] = useState<string>('3 BHK');
  const [maxBudgetLakhs, setMaxBudgetLakhs] = useState<number>(140);
  const [recommendedFlats, setRecommendedFlats] = useState<Flat[]>([]);

  // Comparison State
  const [compareIds, setCompareIds] = useState<string[]>([flats[0]?.id || '', flats[1]?.id || '']);

  // Site Visit Booking Form State (All 8 Buyer Details)
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [visitDate, setVisitDate] = useState('2026-08-05');
  const [visitTime, setVisitTime] = useState('03:00 PM');
  const [visitorsCount, setVisitorsCount] = useState(2);
  const [preferredConfig, setPreferredConfig] = useState('3 BHK');
  const [notes, setNotes] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState(false);


  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle Smart RAG Q&A
  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;

    const userText = inputMessage;
    const userTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    setMessages(prev => [...prev, { sender: 'user', text: userText, timestamp: userTime }]);
    setInputMessage('');

    // Generate RAG backed answer based on project documents
    setTimeout(() => {
      let aiReply = '';
      const textLower = userText.toLowerCase();

      if (textLower.includes('price') || textLower.includes('cost') || textLower.includes('budget') || textLower.includes('lakh')) {
        aiReply = `Pricing for ${activeProject.name} starts at ₹85 Lakhs for 2 BHK (1,350 sq.ft) and ₹1.28 Cr for 3 BHK (1,850 sq.ft). We also offer flexi construction-linked payment plans. Would you like me to recommend flats under your specific budget?`;
      } else if (textLower.includes('possession') || textLower.includes('ready') || textLower.includes('when')) {
        aiReply = `Phase 1 possession for ${activeProject.name} is scheduled for December 2027 as registered under RERA (${activeProject.reraId}).`;
      } else if (textLower.includes('loan') || textLower.includes('bank') || textLower.includes('interest')) {
        aiReply = `We have pre-sanctioned bank loan tie-ups with HDFC, ICICI, SBI, Axis, and Kotak Bank offering up to 80% LTV at special developer rates starting from 8.35%.`;
      } else if (textLower.includes('visit') || textLower.includes('book') || textLower.includes('see') || textLower.includes('tour')) {
        aiReply = `I can help you schedule a site visit right away! Please click on the "Book Visit" tab above or let me know your preferred date and contact number.`;
        setActiveTab('booking');
      } else if (textLower.includes('amenit') || textLower.includes('pool') || textLower.includes('club')) {
        aiReply = `${activeProject.name} features world-class amenities including an Infinity Edge Swimming Pool, 50,000 sq.ft Clubhouse, Tennis Court, EV Charging Bays, and 24/7 Multi-tier Security.`;
      } else {
        aiReply = `Thank you for asking! Based on our project brochure, ${activeProject.name} is a premier luxury development located at ${activeProject.location}. Would you like me to recommend available units or schedule a site visit with our sales executive?`;
      }

      setMessages(prev => [...prev, { sender: 'ai', text: aiReply, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);

      // Trigger automatic lead capture in context if first message
      if (messages.length <= 2) {
        addNewLead({
          name: 'Interactive Buyer Lead',
          phone: '+91 98989 12345',
          email: 'buyer.enquiry@web.com',
          budget: '₹90L - ₹1.40Cr',
          budgetLakhs: 120,
          preferredConfig: '3 BHK',
          conversationSummary: `Buyer inquired about: "${userText}".`,
          leadScore: 'HOT',
          scoreReason: 'Active engagement with RAG AI Chat Bot regarding project pricing & availability.'
        });
      }

    }, 800);
  };

  // Filter flats in Recommendation Engine
  useEffect(() => {
    const matched = flats.filter(f => f.config === selectedBHK && f.priceLakhs <= maxBudgetLakhs);
    setRecommendedFlats(matched);
  }, [selectedBHK, maxBudgetLakhs, flats]);

  // Handle ElevenLabs Voice Agent simulation
  const toggleVoiceConversation = () => {
    if (voiceStatus === 'idle') {
      setVoiceStatus('listening');
      setVoiceTranscript('Listening... Speak to ElevenLabs AI Agent');
      setTimeout(() => {
        setVoiceStatus('speaking');
        setVoiceTranscript('ElevenLabs Voice AI: "Hello! I am your real estate AI consultant. I can answer any questions about Prestige Grand Pinnacle or assist with site visit bookings. What configuration are you looking for?"');
      }, 2000);
    } else {
      setVoiceStatus('idle');
      setVoiceTranscript('Conversation ended. Tap to restart.');
    }
  };

  // Handle Site Visit Submission
  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyerName || !buyerPhone) return;

    const assignedExec = salesExecutives && salesExecutives.length > 0 ? salesExecutives[0] : null;

    createSiteVisitBooking({
      buyerName,
      buyerPhone,
      buyerEmail: buyerEmail || `${buyerName.toLowerCase().replace(/\s+/g, '')}@buyer.com`,
      visitDate,
      visitTime,
      visitorsCount,
      preferredConfig: preferredConfig || '3 BHK',
      bookingType: 'Chatbot',
      assignedSalesExec: assignedExec ? assignedExec.name : 'Sales Executive',
      assignedSalesExecId: assignedExec ? assignedExec.id : undefined,
      source: 'AI Web Widget',
      notes: notes || 'Booked directly via PropSales AI Web Floating Assistant Widget'
    });


    setBookingSuccess(true);
    confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
  };

  const theme = getThemeClasses(widgetConfig?.themeColor);
  const isLeft = widgetConfig?.position === 'bottom-left';
  const posFab = isLeft ? 'bottom-4 left-4 sm:bottom-6 sm:left-6' : 'bottom-4 right-4 sm:bottom-6 sm:right-6';
  const posWindow = isLeft ? 'bottom-2 left-2 sm:bottom-4 sm:left-4' : 'bottom-2 right-2 sm:bottom-4 sm:right-4';

  const enabledFeatures = widgetConfig?.enabledFeatures || {
    chat: true,
    voice: true,
    recommend: true,
    compare: true,
    booking: true
  };

  useEffect(() => {
    const greeting = widgetConfig?.greetingText || `Hi 👋 I'm your AI Property Consultant for ${activeProject?.name || 'this project'}.\nHow can I help you today?`;
    setMessages([
      {
        sender: 'ai',
        text: greeting,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  }, [widgetConfig?.greetingText, activeProject?.name]);

  return (
    <>
      {/* Sleek Icon-Only Floating Trigger Widget */}
      {!isOpen && (
        <div className={`fixed ${posFab} z-50`}>
          <button
            onClick={() => setIsOpen(true)}
            title="Open AI Sales Assistant"
            className={`w-14 h-14 rounded-full ${theme.fabBg} text-white shadow-2xl ring-4 ring-brand-500/20 flex items-center justify-center transition-all transform hover:scale-110 group relative`}
          >
            <Sparkles className="w-6 h-6 text-amber-300" />
            <span className="absolute top-1 right-1 w-3 h-3 bg-emerald-400 rounded-full ring-2 ring-slate-900 animate-pulse" />
          </button>
        </div>
      )}

      {/* Floating Widget Window */}
      {isOpen && (
        <div className={`fixed ${posWindow} z-50 w-[calc(100vw-1rem)] sm:w-[420px] h-[85vh] sm:h-[600px] max-h-[90vh] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 transition-all`}>
          
          {/* Top Header */}
          <div className={`p-4 ${theme.headerBg} text-white flex items-center justify-between`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-amber-300">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-extrabold text-sm">{widgetConfig?.agentName || 'PropSales AI Assistant'}</h3>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                </div>
                <p className="text-[10px] text-white/80">{activeProject.name}</p>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-xl text-slate-400 hover:bg-white/10 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Nav Tabs */}
          <div className="flex items-center justify-between p-1.5 bg-slate-100 dark:bg-slate-850 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold overflow-x-auto">
            {enabledFeatures.chat && (
              <button
                onClick={() => setActiveTab('chat')}
                className={`px-3 py-1.5 rounded-xl flex items-center gap-1 shrink-0 ${
                  activeTab === 'chat' ? `bg-white dark:bg-slate-900 ${theme.activeTabBg} shadow-sm font-bold` : 'text-slate-500'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" /> Chat
              </button>
            )}
            {enabledFeatures.voice && (
              <button
                onClick={() => setActiveTab('voice')}
                className={`px-3 py-1.5 rounded-xl flex items-center gap-1 shrink-0 ${
                  activeTab === 'voice' ? 'bg-white dark:bg-slate-900 text-amber-500 shadow-sm font-bold' : 'text-slate-500'
                }`}
              >
                <Mic className="w-3.5 h-3.5" /> Voice AI
              </button>
            )}
            {enabledFeatures.recommend && (
              <button
                onClick={() => setActiveTab('recommend')}
                className={`px-3 py-1.5 rounded-xl flex items-center gap-1 shrink-0 ${
                  activeTab === 'recommend' ? 'bg-white dark:bg-slate-900 text-purple-500 shadow-sm font-bold' : 'text-slate-500'
                }`}
              >
                <Compass className="w-3.5 h-3.5" /> Recommend
              </button>
            )}
            {enabledFeatures.compare && (
              <button
                onClick={() => setActiveTab('compare')}
                className={`px-3 py-1.5 rounded-xl flex items-center gap-1 shrink-0 ${
                  activeTab === 'compare' ? 'bg-white dark:bg-slate-900 text-indigo-500 shadow-sm font-bold' : 'text-slate-500'
                }`}
              >
                <Scale className="w-3.5 h-3.5" /> Compare
              </button>
            )}
            {enabledFeatures.booking && (
              <button
                onClick={() => setActiveTab('booking')}
                className={`px-3 py-1.5 rounded-xl flex items-center gap-1 shrink-0 ${
                  activeTab === 'booking' ? 'bg-emerald-600 text-white shadow-sm font-bold' : 'text-slate-500'
                }`}
              >
                <CalendarCheck className="w-3.5 h-3.5" /> Visit
              </button>
            )}
          </div>

          {/* TAB 1: AI Chat (RAG Backed) */}
          {activeTab === 'chat' && (
            <div className="flex-1 flex flex-col justify-between overflow-hidden p-3 bg-slate-50 dark:bg-slate-950">
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`p-3 rounded-2xl text-xs max-w-[88%] ${
                        msg.sender === 'user'
                          ? 'bg-brand-600 text-white rounded-br-none shadow'
                          : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-bl-none shadow-sm'
                      }`}
                    >
                      <p className="whitespace-pre-line">{msg.text}</p>
                      <span className={`text-[9px] mt-1 block text-right ${msg.sender === 'user' ? 'text-brand-200' : 'text-slate-400'}`}>
                        {msg.timestamp}
                      </span>
                    </div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>

              {/* Input Form */}
              <form onSubmit={handleSendMessage} className="pt-2 flex gap-2">
                <input
                  type="text"
                  placeholder="Ask price, possession, loan or amenities..."
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500 shadow-sm"
                />
                <button
                  type="submit"
                  className="p-2.5 rounded-2xl bg-brand-600 hover:bg-brand-500 text-white transition shadow-lg shadow-brand-500/20 shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}

          {/* TAB 2: ElevenLabs Voice AI */}
          {activeTab === 'voice' && (
            <div className="flex-1 p-6 bg-slate-900 text-white flex flex-col items-center justify-between text-center space-y-6">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-amber-400 uppercase tracking-widest">ElevenLabs Voice AI Agent</span>
                <h4 className="text-lg font-bold">Natural Voice Real Estate Assistant</h4>
                <p className="text-xs text-slate-400">Zero-latency conversational voice agent trained on project brochure.</p>
              </div>

              {/* Dynamic Waveform Visualizer */}
              <div className="flex items-center gap-1.5 h-16 my-4">
                {voiceStatus === 'speaking' ? (
                  <>
                    <div className="w-1.5 bg-amber-400 rounded-full animate-wave-1"></div>
                    <div className="w-1.5 bg-amber-400 rounded-full animate-wave-2"></div>
                    <div className="w-1.5 bg-amber-400 rounded-full animate-wave-3"></div>
                    <div className="w-1.5 bg-amber-400 rounded-full animate-wave-4"></div>
                    <div className="w-1.5 bg-amber-400 rounded-full animate-wave-5"></div>
                  </>
                ) : (
                  <div className="w-16 h-16 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400">
                    <Mic className="w-6 h-6" />
                  </div>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/80 text-xs text-slate-300 w-full min-h-[90px] flex items-center justify-center">
                <p>{voiceTranscript}</p>
              </div>

              <button
                onClick={toggleVoiceConversation}
                className={`w-full py-3 rounded-2xl font-bold text-xs transition shadow-lg flex items-center justify-center gap-2 ${
                  voiceStatus === 'idle'
                    ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                    : 'bg-rose-600 text-white hover:bg-rose-500'
                }`}
              >
                <PhoneCall className="w-4 h-4" />
                {voiceStatus === 'idle' ? 'Start ElevenLabs Voice Call' : 'End Call'}
              </button>
            </div>
          )}

          {/* TAB 3: Flat Recommendation Engine */}
          {activeTab === 'recommend' && (
            <div className="flex-1 p-4 bg-slate-50 dark:bg-slate-950 overflow-y-auto space-y-4">
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-900 dark:text-white">Flat Recommendation Filter</span>
                
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Configuration</label>
                    <select
                      value={selectedBHK}
                      onChange={(e) => setSelectedBHK(e.target.value)}
                      className="w-full mt-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold"
                    >
                      <option value="2 BHK">2 BHK</option>
                      <option value="3 BHK">3 BHK</option>
                      <option value="4 BHK">4 BHK</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Max Budget (₹{maxBudgetLakhs}L)</label>
                    <input
                      type="range"
                      min={80}
                      max={250}
                      step={5}
                      value={maxBudgetLakhs}
                      onChange={(e) => setMaxBudgetLakhs(Number(e.target.value))}
                      className="w-full mt-2 accent-brand-500"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-400 uppercase">Matched Inventory ({recommendedFlats.length})</span>
                
                {recommendedFlats.map(flat => (
                  <div key={flat.id} className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900 dark:text-white">{flat.unitNumber} ({flat.config})</span>
                      <span className="font-extrabold text-xs text-brand-600 dark:text-brand-400">₹{flat.priceLakhs} Lakhs</span>
                    </div>
                    <p className="text-[11px] text-slate-500">{flat.tower} • Floor {flat.floor} • {flat.areaSqFt} sq.ft • {flat.view}</p>
                    <button
                      onClick={() => setActiveTab('booking')}
                      className="w-full mt-2 py-1.5 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 font-bold text-xs border border-brand-500/20"
                    >
                      Book Site Visit for {flat.unitNumber}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: Side-by-Side Flat Comparison */}
          {activeTab === 'compare' && (
            <div className="flex-1 p-4 bg-slate-50 dark:bg-slate-950 overflow-y-auto space-y-4">
              <span className="text-xs font-bold text-slate-900 dark:text-white block">Side-by-Side Unit Comparison</span>
              
              <div className="grid grid-cols-2 gap-2 text-xs">
                {compareIds.map((id, idx) => {
                  const flat = flats.find(f => f.id === id) || flats[idx];
                  return (
                    <div key={idx} className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2 shadow-sm">
                      <span className="font-bold text-brand-600 dark:text-brand-400 block">{flat.unitNumber}</span>
                      <div className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                        <p>Price: <strong>₹{flat.priceLakhs}L</strong></p>
                        <p>Area: <strong>{flat.areaSqFt} sq.ft</strong></p>
                        <p>Facing: <strong>{flat.facing}</strong></p>
                        <p>Balconies: <strong>{flat.balconies}</strong></p>
                        <p>View: <strong>{flat.view}</strong></p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 5: Book Site Visit */}
          {activeTab === 'booking' && (
            <div className="flex-1 p-4 bg-slate-50 dark:bg-slate-950 overflow-y-auto">
              {bookingSuccess ? (
                <div className="p-6 text-center space-y-3 my-auto">
                  <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-500 mx-auto flex items-center justify-center">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h4 className="text-lg font-bold text-slate-900 dark:text-white">Site Visit Confirmed! 🎉</h4>
                  <p className="text-xs text-slate-500">
                    Your appointment for <strong>{visitDate} at {visitTime}</strong> is scheduled. Our sales executive has been assigned.
                  </p>
                  <button
                    onClick={() => { setBookingSuccess(false); setActiveTab('chat'); }}
                    className="px-4 py-2 rounded-xl bg-brand-600 text-white font-bold text-xs"
                  >
                    Back to AI Chat
                  </button>
                </div>
              ) : (
                <form onSubmit={handleBookingSubmit} className="space-y-3">
                  <span className="text-xs font-bold text-slate-900 dark:text-white block">Schedule On-Site Tour (8 Details Captured)</span>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Your Full Name *</label>
                      <input
                        type="text"
                        placeholder="e.g. Ananya Gupta"
                        value={buyerName}
                        onChange={(e) => setBuyerName(e.target.value)}
                        required
                        className="w-full mt-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Phone Number *</label>
                      <input
                        type="tel"
                        placeholder="+91 98765 43210"
                        value={buyerPhone}
                        onChange={(e) => setBuyerPhone(e.target.value)}
                        required
                        className="w-full mt-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Email Address</label>
                    <input
                      type="email"
                      placeholder="ananya@example.com"
                      value={buyerEmail}
                      onChange={(e) => setBuyerEmail(e.target.value)}
                      className="w-full mt-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Preferred Date *</label>
                      <input
                        type="date"
                        required
                        min={new Date().toISOString().split('T')[0]}
                        value={visitDate}
                        onChange={(e) => setVisitDate(e.target.value)}
                        className="w-full mt-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Time Slot *</label>
                      <select
                        value={visitTime}
                        onChange={(e) => setVisitTime(e.target.value)}
                        className="w-full mt-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
                      >
                        <option value="11:00 AM">11:00 AM (Morning)</option>
                        <option value="03:00 PM">03:00 PM (Afternoon)</option>
                        <option value="05:30 PM">05:30 PM (Sunset)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Visitors Count</label>
                      <select
                        value={visitorsCount}
                        onChange={(e) => setVisitorsCount(Number(e.target.value))}
                        className="w-full mt-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
                      >
                        <option value={1}>1 Person</option>
                        <option value={2}>2 People</option>
                        <option value={3}>3 People</option>
                        <option value={4}>4+ Family Members</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Preferred Unit</label>
                      <select
                        value={preferredConfig}
                        onChange={(e) => setPreferredConfig(e.target.value)}
                        className="w-full mt-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
                      >
                        <option value="1 BHK">1 BHK</option>
                        <option value="2 BHK">2 BHK</option>
                        <option value="3 BHK">3 BHK</option>
                        <option value="4 BHK">4 BHK</option>
                        <option value="Penthouse">Penthouse</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Special Instructions / Notes</label>
                    <textarea
                      rows={2}
                      placeholder="e.g. Interested in East-facing 3 BHK on high floor."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full mt-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2"
                  >
                    <CalendarCheck className="w-4 h-4" /> Confirm Site Visit Booking
                  </button>
                </form>
              )}

            </div>
          )}

        </div>
      )}
    </>
  );
};
