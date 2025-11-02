'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Send, Brain, Volume2, VolumeX, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import { Memory, ChatMessage, MCQ } from '@/types';
import { adaptiveEngine } from '@/lib/adaptive-engine';
import { enhancedQueryProcessor } from '@/lib/enhanced-query-processor';
import TopicFlashcards from './TopicFlashcards';
import EnhancedContentRenderer from './EnhancedContentRenderer';

interface SearchResult {
  memory: Memory;
  relevanceScore: number;
  explanation: string;
}

interface ChatInterfaceProps {
  onNewMemory: (content: string, subject: string) => Promise<void>;
  onRecall: (query: string) => Promise<SearchResult[]>;
  memories: Memory[];
}

export default function ChatInterface({ onNewMemory, onRecall, memories }: ChatInterfaceProps) {
  const [input, setInput] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('Math');
  const [customSubject, setCustomSubject] = useState('');
  const [showCustomSubject, setShowCustomSubject] = useState(false);
  const [mode, setMode] = useState<'store' | 'ask'>('ask');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isPlaying, setIsPlaying] = useState<string | null>(null);
  const [createdCustomSubjects, setCreatedCustomSubjects] = useState<string[]>([]);
  const [showFlashcards, setShowFlashcards] = useState<{mcqs: MCQ[], topic: string, subject: string} | null>(null);
  const [generatingFlashcards, setGeneratingFlashcards] = useState<string | null>(null);
  
  // Ref for auto-scrolling to bottom
  const messagesEndRef = useRef<HTMLDivElement>(null);
  // Ref for the textarea auto-resize
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Auto-resize textarea based on content
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const scrollHeight = textareaRef.current.scrollHeight;
      const maxHeight = 120; // 3-4 lines approximately
      textareaRef.current.style.height = Math.min(scrollHeight, maxHeight) + 'px';
    }
  }, [input]);

  // Mode switching handler that clears chat when switching to memory upload
  const handleModeSwitch = (newMode: 'store' | 'ask') => {
    if (newMode === 'store' && messages.length > 0) {
      // Clear chat messages when switching to memory upload mode (only if there are messages)
      setMessages([]);
      console.log('🗑️ Chat cleared - switching to memory upload mode for new subject');
    }
    setMode(newMode);
  };

  // Smart feedback handler that automatically adapts and re-generates response
  const handleSmartFeedback = async (messageId: string, feedback: 'too_hard' | 'got_it' | 'more_detail') => {
    const message = messages.find(m => m.id === messageId);
    if (!message) return;

    // Store the original message for reference in error handling
    const originalMessage = message;

    // Extract the subject from the AI response to use the correct subject for feedback
    const detectSubjectFromResponse = (content: string): string => {
      // Look for "📚 **Subject:** [SubjectName]" pattern in AI responses
      const subjectMatch = content.match(/📚\s*\*\*Subject:\*\*\s*([^\n]+)/i);
      if (subjectMatch) {
        return subjectMatch[1].trim();
      }
      
      // Look for "📚 **Subjects:** [Subject1, Subject2]" pattern for multiple subjects
      const subjectsMatch = content.match(/📚\s*\*\*Subjects:\*\*\s*([^\n]+)/i);
      if (subjectsMatch) {
        const subjects = subjectsMatch[1].split(',').map(s => s.trim());
        return subjects[0]; // Use the first subject
      }
      
      // Fallback to current selected subject
      return selectedSubject;
    };

    const responseSubject = detectSubjectFromResponse(message.content);
    console.log(`🧠 Smart feedback received: ${feedback} for ${responseSubject} (detected from AI response)`);

    // Mark feedback as given
    setMessages(prev => prev.map(m => 
      m.id === messageId ? { ...m, feedbackGiven: true } : m
    ));

    try {
      let newResponse = '';
      const currentLevel = adaptiveEngine.getCurrentLevel(responseSubject);
      let newLevel = currentLevel;

      if (feedback === 'too_hard') {
        // Make it simpler
        newLevel = Math.max(1, currentLevel - 1);
        adaptiveEngine.setComprehensionLevel(newLevel, responseSubject);
        
        console.log(`📉 Making it simpler: Level ${currentLevel} → ${newLevel} for ${responseSubject}`);
        
        // Find the original user question by looking backwards for the most recent user message
        const findOriginalUserQuestion = (): string => {
          const messageIndex = messages.findIndex(m => m.id === messageId);
          // Look backwards from current message to find the last user question
          for (let i = messageIndex - 1; i >= 0; i--) {
            if (messages[i].type === 'user') {
              return messages[i].content;
            }
          }
          return `Explain ${responseSubject} concepts`; // Fallback
        };
        
        const userQuestion = findOriginalUserQuestion();
        console.log(`🔍 Original user question: "${userQuestion}"`);
        
        const adaptiveResult = await adaptiveEngine.adaptiveSimplify(userQuestion, {
          subject: responseSubject,
          targetComplexity: newLevel,
          context: 'feedback_too_hard'
        });
        
        newResponse = `🔄 **Made Simpler** (Level ${newLevel}/10):\n\n${adaptiveResult.simplified}\n\n*I've adjusted this to be easier to understand with more examples and simpler language.*`;
        
      } else if (feedback === 'more_detail') {
        // Make it more detailed
        newLevel = Math.min(10, currentLevel + 1);
        adaptiveEngine.setComprehensionLevel(newLevel, responseSubject);
        
        console.log(`📈 Adding more detail: Level ${currentLevel} → ${newLevel} for ${responseSubject}`);
        
        // Find the original user question by looking backwards for the most recent user message
        const findOriginalUserQuestion = (): string => {
          const messageIndex = messages.findIndex(m => m.id === messageId);
          // Look backwards from current message to find the last user question
          for (let i = messageIndex - 1; i >= 0; i--) {
            if (messages[i].type === 'user') {
              return messages[i].content;
            }
          }
          return `Explain ${responseSubject} concepts`; // Fallback
        };
        
        const userQuestion = findOriginalUserQuestion();
        console.log(`🔍 Original user question: "${userQuestion}"`);
        
        const adaptiveResult = await adaptiveEngine.adaptiveSimplify(userQuestion, {
          subject: responseSubject,
          targetComplexity: newLevel,
          context: 'feedback_more_detail'
        });
        
        newResponse = `🔍 **More Detailed** (Level ${newLevel}/10):\n\n${adaptiveResult.simplified}\n\n*I've added more depth and technical details as requested.*`;
        
      } else {
        // Got it - just positive reinforcement, slight level increase
        newLevel = Math.min(10, currentLevel + 0.5);
        adaptiveEngine.setComprehensionLevel(Math.round(newLevel), responseSubject);
        
        console.log(`✅ Perfect level! Slight increase: Level ${currentLevel} → ${Math.round(newLevel)} for ${responseSubject}`);
        return; // No need to regenerate, they understood it
      }

      // Add new adaptive response
      const adaptiveMessage: ChatMessage = {
        id: (Date.now() + Math.random()).toString(),
        type: 'assistant',
        content: newResponse,
        timestamp: new Date(),
        feedbackGiven: false,
        subject: responseSubject,
        topic: originalMessage.topic || 'Follow-up explanation'
      };

      setMessages(prev => [...prev, adaptiveMessage]);

    } catch (error) {
      console.error('❌ Smart feedback failed:', error);
      
      // Determine if it's a service availability issue
      const isServiceUnavailable = error instanceof Error && 
        (error.message.includes('temporarily unavailable') || 
         error.message.includes('503') ||
         error.message.includes('rate limit') ||
         error.message.includes('OpenAI'));
      
      // Enhanced fallback message
      const fallbackMessage: ChatMessage = {
        id: (Date.now() + Math.random()).toString(),
        type: 'assistant',
        content: `${isServiceUnavailable ? 
          '🛠️ **OpenAI is taking a quick break, but I can still help!**\n\n' :
          ''
        }I understand you found that ${feedback === 'too_hard' ? 'too complex' : 'not detailed enough'}. ${
          isServiceUnavailable ? 
          'Using my built-in explanation system, here\'s ' :
          'Let me try '
        }a different approach...\n\n${feedback === 'too_hard' ? 
          '📚 **Simpler explanation:** Here are the key points in everyday language with examples you can relate to...' : 
          '🔍 **More detailed explanation:** Here\'s a comprehensive breakdown with additional context and examples...'}`,
        timestamp: new Date(),
        feedbackGiven: false,
        subject: originalMessage.subject || selectedSubject,
        topic: originalMessage.topic || 'Follow-up explanation'
      };

      setMessages(prev => [...prev, fallbackMessage]);
    }
  };

  // Generate topic-specific flashcards
  const handleGenerateFlashcards = async (messageId: string) => {
    const message = messages.find(m => m.id === messageId);
    if (!message) return;

    console.log('🧠 Generating flashcards for message:', messageId);
    setGeneratingFlashcards(messageId);

    // Use stored subject from message, or detect from content as fallback
    const messageSubject = message.subject || (() => {
      const subjectMatch = message.content.match(/📚\s*\*\*Subject:\*\*\s*([^\n]+)/i);
      if (subjectMatch) {
        return subjectMatch[1].trim();
      }
      const subjectsMatch = message.content.match(/📚\s*\*\*Subjects:\*\*\s*([^\n]+)/i);
      if (subjectsMatch) {
        const subjects = subjectsMatch[1].split(',').map(s => s.trim());
        return subjects[0];
      }
      return selectedSubject;
    })();

    // Use stored topic from message, or find the original user question
    const userQuestion = message.topic || (() => {
      const messageIndex = messages.findIndex(m => m.id === messageId);
      for (let i = messageIndex - 1; i >= 0; i--) {
        if (messages[i].type === 'user') {
          return messages[i].content;
        }
      }
      return 'General concepts';
    })();

    try {
      const currentLevel = adaptiveEngine.getCurrentLevel(messageSubject);
      
      console.log(`📚 Generating flashcards: Topic="${userQuestion}", Subject="${messageSubject}", Level=${currentLevel}`);

      const response = await fetch('/api/generate-mcqs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          topic: userQuestion,
          subject: messageSubject,
          userLevel: currentLevel,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate flashcards');
      }

      const data = await response.json();
      console.log(`✅ Generated ${data.mcqs.length} flashcards successfully`);

      setShowFlashcards({
        mcqs: data.mcqs,
        topic: userQuestion,
        subject: messageSubject,
      });

    } catch (error) {
      console.error('❌ Failed to generate flashcards:', error);
      
      // Show user-friendly error message
      const errorMessage: ChatMessage = {
        id: (Date.now() + Math.random()).toString(),
        type: 'assistant',
        content: `❌ **Flashcard Generation Failed**\n\nI couldn't generate flashcards right now. This might be because:\n• AI services are temporarily busy\n• Rate limits have been reached\n\nPlease try again in a few moments! 🔄`,
        timestamp: new Date(),
        feedbackGiven: false,
        subject: messageSubject,
        topic: userQuestion
      };

      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setGeneratingFlashcards(null);
    }
  };

  // Default subjects + custom subjects from memories + manually created subjects
  const getAvailableSubjects = () => {
    const defaultSubjects = ['Math', 'Science', 'History', 'English', 'Art'];
    const memoryCustomSubjects = [...new Set(memories.map(m => m.subject))].filter(subject => 
      !defaultSubjects.includes(subject)
    );
    
    // Combine all custom subjects (from memories + manually created)
    const allCustomSubjects = [...new Set([...memoryCustomSubjects, ...createdCustomSubjects])];
    
    return [...defaultSubjects, ...allCustomSubjects.sort(), '+ Add New Subject'];
  };

  const handleSubjectChange = (subject: string) => {
    if (subject === '+ Add New Subject') {
      setShowCustomSubject(true);
      setSelectedSubject('+ Add New Subject'); // Keep the selection to show in dropdown
    } else {
      setSelectedSubject(subject);
      setShowCustomSubject(false);
      setCustomSubject('');
    }
  };

  const handleCustomSubjectSubmit = () => {
    if (customSubject.trim()) {
      const newSubject = customSubject.trim();
      
      // Add to our custom subjects tracking if it's not already there
      if (!createdCustomSubjects.includes(newSubject)) {
        setCreatedCustomSubjects(prev => [...prev, newSubject]);
      }
      
      setSelectedSubject(newSubject);
      setShowCustomSubject(false);
      setCustomSubject('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    if (mode === 'store') {
      // Determine final subject
      const finalSubject = showCustomSubject && customSubject.trim() 
        ? customSubject.trim() 
        : selectedSubject;

      if (!finalSubject) {
        alert('Please select or enter a subject!');
        return;
      }

      // Store new memory to cloud
      await onNewMemory(input, finalSubject);
      const newMessage: ChatMessage = {
        id: Date.now().toString(),
        type: 'assistant',
        content: `✅ Memory stored in ${finalSubject}! I'll remember: "${input.slice(0, 50)}${input.length > 50 ? '...' : ''}"`,
        timestamp: new Date(),
        subject: finalSubject,
        topic: 'Memory Storage Confirmation'
      };
      setMessages(prev => [...prev, newMessage]);
      
      // Reset custom subject if it was used
      if (showCustomSubject) {
        setSelectedSubject(finalSubject);
        setShowCustomSubject(false);
        setCustomSubject('');
      }
    } else {
      // Ask question and recall memories
      const userMessage: ChatMessage = {
        id: Date.now().toString(),
        type: 'user',
        content: input,
        timestamp: new Date()
      };

      const searchResults = await onRecall(input);
      
      let response = '';
      let detectedSubject = selectedSubject;
      
      try {
        // Use enhanced query processor for intelligent responses
        console.log('🧠 Using enhanced query processor...');
        const enhancedResponse = await enhancedQueryProcessor.processQuery(
          input, 
          memories, 
          searchResults
        );
        
        console.log('✅ Enhanced response generated:', enhancedResponse.responseType);
        detectedSubject = enhancedResponse.subject;
        
        // Get current comprehension level for adaptive formatting
        const currentCompLevel = adaptiveEngine.getCurrentLevel(detectedSubject);
        
        // Format the response with our styling
        const levelInfo = currentCompLevel <= 3 ? 'Elementary' : 
                         currentCompLevel <= 6 ? 'High School' : 
                         currentCompLevel <= 8 ? 'College' : 'Graduate';
        
        response = `🤖 **Enhanced AI Response** (Level ${currentCompLevel}/10 - ${levelInfo}):\n\n`;
        response += `📚 **Subject:** ${detectedSubject}\n\n`;
        response += `${enhancedResponse.response}\n\n`;
        
        // Show source information based on response type
        if (enhancedResponse.responseType === 'hybrid' && enhancedResponse.usedMemories.length > 0) {
          response += `📖 **Source Memories** (${enhancedResponse.usedMemories.length} used):\n`;
          enhancedResponse.usedMemories.forEach((result, i) => {
            const relevanceEmoji = result.relevanceScore >= 80 ? '🎯' : result.relevanceScore >= 60 ? '✅' : '💡';
            response += `${relevanceEmoji} ${result.memory.subject} Memory ${i + 1} (${Math.round(result.relevanceScore)}% match)\n`;
          });
        } else if (enhancedResponse.responseType === 'ai_generated') {
          response += `🧠 **AI Knowledge:** Generated from educational expertise to answer your specific question.\n`;
        }
        
      } catch (error) {
        console.error('❌ Enhanced query processor failed, using fallback:', error);
        
        // Fallback to original logic
        if (searchResults.length > 0) {
          const subjects = [...new Set(searchResults.map(r => r.memory.subject))];
          const primarySubject = subjects.length === 1 ? subjects[0] : subjects[0];
          detectedSubject = primarySubject;
          
          const currentCompLevel = adaptiveEngine.getCurrentLevel(primarySubject);
          
          try {
            const combinedContent = searchResults.map(r => r.memory.content).join('\n\n');
            const adaptiveResult = await adaptiveEngine.adaptiveSimplify(combinedContent, {
              subject: primarySubject,
              context: `answering_question: ${input}`,
              targetComplexity: currentCompLevel
            });
            
            const subjectInfo = subjects.length === 1 ? 
              `📚 **Subject:** ${subjects[0]}` : 
              `📚 **Subjects:** ${subjects.join(', ')}`;
            
            response = `🤖 **AI Response** (Level ${currentCompLevel}/10):\n\n${subjectInfo}\n\n`;
            response += `${adaptiveResult.simplified}\n\n`;
            response += `*🎯 ${adaptiveResult.adaptationReason}*\n\n`;
            
            response += `📖 **Source Memories** (${searchResults.length} found):\n`;
            searchResults.forEach((result, i) => {
              const relevanceEmoji = result.relevanceScore >= 80 ? '🎯' : result.relevanceScore >= 60 ? '✅' : '💡';
              response += `${relevanceEmoji} ${result.memory.subject} Memory ${i + 1} (${Math.round(result.relevanceScore)}% match)\n`;
            });
            
          } catch (adaptiveError) {
            console.error('❌ Adaptive engine also failed:', adaptiveError);
            response = generateHelpfulResponse(input);
          }
        } else {
          response = generateHelpfulResponse(input);
        }
      }

      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: response,
        timestamp: new Date(),
        subject: detectedSubject,
        topic: input // Store the original question as topic
      };

      setMessages(prev => [...prev, userMessage, assistantMessage]);
    }

    setInput('');
  };



  const detectQuestionType = (query: string) => {
    if (query.includes('what is') || query.includes('what are')) return 'definition';
    if (query.includes('how') || query.includes('how to')) return 'process';
    if (query.includes('why') || query.includes('because')) return 'explanation';
    if (query.includes('when') || query.includes('time')) return 'temporal';
    if (query.includes('where')) return 'location';
    if (query.match(/\d+|\+|\-|\*|\/|=/)) return 'math';
    return 'general';
  };

  const generateEducationalGuidance = (questionType: string, memories: Memory[], originalQuery: string) => {
    let guidance = '\n---\n\n';
    
    switch (questionType) {
      case 'definition':
        guidance += '📖 **Understanding the Concept:**\n';
        guidance += '• Try breaking this into smaller parts\n';
        guidance += '• Can you explain this in your own words?\n';
        guidance += '• What are the key features that make this special?\n\n';
        guidance += '🤔 **Questions to explore:**\n';
        guidance += '• How does this connect to what you already know?\n';
        guidance += '• Can you think of examples in real life?\n';
        break;
        
      case 'process':
        guidance += '⚙️ **Step-by-Step Breakdown:**\n';
        guidance += '• What happens first, second, third?\n';
        guidance += '• What tools or materials are needed?\n';
        guidance += '• What would happen if one step was skipped?\n\n';
        guidance += '🔍 **Deeper Learning:**\n';
        guidance += '• Try drawing a diagram of this process\n';
        guidance += '• Can you explain each step to someone else?\n';
        break;
        
      case 'math':
        guidance += '🔢 **Math Problem Solving:**\n';
        guidance += '• Break the problem into smaller parts\n';
        guidance += '• What operation do you need? (+, -, ×, ÷)\n';
        guidance += '• Can you check your answer makes sense?\n\n';
        guidance += '💡 **Practice Tip:**\n';
        guidance += '• Try similar problems with different numbers\n';
        guidance += '• Use visual aids or draw pictures if helpful\n';
        break;
        
      default:
        guidance += '🌟 **Learning Tips:**\n';
        guidance += '• Connect this to things you already know\n';
        guidance += '• Try explaining it in your own words\n';
        guidance += '• Ask "what if" questions to explore deeper\n\n';
        guidance += '📚 **Study Suggestions:**\n';
        guidance += '• Make visual notes or diagrams\n';
        guidance += '• Practice with examples\n';
        guidance += '• Teach this concept to someone else\n';
    }
    
    return guidance;
  };

  const generateHelpfulResponse = (query: string) => {
    const queryLower = query.toLowerCase();
    
    if (queryLower.includes('plant') || queryLower.includes('photosynthesis')) {
      return `🌱 **Looking for plant information?**\n\nI don't have that stored yet, but here's what you can do:\n• Store some notes about plants and photosynthesis\n• Ask questions like "how do plants make food?"\n• Try storing: "Photosynthesis is how plants use sunlight to make food"\n\n💡 **Study tip:** Plants are amazing! They're like nature's solar panels.`;
    }
    
    if (queryLower.match(/\d+|\+|\-|\*|\/|=/)) {
      return `🔢 **Math question detected!**\n\nLet's build your math memory bank:\n• Store math facts like "2+2=4" or "5×3=15"\n• Practice with simple problems first\n• Remember: math is about patterns and relationships!\n\n💡 **Study tip:** Start with what you know and build up step by step.`;
    }
    
    if (queryLower.includes('war') || queryLower.includes('history')) {
      return `📚 **History question detected!**\n\nTo learn about historical events:\n• Store key facts and dates\n• Ask "why did this happen?" questions\n• Connect events to understand cause and effect\n\n💡 **Study tip:** History is like a story - every event has a beginning, middle, and consequences.`;
    }
    
    return `🤔 **I couldn't find that in your memory bubbles yet.**\n\n**Here's how to build your knowledge:**\n• Store notes from your classes or textbooks\n• Break complex topics into smaller pieces\n• Ask specific questions about what you've learned\n\n**Try asking about:** Math, Science, History, or any subject you've stored memories for!\n\n💡 **Remember:** Every expert was once a beginner. Keep asking questions!`;
  };

  const speakText = (text: string, messageId: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      
      if (isPlaying === messageId) {
        setIsPlaying(null);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.8; // Slower for dyslexic users
      utterance.pitch = 1;
      utterance.volume = 1;
      
      utterance.onstart = () => setIsPlaying(messageId);
      utterance.onend = () => setIsPlaying(null);
      utterance.onerror = () => setIsPlaying(null);

      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Mode Toggle */}
      <div className="flex gap-3 mb-6">
        <button
          onClick={() => handleModeSwitch('ask')}
          className={`px-6 py-3 rounded-xl font-bold transition-all duration-300 ${
            mode === 'ask' 
              ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white shadow-lg shadow-green-500/40 scale-105 border border-green-400/50' 
              : 'bg-black/60 text-gray-300 hover:bg-black/80 border border-green-600/20 hover:border-green-500/40'
          }`}
        >
          🔍 Neural Query
        </button>
        <button
          onClick={() => handleModeSwitch('store')}
          className={`px-6 py-3 rounded-xl font-bold transition-all duration-300 ${
            mode === 'store' 
              ? 'bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-lg shadow-emerald-500/40 scale-105 border border-emerald-400/50' 
              : 'bg-black/60 text-gray-300 hover:bg-black/80 border border-green-600/20 hover:border-green-500/40'
          }`}
        >
          💾 Memory Upload
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 max-h-[400px] min-h-[300px] overflow-y-auto mb-6 space-y-4 pr-2 scrollbar-thin scrollbar-thumb-green-600 scrollbar-track-black border border-green-400/20 rounded-lg bg-black/20 p-4">
        {messages.length === 0 && (
          <div className="text-center text-gray-300 py-12">
            <Brain className="mx-auto h-16 w-16 text-green-400 mb-4 animate-pulse" />
            <p className="text-lg font-medium text-green-200">{mode === 'ask' ? 'Initiate neural query sequence...' : 'Upload your first memory engram...'}</p>
            <p className="text-sm text-gray-400 mt-2">The neural interface awaits your input</p>
          </div>
        )}
        
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-xs lg:max-w-md px-5 py-4 rounded-2xl relative ${
                message.type === 'user'
                  ? 'bg-gradient-to-br from-green-500 to-emerald-600 text-white shadow-lg shadow-green-500/40 border border-green-400/30'
                  : `bg-black/80 backdrop-blur-sm text-gray-100 border border-green-400/30 shadow-lg shadow-green-500/10 ${message.simplified ? 'border-2 border-emerald-400/60 bg-emerald-900/30' : ''}`
              }`}
            >
              <div className="text-sm leading-relaxed">
                <EnhancedContentRenderer 
                  content={message.content} 
                  className="whitespace-pre-wrap"
                />
              </div>
              
              {message.type === 'assistant' && (
                <div className="mt-3 pt-3 border-t border-green-600/30">
                  {/* Smart Feedback System */}
                  {!message.feedbackGiven && (
                    <div className="mb-4 p-4 bg-gradient-to-r from-purple-900/30 to-pink-900/30 border border-purple-500/40 rounded-lg">
                      <div className="text-center mb-3">
                        <span className="text-purple-300 text-sm font-medium">💭 How was this explanation for you?</span>
                      </div>
                      <div className="flex gap-2 justify-center flex-wrap">
                        <motion.button
                          onClick={() => handleSmartFeedback(message.id, 'too_hard')}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className="flex-1 min-w-[100px] bg-red-600/20 border border-red-500/40 hover:bg-red-600/30 text-red-300 py-2 px-3 rounded-lg transition-all duration-200 text-xs font-medium"
                        >
                          🤯 Too Hard
                        </motion.button>
                        
                        <motion.button
                          onClick={() => handleSmartFeedback(message.id, 'got_it')}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className="flex-1 min-w-[100px] bg-green-600/20 border border-green-500/40 hover:bg-green-600/30 text-green-300 py-2 px-3 rounded-lg transition-all duration-200 text-xs font-medium"
                        >
                          ✅ Got It!
                        </motion.button>
                        
                        <motion.button
                          onClick={() => handleSmartFeedback(message.id, 'more_detail')}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className="flex-1 min-w-[100px] bg-blue-600/20 border border-blue-500/40 hover:bg-blue-600/30 text-blue-300 py-2 px-3 rounded-lg transition-all duration-200 text-xs font-medium"
                        >
                          🔍 More Detail
                        </motion.button>
                      </div>
                    </div>
                  )}

                  {/* Feedback Success Message */}
                  {message.feedbackGiven && (
                    <div className="mb-4 p-3 bg-green-900/30 border border-green-500/50 rounded-lg text-center">
                      <div className="text-green-400 font-semibold flex items-center justify-center gap-2 text-sm">
                        🧠 Learning! I'll adjust future explanations based on your feedback.
                      </div>
                    </div>
                  )}

                  {/* Generate Flashcards & Voice Controls */}
                  <div className="flex justify-between items-center">
                    <motion.button
                      onClick={() => handleGenerateFlashcards(message.id)}
                      disabled={generatingFlashcards === message.id}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="text-xs bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 disabled:from-gray-600 disabled:to-gray-700 text-white px-3 py-2 rounded-lg transition-all duration-200 flex items-center gap-2 font-medium shadow-lg shadow-purple-500/30 disabled:shadow-none"
                    >
                      {generatingFlashcards === message.id ? (
                        <>
                          <div className="w-3 h-3 border border-white border-t-transparent rounded-full animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <Zap className="w-3 h-3" />
                          Flashcards
                        </>
                      )}
                    </motion.button>

                    <button
                      onClick={() => speakText(message.content, message.id)}
                      className="text-xs bg-gradient-to-r from-lime-500 to-emerald-600 text-white px-3 py-2 rounded-lg hover:from-lime-600 hover:to-emerald-700 transition-all duration-200 flex items-center gap-2 font-medium shadow-lg shadow-lime-500/30"
                    >
                      {isPlaying === message.id ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                      {isPlaying === message.id ? 'Stop' : 'Listen'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
        {/* Auto-scroll anchor */}
        <div ref={messagesEndRef} />
      </div>

      {/* Topic-Specific Flashcards Modal */}
      {showFlashcards && (
        <TopicFlashcards
          topic={showFlashcards.topic}
          subject={showFlashcards.subject}
          mcqs={showFlashcards.mcqs}
          onClose={() => setShowFlashcards(null)}
        />
      )}

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'store' && (
          <div className="space-y-3">
            {/* Subject Selection */}
            {!showCustomSubject ? (
              <div className="flex gap-3">
                <select
                  value={selectedSubject}
                  onChange={(e) => handleSubjectChange(e.target.value)}
                  className="flex-1 p-4 bg-black/70 backdrop-blur-sm border border-green-400/40 rounded-xl text-green-100 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200"
                >
                  <option value="" disabled className="bg-black">Select Subject...</option>
                  {getAvailableSubjects().map(subject => (
                    <option key={subject} value={subject} className="bg-black">
                      {subject === '+ Add New Subject' ? '📝 Add New Subject' : `📚 ${subject}`}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              /* Custom Subject Input */
              <div className="flex gap-3">
                <input
                  type="text"
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                  placeholder="Enter new subject (e.g., Physics, Chemistry, Algebra...)"
                  className="flex-1 p-4 bg-black/70 backdrop-blur-sm border border-emerald-400/40 rounded-xl text-green-100 placeholder-green-300/60 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all duration-200"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={handleCustomSubjectSubmit}
                  className="px-6 py-4 bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-xl hover:from-emerald-600 hover:to-green-700 transition-all duration-200 font-medium shadow-lg shadow-emerald-500/30"
                >
                  ✅ Add
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCustomSubject(false);
                    setCustomSubject('');
                    setSelectedSubject('Math'); // Reset to Math as default
                  }}
                  className="px-4 py-4 bg-black/60 text-gray-300 rounded-xl hover:bg-black/80 border border-green-600/20 hover:border-green-500/40 transition-all duration-200"
                >
                  ❌
                </button>
              </div>
            )}
            
            {/* Subject Preview */}
            {(selectedSubject && selectedSubject !== '+ Add New Subject') || customSubject.trim() ? (
              <div className="text-center text-sm text-green-300/80 bg-green-900/20 rounded-lg py-2 border border-green-500/20">
                📝 Storing in: <span className="font-medium text-green-200">
                  {showCustomSubject && customSubject.trim() ? customSubject.trim() : selectedSubject}
                </span>
              </div>
            ) : null}
          </div>
        )}
        
        <div className="flex gap-3 items-end">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder={mode === 'ask' ? 'Query the neural network... (Shift+Enter for new line)' : 'Upload memory data... (Shift+Enter for new line)'}
            className="flex-1 p-4 bg-black/70 backdrop-blur-sm border border-green-400/40 rounded-xl text-green-100 placeholder-green-300/60 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200 resize-none min-h-[56px] max-h-[120px] overflow-y-auto leading-relaxed"
            rows={1}
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="px-6 py-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl hover:from-green-600 hover:to-emerald-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-green-500/30 disabled:shadow-none flex-shrink-0"
          >
            <Send className="h-5 w-5" />
          </button>
        </div>
      </form>
    </div>
  );
}