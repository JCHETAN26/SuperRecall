export interface Memory {
  id: string;
  content: string;
  subject: string;
  timestamp: Date;
  simplified: boolean;
}

export interface ChatMessage {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  simplified?: boolean;
  feedbackGiven?: boolean;
  adaptationInfo?: {
    complexityLevel: number;
    adaptationReason: string;
  };
  topic?: string;
  subject?: string;
}

export interface MCQ {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  difficulty: 'easy' | 'medium' | 'hard';
  explanation: string;
}

export type Subject = 'Math' | 'Science' | 'History' | 'English' | 'Art' | 'Other';

export interface VoiceControlsProps {
  isListening: boolean;
  onStartListening: () => void;
  onStopListening: () => void;
  onVoiceInput: (text: string) => void;
}