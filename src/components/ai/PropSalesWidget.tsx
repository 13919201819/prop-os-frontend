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
  Flame,
  FileText
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { WhatsAppIcon } from '../common/WhatsAppIcon';
import { useApp } from '../../context/AppContext';
import { Flat } from '../../types';
import { API_BASE_URL, apiService } from '../../lib/api';
import {
  validateEmail,
  validatePhone,
  sanitizePhoneInput,
  blockNonPhoneKeyDown,
  buildWhatsAppUrl,
  formatWhatsAppDigits,
  getContrastTextColor,
} from '../../lib/validators';

export interface PropSalesWidgetProps {
  initialMode?: 'chat' | 'voice' | 'recommend' | 'compare' | 'booking';
  isOpenByDefault?: boolean;
}

const getThemeClasses = (color?: string) => {
  switch (color) {
    case 'gold':
      return {
        hex: '#d97706',
        headerBg: 'bg-gradient-to-r from-amber-950 via-slate-900 to-amber-900',
        fabBg: 'bg-gradient-to-tr from-amber-600 via-amber-500 to-amber-700',
        userMsgBg: 'bg-amber-600',
        activeTabBg: 'text-amber-500'
      };
    case 'emerald':
      return {
        hex: '#059669',
        headerBg: 'bg-gradient-to-r from-emerald-950 via-slate-900 to-emerald-900',
        fabBg: 'bg-gradient-to-tr from-emerald-600 via-emerald-500 to-emerald-700',
        userMsgBg: 'bg-emerald-600',
        activeTabBg: 'text-emerald-500'
      };
    case 'obsidian':
      return {
        hex: '#334155',
        headerBg: 'bg-gradient-to-r from-slate-950 via-slate-900 to-slate-800',
        fabBg: 'bg-gradient-to-tr from-slate-700 via-slate-800 to-slate-900',
        userMsgBg: 'bg-slate-700',
        activeTabBg: 'text-slate-300'
      };
    case 'violet':
      return {
        hex: '#7c3aed',
        headerBg: 'bg-gradient-to-r from-violet-950 via-slate-900 to-violet-900',
        fabBg: 'bg-gradient-to-tr from-violet-600 via-violet-500 to-violet-700',
        userMsgBg: 'bg-violet-600',
        activeTabBg: 'text-violet-500'
      };
    case 'rose':
      return {
        hex: '#e11d48',
        headerBg: 'bg-gradient-to-r from-rose-950 via-slate-900 to-rose-900',
        fabBg: 'bg-gradient-to-tr from-rose-600 via-rose-500 to-rose-700',
        userMsgBg: 'bg-rose-600',
        activeTabBg: 'text-rose-500'
      };
    default:
      return {
        hex: '#0284c7',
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
    activeTenant,
    flats,
    fetchInitialData,
    createSiteVisitBooking,
    widgetConfig,
    salesExecutives
  } = useApp();


  const [isOpen, setIsOpen] = useState(isOpenByDefault);
  const [activeTab, setActiveTab] = useState<'chat' | 'voice' | 'recommend' | 'compare' | 'booking'>(initialMode);

  const getOrCreateSessionId = () => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('propsales_widget_session_id');
      if (saved && saved.length > 8) return saved;
      const next = crypto.randomUUID();
      localStorage.setItem('propsales_widget_session_id', next);
      return next;
    }
    return crypto.randomUUID();
  };

  const widgetSessionId = useRef<string>(getOrCreateSessionId());
  const defaultGreeting =
    widgetConfig?.greetingText ||
    `Hi 👋 Welcome to ${activeProject?.name ? `${activeProject.name} Sales Desk` : 'Real Estate Concierge'}.\nHow can I help you with property details, floor plans, pricing, or connecting with a human advisor today?`;

  const [messages, setMessages] = useState<{ sender: 'ai' | 'user' | 'human_agent'; text: string; timestamp: string; senderName?: string }[]>([
    {
      sender: 'ai',
      text: defaultGreeting,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [hitlStatus, setHitlStatus] = useState<'ai' | 'pending_human' | 'human_active'>('ai');
  const [assignedExecutive, setAssignedExecutive] = useState<{ name?: string; role?: string; phone?: string } | null>(null);
  const [stmContext, setStmContext] = useState<{ buyer_name?: string; preferred_config?: string; budget_hint?: string }>({});
  const [escalatingHuman, setEscalatingHuman] = useState(false);

  React.useEffect(() => {
    const nextGreeting = widgetConfig?.greetingText?.trim();
    if (!nextGreeting) return;
    setMessages(prev => {
      if (prev.length === 0) {
        return [{
          sender: 'ai',
          text: nextGreeting,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }];
      }
      if (prev[0]?.sender === 'ai' && prev[0].text !== nextGreeting) {
        const updated = [...prev];
        updated[0] = { ...updated[0], text: nextGreeting };
        return updated;
      }
      return prev;
    });
  }, [widgetConfig?.greetingText]);

  React.useEffect(() => {
    const feats = widgetConfig?.enabledFeatures;
    if (!feats) return;
    const isTabEnabled = (tab: 'chat' | 'voice' | 'recommend' | 'compare' | 'booking') => {
      if (tab === 'chat') return feats.chat !== false;
      if (tab === 'voice') return feats.voice !== false;
      if (tab === 'recommend') return feats.recommend !== false;
      if (tab === 'compare') return feats.compare !== false;
      if (tab === 'booking') return feats.booking !== false;
      return true;
    };
    if (!isTabEnabled(activeTab)) {
      const order: ('chat' | 'voice' | 'recommend' | 'compare' | 'booking')[] = ['chat', 'voice', 'recommend', 'compare', 'booking'];
      const firstEnabled = order.find(t => isTabEnabled(t));
      if (firstEnabled) setActiveTab(firstEnabled);
    }
  }, [widgetConfig?.enabledFeatures, activeTab]);
  const [inputMessage, setInputMessage] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [bookingValidationError, setBookingValidationError] = useState<string | null>(null);
  const [configuredWaPhone, setConfiguredWaPhone] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;
    async function loadWaPhone() {
      const cfg = await apiService.getWhatsAppConfig(activeTenant?.id);
      if (mounted && cfg?.phone_number !== undefined) {
        setConfiguredWaPhone((cfg.phone_number || '').trim());
      }
    }
    loadWaPhone();

    const onWaUpdate = (e: Event) => {
      const cfg = (e as CustomEvent)?.detail?.config;
      if (cfg?.phone_number !== undefined) {
        setConfiguredWaPhone((cfg.phone_number || '').trim());
      } else {
        loadWaPhone();
      }
    };
    window.addEventListener('propos:whatsapp-config-updated', onWaUpdate);
    return () => {
      mounted = false;
      window.removeEventListener('propos:whatsapp-config-updated', onWaUpdate);
    };
  }, [activeTenant?.id]);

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
  const [visitDate, setVisitDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [visitTime, setVisitTime] = useState('03:00 PM');
  const [visitorsCount, setVisitorsCount] = useState(2);
  const [preferredConfig, setPreferredConfig] = useState('3 BHK');
  const [notes, setNotes] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState(false);


  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const syncSessionFromServer = React.useCallback(async () => {
    try {
      const state = await apiService.getChatSession(widgetSessionId.current, activeTenant?.id);
      if (state?.hitl_status) {
        setHitlStatus(state.hitl_status);
      }
      if (state?.assigned_executive) {
        setAssignedExecutive(state.assigned_executive);
      }
      if (state?.context) {
        setStmContext(state.context);
        if (state.context.visit_date) setVisitDate(state.context.visit_date);
        if (state.context.visit_time) setVisitTime(state.context.visit_time);
        if (state.context.buyer_name) setBuyerName(prev => prev || state.context.buyer_name);
        if (state.context.buyer_phone) setBuyerPhone(prev => prev || state.context.buyer_phone);
        if (state.context.buyer_email) setBuyerEmail(prev => prev || state.context.buyer_email);
      }
      if (Array.isArray(state?.messages) && state.messages.length > 0) {
        const mapped = state.messages.map((m: any) => ({
          sender: (m.role === 'user' ? 'user' : m.role === 'human_agent' ? 'human_agent' : 'ai') as 'ai' | 'user' | 'human_agent',
          text: m.content,
          senderName: m.sender_name || undefined,
          timestamp: m.timestamp
            ? new Date(m.timestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        }));
        setMessages([
          {
            sender: 'ai',
            text: defaultGreeting,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
          ...mapped,
        ]);
      }
    } catch {
      // Offline/cold start safe fallback
    }
  }, [activeTenant?.id, defaultGreeting]);

  // Hydrate short-term conversation memory when widget opens
  useEffect(() => {
    if (isOpen) {
      syncSessionFromServer();
    }
  }, [isOpen, syncSessionFromServer]);

  // Live Human-in-the-Loop polling when awaiting or chatting with a Sales Executive
  useEffect(() => {
    if (!isOpen || hitlStatus === 'ai') return;
    const pollId = setInterval(() => {
      syncSessionFromServer();
    }, 3000);
    return () => clearInterval(pollId);
  }, [isOpen, hitlStatus, syncSessionFromServer]);

  const handleRequestHumanHandoff = async () => {
    if (escalatingHuman) return;
    setEscalatingHuman(true);
    try {
      const res = await apiService.escalateChatToHuman({
        sessionId: widgetSessionId.current,
        tenantId: activeTenant?.id,
        buyerName: buyerName || stmContext.buyer_name,
        buyerPhone: buyerPhone,
        reason: 'buyer_requested_human',
      });
      setHitlStatus('pending_human');
      if (res?.assigned_executive) {
        setAssignedExecutive(res.assigned_executive);
      }
      if (res?.context) {
        setStmContext(res.context);
      }
      setMessages(prev => [
        ...prev,
        {
          sender: 'ai',
          text:
            res?.reply ||
            'I have connected you with our Human Sales Executive along with our conversation summary. Feel free to keep typing here!',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setEscalatingHuman(false);
    }
  };

  const handleResetChatSession = async () => {
    await apiService.clearChatSession(widgetSessionId.current);
    const nextId = crypto.randomUUID();
    widgetSessionId.current = nextId;
    if (typeof window !== 'undefined') {
      localStorage.setItem('propsales_widget_session_id', nextId);
    }
    setHitlStatus('ai');
    setAssignedExecutive(null);
    setStmContext({});
    setMessages([
      {
        sender: 'ai',
        text: defaultGreeting,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  // Handle Smart RAG Q&A via Hybrid BM25 + Vector + STM + Human-in-the-Loop Streaming
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() || isStreaming) return;

    const userText = inputMessage;
    const userTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    setMessages(prev => [
      ...prev,
      { sender: 'user', text: userText, timestamp: userTime },
      { sender: 'ai', text: '', timestamp: userTime }
    ]);
    setInputMessage('');
    setIsStreaming(true);

    try {
      await apiService.sendChatMessageStream(
        userText,
        (token) => {
          setMessages(prev => {
            const copy = [...prev];
            const lastMsg = copy[copy.length - 1];
            if (lastMsg && lastMsg.sender === 'ai') {
              copy[copy.length - 1] = {
                ...lastMsg,
                text: lastMsg.text + token
              };
            }
            return copy;
          });
        },
        (meta) => {
          if (meta?.hitl_status) {
            setHitlStatus(meta.hitl_status);
          }
          if (meta?.assigned_executive) {
            setAssignedExecutive(meta.assigned_executive);
          }
          if (meta?.stm_context) {
            setStmContext(meta.stm_context);
          }
          if (meta?.lead_captured && meta?.captured_lead) {
            fetchInitialData().catch(() => {});
          }
        },
        widgetSessionId.current,
        activeTenant?.id,
        activeProject?.id
      );
    } catch (err) {
      setMessages(prev => {
        const copy = [...prev];
        const lastMsg = copy[copy.length - 1];
        if (lastMsg && lastMsg.sender === 'ai' && !lastMsg.text) {
          copy[copy.length - 1] = {
            ...lastMsg,
            text: `Thank you for asking! Based on our project brochure, ${activeProject.name} is a premier luxury development located at ${activeProject.location}.`
          };
        }
        return copy;
      });
    } finally {
      setIsStreaming(false);
    }
  };

  // Filter flats in Recommendation Engine
  useEffect(() => {
    const matched = flats.filter(f => f.config === selectedBHK && f.priceLakhs <= maxBudgetLakhs);
    setRecommendedFlats(matched);
  }, [selectedBHK, maxBudgetLakhs, flats]);

  // Audio & MediaRecorder refs for Voice AI
  const widgetRecorderRef = useRef<MediaRecorder | null>(null);
  const widgetAudioChunksRef = useRef<Blob[]>([]);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);

  // Play Base64 Audio helper
  const playAudioPayload = (b64Audio: string, mimeType: string = 'audio/wav'): Promise<void> => {
    return new Promise((resolve) => {
      try {
        if (activeAudioRef.current) {
          activeAudioRef.current.pause();
          activeAudioRef.current = null;
        }
        const audio = new Audio(`data:${mimeType};base64,${b64Audio}`);
        activeAudioRef.current = audio;
        audio.onended = () => {
          setVoiceStatus('idle');
          resolve();
        };
        audio.onerror = () => {
          setVoiceStatus('idle');
          resolve();
        };
        audio.play().catch((err) => {
          console.warn('Audio play notice:', err);
          setVoiceStatus('idle');
          resolve();
        });
      } catch (err) {
        setVoiceStatus('idle');
        resolve();
      }
    });
  };

  // Real Speech-to-Speech (STT -> RAG -> OpenRouter TTS)
  const toggleVoiceConversation = async () => {
    if (voiceStatus === 'idle') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        try {
          const recognition = new SpeechRecognition();
          recognition.lang = 'en-US';
          recognition.interimResults = false;
          recognition.maxAlternatives = 1;

          setVoiceStatus('listening');
          setVoiceTranscript('Listening... Speak your question about pricing, floor plans, or site visits.');

          recognition.onresult = async (event: any) => {
            const userSpeech = event.results[0][0].transcript;
            setVoiceStatus('speaking');
            setVoiceTranscript(`You: "${userSpeech}"\n\nAI (OpenRouter): Thinking & synthesizing speech...`);

            try {
              // 1. RAG Chat Answer with shared Short-Term Memory session
              const chatRes = await apiService.sendChatMessage(userSpeech, [], activeProject?.id, widgetSessionId.current, activeTenant?.id);
              const replyText = chatRes?.reply || "PropOS AI Sales Executive is ready to assist you.";
              setVoiceTranscript(`You: "${userSpeech}"\n\nAI: ${replyText}`);

              // 2. OpenRouter TTS Audio Synthesis with ultra-fast 2.5s timeout & native speech fallback
              const ttsPromise = apiService.synthesizeSpeech(replyText);
              const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve(null), 2500));
              const ttsRes: any = await Promise.race([ttsPromise, timeoutPromise]);

              if (ttsRes?.audio_base64) {
                await playAudioPayload(ttsRes.audio_base64, ttsRes.audio_mime_type || 'audio/wav');
              } else if ('speechSynthesis' in window) {
                // Instant zero-latency native Web Speech fallback
                window.speechSynthesis.cancel();
                const spokenText = replyText.replace(/[*#`]/g, '').slice(0, 180);
                const utterance = new SpeechSynthesisUtterance(spokenText);
                utterance.rate = 1.05;
                utterance.pitch = 1.0;
                utterance.onend = () => setVoiceStatus('idle');
                utterance.onerror = () => setVoiceStatus('idle');
                window.speechSynthesis.speak(utterance);
              } else {
                setVoiceStatus('idle');
              }
            } catch (e) {
              setVoiceTranscript(`You: "${userSpeech}"\n\nAI: Connection complete.`);
              setVoiceStatus('idle');
            }
          };

          recognition.onerror = () => {
            setVoiceStatus('idle');
            setVoiceTranscript('Voice input paused. Tap button to speak again.');
          };

          recognition.start();
          return;
        } catch (e) {
          console.log('Web Speech API fallback to media recorder:', e);
        }
      }

      // MediaRecorder Fallback -> Speech-To-Speech Endpoint
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        widgetAudioChunksRef.current = [];
        const recorder = new MediaRecorder(stream);

        recorder.ondataavailable = (event) => {
          if (event.data.size > 0) widgetAudioChunksRef.current.push(event.data);
        };

        recorder.onstop = async () => {
          const audioBlob = new Blob(widgetAudioChunksRef.current, { type: 'audio/webm' });
          setVoiceStatus('speaking');
          setVoiceTranscript('Transcribing & synthesizing OpenRouter voice response...');

          try {
            const data = await apiService.sendSpeechToSpeech(audioBlob);
            if (data?.reply) {
              setVoiceTranscript(`You: "${data.transcription}"\n\nAI: ${data.reply}`);
              if (data.audio_base64) {
                await playAudioPayload(data.audio_base64, data.audio_mime_type || 'audio/wav');
              } else {
                setVoiceStatus('idle');
              }
            } else {
              setVoiceTranscript('Voice assistant active. Tap to speak again.');
              setVoiceStatus('idle');
            }
          } catch (err) {
            setVoiceTranscript('Speech AI ready.');
            setVoiceStatus('idle');
          }
        };

        recorder.start();
        widgetRecorderRef.current = recorder;
        setVoiceStatus('listening');
        setVoiceTranscript('Listening... Speak your question about pricing, floor plans, or amenities.');
      } catch (err) {
        setVoiceStatus('idle');
        setVoiceTranscript('Microphone permission required. Please allow mic access in browser.');
      }
    } else if (voiceStatus === 'listening') {
      if (widgetRecorderRef.current) {
        widgetRecorderRef.current.stop();
        widgetRecorderRef.current.stream.getTracks().forEach((track: MediaStreamTrack) => track.stop());
      } else {
        setVoiceStatus('idle');
      }
    } else {
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
        activeAudioRef.current = null;
      }
      setVoiceStatus('idle');
      setVoiceTranscript('Conversation reset. Tap button to speak again.');
    }
  };

  // Handle Site Visit Submission
  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBookingValidationError(null);
    if (!buyerName.trim()) {
      setBookingValidationError('Your full name is required.');
      return;
    }

    const phoneRes = validatePhone(buyerPhone, { required: true, label: 'Phone number' });
    if (!phoneRes.valid) {
      setBookingValidationError(phoneRes.error || 'Please enter a valid 10-digit mobile number.');
      return;
    }
    const emailRes = validateEmail(buyerEmail, { required: false, label: 'Email address' });
    if (!emailRes.valid) {
      setBookingValidationError(emailRes.error || 'Please enter a valid email address.');
      return;
    }

    const assignedExec = salesExecutives && salesExecutives.length > 0 ? salesExecutives[0] : null;

    createSiteVisitBooking({
      buyerName: buyerName.trim(),
      buyerPhone: phoneRes.normalized,
      buyerEmail: emailRes.normalized || `${buyerName.trim().toLowerCase().replace(/\s+/g, '')}@buyer.com`,
      visitDate,
      visitTime,
      visitorsCount,
      preferredConfig: preferredConfig || '3 BHK',
      bookingType: 'Chatbot',
      assignedSalesExec: assignedExec ? assignedExec.name : 'Sales Executive',
      assignedSalesExecId: assignedExec ? assignedExec.id : undefined,
      source: 'AI Web Widget',
      notes: notes || 'Booked directly via PropOS AI Web Floating Assistant Widget'
    });


    setBookingSuccess(true);
    confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
  };

  const theme = getThemeClasses(widgetConfig?.themeColor);
  const activeHex = /^#[0-9A-Fa-f]{6}$/.test(widgetConfig?.primaryHex || '')
    ? widgetConfig!.primaryHex
    : theme.hex;
  const onActiveText = getContrastTextColor(activeHex);
  const waDigits = formatWhatsAppDigits(configuredWaPhone);
  const widgetWaUrl = buildWhatsAppUrl(
    configuredWaPhone,
    `Hi! I have an enquiry about ${activeProject?.name || 'your project'}.`
  );
  const widgetCallHref = waDigits
    ? `tel:+${waDigits}`
    : assignedExecutive?.phone
      ? `tel:${assignedExecutive.phone}`
      : null;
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
            style={{
              backgroundColor: activeHex,
              color: onActiveText,
              boxShadow: `0 12px 30px -6px ${activeHex}80`,
            }}
            className="w-14 h-14 rounded-full shadow-2xl ring-4 ring-white/20 flex items-center justify-center transition-all transform hover:scale-110 group relative"
          >
            <Sparkles className="w-6 h-6" style={{ color: onActiveText }} />
            <span className="absolute top-1 right-1 w-3 h-3 bg-emerald-400 rounded-full ring-2 ring-slate-900 animate-pulse" />
          </button>
        </div>
      )}

      {/* Floating Widget Window */}
      {isOpen && (
        <div className={`fixed ${posWindow} z-[60] w-[calc(100vw-1rem)] sm:w-[420px] h-[85vh] sm:h-[600px] max-h-[90vh] rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 transition-all`}>

          {/* Top Header */}
          <div
            className="p-4 flex items-center justify-between transition-colors"
            style={{ backgroundColor: activeHex, color: onActiveText }}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center">
                <Sparkles className="w-5 h-5" style={{ color: onActiveText }} />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-extrabold text-sm">{widgetConfig?.agentName || 'PropOS AI Assistant'}</h3>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                </div>
                <p className="text-[10px] opacity-85">{activeProject?.name || 'No Active Project'}</p>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-xl hover:bg-white/15 transition"
              style={{ color: onActiveText }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Nav Tabs */}
          <div className="flex items-center justify-between p-1.5 bg-slate-100 dark:bg-slate-850 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold overflow-x-auto">
            {enabledFeatures.chat && (
              <button
                onClick={() => setActiveTab('chat')}
                style={activeTab === 'chat' ? { color: activeHex } : undefined}
                className={`px-3 py-1.5 rounded-xl flex items-center gap-1 shrink-0 ${activeTab === 'chat' ? 'bg-white dark:bg-slate-900 shadow-sm font-bold' : 'text-slate-500'
                  }`}
              >
                <MessageSquare className="w-3.5 h-3.5" /> Chat
              </button>
            )}
            {enabledFeatures.voice && (
              <button
                onClick={() => setActiveTab('voice')}
                className={`px-3 py-1.5 rounded-xl flex items-center gap-1 shrink-0 ${activeTab === 'voice' ? 'bg-white dark:bg-slate-900 text-amber-500 shadow-sm font-bold' : 'text-slate-500'
                  }`}
              >
                <Mic className="w-3.5 h-3.5" /> Voice AI
              </button>
            )}
            {enabledFeatures.recommend && (
              <button
                onClick={() => setActiveTab('recommend')}
                className={`px-3 py-1.5 rounded-xl flex items-center gap-1 shrink-0 ${activeTab === 'recommend' ? 'bg-white dark:bg-slate-900 text-purple-500 shadow-sm font-bold' : 'text-slate-500'
                  }`}
              >
                <Compass className="w-3.5 h-3.5" /> Recommend
              </button>
            )}
            {enabledFeatures.compare && (
              <button
                onClick={() => setActiveTab('compare')}
                className={`px-3 py-1.5 rounded-xl flex items-center gap-1 shrink-0 ${activeTab === 'compare' ? 'bg-white dark:bg-slate-900 text-indigo-500 shadow-sm font-bold' : 'text-slate-500'
                  }`}
              >
                <Scale className="w-3.5 h-3.5" /> Compare
              </button>
            )}
            {enabledFeatures.booking && (
              <button
                onClick={() => setActiveTab('booking')}
                className={`px-3 py-1.5 rounded-xl flex items-center gap-1 shrink-0 ${activeTab === 'booking' ? 'bg-emerald-600 text-white shadow-sm font-bold' : 'text-slate-500'
                  }`}
              >
                <CalendarCheck className="w-3.5 h-3.5" /> Visit
              </button>
            )}
          </div>

          {/* TAB 1: Human-like AI Chat with Short-Term Memory & HITL */}
          {activeTab === 'chat' && (
            <div className="flex-1 flex flex-col justify-between overflow-hidden p-3 bg-slate-50 dark:bg-slate-950">
              {/* Short-Term Memory & Human-in-the-Loop Status Bar */}
              <div className="mb-2 px-3 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[10px]">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      hitlStatus === 'human_active'
                        ? 'bg-emerald-500 animate-pulse'
                        : hitlStatus === 'pending_human'
                          ? 'bg-amber-500 animate-pulse'
                          : 'bg-sky-500'
                    }`}
                  />
                  <span className="font-bold text-slate-700 dark:text-slate-200 truncate">
                    {hitlStatus === 'human_active'
                      ? `Live Human: ${assignedExecutive?.name || 'Sales Executive'}`
                      : hitlStatus === 'pending_human'
                        ? `Connecting ${assignedExecutive?.name || 'Sales Exec'}...`
                        : 'AI Concierge • Memory Active'}
                  </span>
                  {(stmContext?.buyer_name || stmContext?.preferred_config || stmContext?.budget_hint) && (
                    <span className="hidden sm:inline px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 truncate max-w-[140px]">
                      {[stmContext.buyer_name, stmContext.preferred_config, stmContext.budget_hint].filter(Boolean).join(' • ')}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {hitlStatus === 'ai' && (
                    <button
                      type="button"
                      onClick={handleRequestHumanHandoff}
                      disabled={escalatingHuman}
                      className="px-2 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-bold transition cursor-pointer"
                    >
                      {escalatingHuman ? 'Connecting...' : '👤 Talk to Human'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleResetChatSession}
                    title="Start fresh conversation"
                    className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white font-semibold cursor-pointer"
                  >
                    New
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {messages.map((msg, i) => (
                  <div
                    key={i}
                    className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      style={msg.sender === 'user' ? { backgroundColor: activeHex, color: onActiveText } : undefined}
                      className={`p-3 rounded-2xl text-xs max-w-[88%] ${
                        msg.sender === 'user'
                          ? 'rounded-br-none shadow'
                          : msg.sender === 'human_agent'
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-slate-900 dark:text-white border-2 border-emerald-500/60 rounded-bl-none shadow-md'
                            : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-bl-none shadow-sm'
                      }`}
                    >
                      {msg.sender === 'human_agent' && (
                        <div className="flex items-center gap-1.5 mb-1.5 pb-1 border-b border-emerald-500/20 text-[10px] text-emerald-700 dark:text-emerald-300 font-bold">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                          <span>👤 {msg.senderName || assignedExecutive?.name || 'Human Sales Executive'}</span>
                        </div>
                      )}
                      {msg.sender === 'ai' && (
                        <div className="flex items-center gap-1.5 mb-1.5 pb-1 border-b border-slate-100 dark:border-slate-800 text-[10px] text-sky-600 dark:text-sky-400 font-semibold">
                          <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse" />
                          <span>Live Sales Assistant</span>
                        </div>
                      )}
                      {msg.sender === 'ai' && !msg.text ? (
                        <div className="flex items-center gap-2 py-1 text-slate-500 dark:text-slate-400 text-xs font-medium">
                          <span>Thinking</span>
                          <span className="inline-flex gap-1 items-center">
                            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                          </span>
                        </div>
                      ) : (
                        <p className="whitespace-pre-line">
                          {msg.text.replace(/\*\*/g, '').replace(/^#+\s*/gm, '')}
                          {msg.sender === 'ai' && isStreaming && i === messages.length - 1 && (
                            <span className="inline-flex gap-1 items-center ml-1.5 align-middle">
                              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                            </span>
                          )}
                        </p>
                      )}
                      <span
                        className={`text-[9px] mt-1 block text-right ${msg.sender === 'user' ? 'opacity-75' : 'text-slate-400'}`}
                        style={msg.sender === 'user' ? { color: onActiveText } : undefined}
                      >
                        {msg.timestamp}
                      </span>
                    </div>

                    {/* Interactive PDF Document Download Links & Follow-up Actions */}
                    {msg.sender === 'ai' && i === messages.length - 1 && !isStreaming && msg.text && (
                      <div className="space-y-1.5 mt-2 max-w-[95%]">
                        {(() => {
                          const textLower = (msg.text || '').toLowerCase();
                          const docKeywords = ['brochure', 'price', 'cost', 'inventory', 'floor plan', 'layout', 'rera', 'legal', 'payment', 'schedule', 'pdf', 'document', 'download'];
                          const hasDocKw = docKeywords.some(k => textLower.includes(k));
                          const isGreeting = ['hello', 'hi', 'hey', 'good morning', 'good afternoon', 'good evening'].some(g => textLower.includes(g)) && !hasDocKw;

                          if (isGreeting || !hasDocKw) return null;

                          const allowed = (() => {
                            try {
                              const saved = localStorage.getItem('builder_allowed_doc_downloads');
                              return saved ? JSON.parse(saved) : ['brochure', 'inventory_price', 'floor_plans', 'rera_legal', 'payment_schedule'];
                            } catch {
                              return ['brochure', 'inventory_price', 'floor_plans', 'rera_legal', 'payment_schedule'];
                            }
                          })();

                          const docButtons = [
                            { id: 'brochure', title: '📥 Project Brochure (PDF)', url: `${API_BASE_URL}/ai/documents/category/brochure/download`, color: 'brand' },
                            { id: 'inventory_price', title: '💰 Inventory & Price Sheet (PDF)', url: `${API_BASE_URL}/ai/documents/category/inventory_price/download`, color: 'purple' },
                            { id: 'floor_plans', title: '📐 Floor Plans & Layouts (PDF)', url: `${API_BASE_URL}/ai/documents/category/floor_plans/download`, color: 'sky' },
                            { id: 'rera_legal', title: '⚖️ RERA Legal Cert (PDF)', url: `${API_BASE_URL}/ai/documents/category/rera_legal/download`, color: 'emerald' },
                            { id: 'payment_schedule', title: '📅 Payment Schedule (PDF)', url: `${API_BASE_URL}/ai/documents/category/payment_schedule/download`, color: 'indigo' }
                          ].filter(b => allowed.includes(b.id));

                          if (docButtons.length === 0) return null;

                          return (
                            <>
                              <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                                <FileText className="w-3 h-3 text-brand-500" />
                                <span>Download Project Documents (PDF):</span>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {docButtons.map(btn => (
                                  <a
                                    key={btn.id}
                                    href={btn.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="px-2.5 py-1.5 rounded-xl bg-brand-500/10 text-brand-700 dark:text-brand-300 border border-brand-500/20 text-[10px] font-bold hover:bg-brand-500/20 transition flex items-center gap-1 shadow-sm"
                                  >
                                    {btn.title}
                                  </a>
                                ))}
                              </div>
                            </>
                          );
                        })()}

                        <div className="flex flex-wrap gap-1.5 pt-1">
                          <button
                            onClick={() => {
                              setActiveTab('booking');
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 text-[10px] font-bold hover:bg-amber-500/20 transition flex items-center gap-1 shadow-sm"
                          >
                            📅 Schedule Site Visit
                          </button>
                          {widgetCallHref && (
                            <a
                              href={widgetCallHref}
                              className="px-2.5 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 text-[10px] font-bold hover:bg-emerald-500/20 transition flex items-center gap-1 shadow-sm"
                            >
                              📞 Call Sales
                            </a>
                          )}
                          <a
                            href={widgetWaUrl || '#'}
                            target={widgetWaUrl ? '_blank' : undefined}
                            rel={widgetWaUrl ? 'noreferrer' : undefined}
                            onClick={(e) => {
                              if (!widgetWaUrl) {
                                e.preventDefault();
                                setMessages(prev => [
                                  ...prev,
                                  {
                                    sender: 'ai',
                                    text: 'WhatsApp Business number is not configured yet. Please set it in WhatsApp Assistant settings, or schedule a site visit right here.',
                                    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                  }
                                ]);
                              }
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-green-500/10 text-green-700 dark:text-green-300 border border-green-500/20 text-[10px] font-bold hover:bg-green-500/20 transition flex items-center gap-1.5 shadow-sm"
                          >
                            <WhatsAppIcon className="w-3.5 h-3.5 text-emerald-500 fill-emerald-500" /> WhatsApp
                          </a>
                        </div>
                      </div>
                    )}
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
                  style={{ backgroundColor: activeHex, color: onActiveText }}
                  className="p-2.5 rounded-2xl transition shadow-lg shrink-0 hover:opacity-90"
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
                className={`w-full py-3 rounded-2xl font-bold text-xs transition shadow-lg flex items-center justify-center gap-2 ${voiceStatus === 'idle'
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
                      style={{ backgroundColor: activeHex, color: onActiveText }}
                      className="w-full mt-2 py-1.5 rounded-xl font-bold text-xs hover:opacity-90 transition"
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
                    style={{ backgroundColor: activeHex, color: onActiveText }}
                    className="px-4 py-2 rounded-xl font-bold text-xs hover:opacity-90 transition"
                  >
                    Back to AI Chat
                  </button>
                </div>
              ) : (
                <form onSubmit={handleBookingSubmit} className="space-y-3">
                  <span className="text-xs font-bold text-slate-900 dark:text-white block">Schedule On-Site Tour (8 Details Captured)</span>

                  {bookingValidationError && (
                    <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-[#1A0808] border border-rose-200 dark:border-[#FF453A]/40 text-rose-700 dark:text-[#FF453A] text-[11px] font-semibold">
                      {bookingValidationError}
                    </div>
                  )}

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
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Phone Number * (10 Digits)</label>
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        placeholder="9876543210"
                        value={buyerPhone}
                        onKeyDown={blockNonPhoneKeyDown}
                        onChange={(e) => {
                          setBookingValidationError(null);
                          setBuyerPhone(sanitizePhoneInput(e.target.value));
                        }}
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
                      onChange={(e) => {
                        setBookingValidationError(null);
                        setBuyerEmail(e.target.value);
                      }}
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
                    style={{ backgroundColor: activeHex, color: onActiveText }}
                    className="w-full py-2.5 rounded-xl font-bold text-xs shadow-lg hover:opacity-90 transition flex items-center justify-center gap-2"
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
