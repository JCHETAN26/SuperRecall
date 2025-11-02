'use client';

import { useState, useEffect } from 'react';
import { Mic, MicOff, Volume2 } from 'lucide-react';

// Type declarations for Web Speech API
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

interface VoiceControlsProps {
  isListening: boolean;
  onStartListening: () => void;
  onStopListening: () => void;
  onVoiceInput: (text: string) => void;
}

export default function VoiceControls({ 
  isListening, 
  onStartListening, 
  onStopListening, 
  onVoiceInput 
}: VoiceControlsProps) {
  const [isSupported, setIsSupported] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        setIsSupported(true);
        const recognitionInstance = new SpeechRecognition();
        
        recognitionInstance.continuous = true;
        recognitionInstance.interimResults = true;
        recognitionInstance.lang = 'en-US';

        recognitionInstance.onresult = (event: any) => {
          const transcript = Array.from(event.results)
            .map((result: any) => result[0])
            .map((result: any) => result.transcript)
            .join('');

          if (event.results[event.results.length - 1].isFinal) {
            onVoiceInput(transcript);
            onStopListening();
          }
        };

        recognitionInstance.onerror = (event: any) => {
          console.error('Speech recognition error:', event.error);
          onStopListening();
        };

        recognitionInstance.onend = () => {
          onStopListening();
        };

        setRecognition(recognitionInstance);
      }
    }
  }, [onVoiceInput, onStopListening]);

  const toggleListening = () => {
    if (!recognition) return;

    if (isListening) {
      recognition.stop();
      onStopListening();
    } else {
      recognition.start();
      onStartListening();
    }
  };

  const testTTS = () => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(
        'Hello! I am SuperRecall, your learning assistant. I can help you remember and understand your notes better.'
      );
      utterance.rate = 0.8;
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
    }
  };

  if (!isSupported) {
    return (
      <div className="text-center text-gray-300 p-6 bg-black/60 backdrop-blur-sm rounded-xl border border-red-500/30">
        <p className="text-sm font-medium text-red-300">⚠️ Neural voice interface not supported</p>
        <p className="text-xs text-gray-400 mt-1">Try Chrome or Edge for full neural capabilities</p>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center gap-4">
      {/* Voice Input Button */}
      <button
        onClick={toggleListening}
        className={`flex items-center gap-3 px-6 py-3 rounded-xl font-bold transition-all duration-300 ${
          isListening
            ? 'bg-gradient-to-r from-red-500 to-orange-600 text-white animate-pulse shadow-lg shadow-red-500/40 scale-105 border border-red-400/50'
            : 'bg-gradient-to-r from-green-500 to-emerald-600 text-white hover:from-green-600 hover:to-emerald-700 shadow-lg shadow-green-500/30 border border-green-400/30'
        }`}
      >
        {isListening ? (
          <>
            <MicOff className="h-5 w-5" />
            Neural Silence
          </>
        ) : (
          <>
            <Mic className="h-5 w-5" />
            Voice Neural Link
          </>
        )}
      </button>

      {/* Test TTS Button */}
      <button
        onClick={testTTS}
        className="flex items-center gap-3 px-6 py-3 rounded-xl font-bold bg-gradient-to-r from-emerald-500 to-lime-600 text-white hover:from-emerald-600 hover:to-lime-700 transition-all duration-300 shadow-lg shadow-emerald-500/30 border border-emerald-400/30"
      >
        <Volume2 className="h-5 w-5" />
        Test Neural Voice
      </button>

      {/* Status Indicator */}
      {isListening && (
        <div className="flex items-center gap-3 text-sm text-green-300 font-medium">
          <div className="relative">
            <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
            <div className="absolute inset-0 w-3 h-3 bg-red-400 rounded-full animate-ping"></div>
          </div>
          Neural input active...
        </div>
      )}
    </div>
  );
}