import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Volume2, Sparkles, X, BrainCircuit, CheckCircle2, RefreshCw, AudioLines, ChevronDown, ChevronUp } from 'lucide-react';
import { API_BASE_URL } from '../../lib/api';

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenantId?: string;
  projectId?: string;
}

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  isOpen,
  onClose,
  tenantId,
  projectId
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcription, setTranscription] = useState<string>('');
  const [reply, setReply] = useState<string>('');
  const [reasoning, setReasoning] = useState<string>('');
  const [showReasoning, setShowReasoning] = useState(false);
  const [sources, setSources] = useState<string[]>([]);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [statusText, setStatusText] = useState('Tap microphone to start speaking...');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  if (!isOpen) return null;

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const recorder = new MediaRecorder(stream);

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await sendAudioToSpeechToSpeech(audioBlob);
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setStatusText('Listening... Speak your question clearly.');
    } catch (err) {
      console.error('Microphone access denied:', err);
      setStatusText('Microphone access denied. Please grant microphone permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
      setIsProcessing(true);
      setStatusText('Transcribing audio & running NVIDIA Nemotron reasoning RAG pipeline...');
    }
  };

  const sendAudioToSpeechToSpeech = async (blob: Blob) => {
    try {
      const formData = new FormData();
      formData.append('file', blob, 'user_voice.webm');
      if (tenantId) formData.append('tenant_id', tenantId);
      if (projectId) formData.append('project_id', projectId);

      const res = await fetch(`${API_BASE_URL}/ai/speech-to-speech`, {
        method: 'POST',
        body: formData
      });

      if (res.ok) {
        const data = await res.json();
        setTranscription(data.transcription || '');
        setReply(data.reply || '');
        setReasoning(data.reasoning || '');
        setSources(data.sources || []);

        if (data.audio_base64) {
          const audioBlob = b64toBlob(data.audio_base64, data.audio_mime_type || 'audio/mp3');
          const url = URL.createObjectURL(audioBlob);
          setAudioUrl(url);

          // Auto play response speech
          if (audioElementRef.current) {
            audioElementRef.current.src = url;
            audioElementRef.current.play().then(() => setIsPlayingAudio(true)).catch(() => {});
          }
        }
        setStatusText('Speech-to-Speech synthesis complete!');
      } else {
        setStatusText('Failed to process speech. Please try again.');
      }
    } catch (err) {
      console.error('Speech-to-speech network error:', err);
      setStatusText('Network error connecting to AI Speech service.');
    } fontId: {
      setIsProcessing(false);
    }
  };

  const b64toBlob = (b64Data: string, contentType = '', sliceSize = 512) => {
    const byteCharacters = atob(b64Data);
    const byteArrays = [];
    for (let offset = 0; offset < byteCharacters.length; offset += sliceSize) {
      const slice = byteCharacters.slice(offset, offset + sliceSize);
      const byteNumbers = new Array(slice.length);
      for (let i = 0; i < slice.length; i++) {
        byteNumbers[i] = slice.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      byteArrays.push(byteArray);
    }
    return new Blob(byteArrays, { type: contentType });
  };

  const playResponseAudio = () => {
    if (audioElementRef.current && audioUrl) {
      audioElementRef.current.play();
      setIsPlayingAudio(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col text-white">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-brand-500/20 text-brand-400 border border-brand-500/30">
              <AudioLines className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-lg text-white">Speech-to-Speech AI Agent</h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  NVIDIA Nemotron 30B
                </span>
              </div>
              <p className="text-xs text-slate-400">Bidirectional Voice RAG with Top Accuracy & Real-time Synthesis</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          
          {/* Interactive Mic Button */}
          <div className="flex flex-col items-center justify-center py-6 bg-slate-950/60 rounded-3xl border border-slate-800/80">
            <button
              onClick={isRecording ? stopRecording : startRecording}
              disabled={isProcessing}
              className={`relative w-24 h-24 rounded-full flex items-center justify-center transition-all duration-300 shadow-2xl ${
                isRecording
                  ? 'bg-rose-600 scale-110 shadow-rose-500/50 animate-pulse'
                  : isProcessing
                  ? 'bg-amber-600 animate-spin shadow-amber-500/40'
                  : 'bg-brand-600 hover:bg-brand-500 shadow-brand-500/40 hover:scale-105'
              }`}
            >
              {isProcessing ? (
                <RefreshCw className="w-10 h-10 text-white" />
              ) : isRecording ? (
                <MicOff className="w-10 h-10 text-white" />
              ) : (
                <Mic className="w-10 h-10 text-white" />
              )}
            </button>

            <p className="mt-4 text-xs font-bold text-slate-300 text-center">{statusText}</p>
          </div>

          {/* User Transcription */}
          {transcription && (
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">You Said:</span>
              <p className="text-sm font-semibold text-white">"{transcription}"</p>
            </div>
          )}

          {/* NVIDIA Reasoning Thinking Stream Accordion */}
          {reasoning && (
            <div className="rounded-2xl border border-brand-500/30 bg-brand-950/20 overflow-hidden">
              <button
                onClick={() => setShowReasoning(!showReasoning)}
                className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-brand-300 hover:bg-brand-500/10 transition"
              >
                <div className="flex items-center gap-2">
                  <BrainCircuit className="w-4 h-4 text-brand-400" />
                  <span>NVIDIA Nemotron Reasoning Steps</span>
                </div>
                {showReasoning ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {showReasoning && (
                <div className="p-4 border-t border-brand-500/20 bg-slate-950 text-slate-300 text-xs font-mono whitespace-pre-line leading-relaxed max-h-48 overflow-y-auto">
                  {reasoning}
                </div>
              )}
            </div>
          )}

          {/* AI Response Text & Audio Playback */}
          {reply && (
            <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-brand-400">
                  <Sparkles className="w-4 h-4 text-brand-400" />
                  <span>PropOS Voice Assistant Answer</span>
                </div>

                {audioUrl && (
                  <button
                    onClick={playResponseAudio}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold transition shadow-md shadow-brand-500/20"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>{isPlayingAudio ? 'Replay Speech' : 'Play Audio'}</span>
                  </button>
                )}
              </div>

              <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line font-medium">{reply}</p>

              {sources.length > 0 && (
                <div className="pt-2 border-t border-slate-800 flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Cited Docs:</span>
                  {sources.map((src, i) => (
                    <span key={i} className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[10px] font-semibold">
                      {src}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <audio
            ref={audioElementRef}
            onEnded={() => setIsPlayingAudio(false)}
            className="hidden"
          />
        </div>
      </div>
    </div>
  );
};
