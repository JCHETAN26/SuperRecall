'use client';

import { useState, useEffect } from 'react';
import MemoryBubbles from '@/components/MemoryBubbles';
import ChatInterface from '@/components/ChatInterface';
import VoiceControls from '@/components/VoiceControls';
import SubjectsOverview from '@/components/SubjectsOverview';
import { Memory } from '@/types';
import { aiSearch } from '@/lib/ai-search';

export default function Home() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [activeMemories, setActiveMemories] = useState<string[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Demo Physics Content for Testing Adaptive Simplification
  const addDemoPhysicsMemory = async () => {
    const demoContent = `Quantum entanglement is a phenomenon in quantum mechanics where pairs or groups of particles interact in ways such that the quantum state of each particle cannot be described independently, even when separated by large distances. This means that measurement of a physical property such as position, momentum, spin, or polarization performed on one particle determines the corresponding property of the other particle instantaneously, regardless of the distance separating them. Einstein famously referred to this as "spooky action at a distance" because it seemed to violate the principle of locality - the idea that objects are only directly influenced by their immediate surroundings. The phenomenon has been experimentally verified through Bell's theorem tests and forms the basis for quantum computing, quantum cryptography, and quantum teleportation technologies.`;
    
    await handleNewMemory(demoContent, 'Physics');
    console.log('🧪 Added demo physics memory about quantum entanglement');
  };

  // Enhanced memory persistence system with Supermemory.ai integration
  const saveToStorage = async (memory: Memory): Promise<boolean> => {
    try {
      console.log('☁️ Storing memory to Supermemory.ai...', { subject: memory.subject });
      
      const response = await fetch('/api/memory/store', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          memory: memory.content,
          subject: memory.subject,
          userId: 'demo-user'
        }),
      });

      const result = await response.json();
      
      if (result.success) {
        console.log('✅ Successfully saved memory to cloud:', result.message);
        return true;
      } else {
        console.error('❌ Failed to save memory:', result.error);
        return false;
      }
    } catch (error) {
      console.error('❌ Failed to save memory to cloud:', error);
      return false;
    }
  };

  const loadAllMemories = async (): Promise<Memory[]> => {
    try {
      console.log('☁️ Loading memories from Supermemory.ai...');
      
      const response = await fetch('/api/memory/recall', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: '', // Empty query to get all memories
          userId: 'demo-user',
          topK: 50 // Get up to 50 memories
        }),
      });

      const result = await response.json();
      
      if (result.success && result.data.memories) {
        const cloudMemories: Memory[] = result.data.memories.map((mem: any, index: number) => ({
          id: mem.id || `cloud-${index}`,
          content: mem.content || mem.memory,
          subject: mem.metadata?.subject || 'General',
          timestamp: new Date(mem.metadata?.timestamp || new Date()),
          simplified: false
        }));
        
        console.log('✅ Loaded', cloudMemories.length, 'memories from cloud');
        return cloudMemories;
      } else {
        console.log('📚 No memories found in cloud, will load demo memories');
        return [];
      }
    } catch (error) {
      console.error('❌ Failed to load memories from cloud:', error);
      return [];
    }
  };

  // Load memories from Supermemory.ai or use demo memories
  useEffect(() => {
    const initializeMemories = async () => {
      console.log('🔄 Initializing SuperRecall memories...');
      
      const cloudMemories = await loadAllMemories();
      
      if (cloudMemories.length > 0) {
        setMemories(cloudMemories);
        console.log('✅ Loaded', cloudMemories.length, 'stored memories:', cloudMemories.map((m: Memory) => m.subject));
      } else {
        console.log('📚 Loading demo memories for new user');
        loadDemoMemories();
      }
      
      setIsLoaded(true);
    };
    
    initializeMemories();
  }, []);

  const loadDemoMemories = () => {
    const demoMemories: Memory[] = [
      {
        id: '1',
        content: 'World War 2 started in 1939 when Germany invaded Poland',
        subject: 'History',
        timestamp: new Date('2024-10-28'),
        simplified: false
      },
      {
        id: '2', 
        content: 'Photosynthesis is the complex biological process by which plants convert carbon dioxide and water into glucose using chlorophyll and sunlight energy. The equation for photosynthesis is: \\[\\text{Carbon Dioxide} + \\text{Water} + \\text{Sunlight} \\rightarrow \\text{Glucose} + \\text{Oxygen}\\] or in chemical notation: \\[6\\text{CO}_2 + 6\\text{H}_2\\text{O} + \\text{light energy} \\rightarrow \\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{O}_2\\]',
        subject: 'Science',
        timestamp: new Date('2024-10-29'),
        simplified: false
      },
      {
        id: '3',
        content: 'The quadratic formula is x = (-b ± √(b²-4ac)) / 2a',
        subject: 'Math',
        timestamp: new Date('2024-10-30'),
        simplified: false
      }
    ];
    setMemories(demoMemories);
    console.log('📚 Loaded demo memories for first-time user');
  };

  const handleNewMemory = async (content: string, subject: string) => {
    const newMemory: Memory = {
      id: Date.now().toString(),
      content,
      subject,
      timestamp: new Date(),
      simplified: false
    };
    
    // Save to Supermemory.ai cloud storage
    const saved = await saveToStorage(newMemory);
    
    if (saved) {
      // Update local state after successful cloud save
      setMemories(prev => {
        const updatedMemories = [...prev, newMemory];
        console.log('✅ Memory successfully uploaded and saved:', {
          subject: newMemory.subject,
          content: content.substring(0, 50) + '...',
          totalMemories: updatedMemories.length,
          subjects: [...new Set(updatedMemories.map(m => m.subject))]
        });
        return updatedMemories;
      });
    } else {
      console.error('⚠️ Failed to save memory to cloud storage');
      // Still add to local state as fallback
      setMemories(prev => [...prev, newMemory]);
    }
  };

  const handleRecall = async (query: string) => {
    console.log('🔍 Student asking:', query);
    console.log('📚 Available memories:', memories.map(m => ({ subject: m.subject, content: m.content.substring(0, 50) + '...' })));
    
    try {
      // Use AI-powered semantic search for intelligent memory matching
      console.log('🤖 Using AI to understand the question...');
      const searchResults = await aiSearch.searchMemories(query, memories);
      
      console.log(`🎯 AI found ${searchResults.length} relevant memories:`);
      searchResults.forEach((result, i) => {
        console.log(`  ${i + 1}. ${result.memory.subject} (${result.relevanceScore}% relevant): ${result.explanation}`);
      });
      
      // Extract just the memories for the UI
      const relevantMemories = searchResults.map(result => result.memory);
      
      // Highlight the relevant memory bubbles
      setActiveMemories(relevantMemories.map(m => m.id));
      
      // Clear highlighting after 5 seconds (longer for students to see)
      setTimeout(() => setActiveMemories([]), 5000);
      
      // Return results with AI explanations for better educational context
      return searchResults;
      
    } catch (error) {
      console.error('AI search failed:', error);
      
      // Fallback to simple search if AI fails
      console.log('🔄 Falling back to simple search...');
      const simpleResults = memories
        .filter(memory => {
          const queryLower = query.toLowerCase();
          const contentLower = memory.content.toLowerCase();
          return contentLower.includes(queryLower) || memory.subject.toLowerCase().includes(queryLower);
        })
        .map(memory => ({
          memory,
          relevanceScore: 80,
          explanation: 'Simple keyword match'
        }));
        
      setActiveMemories(simpleResults.map(r => r.memory.id));
      setTimeout(() => setActiveMemories([]), 5000);
      
      return simpleResults;
    }
  };

  // Show loading state until memories are loaded
  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black text-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-green-300 to-emerald-300 bg-clip-text text-transparent">
            Initializing SuperRecall
          </h2>
          <p className="text-green-200 mt-2">Loading your neural memory grid...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-black via-gray-900 to-black p-3 relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-4 -left-4 w-72 h-72 bg-green-500 rounded-full mix-blend-screen filter blur-xl opacity-10 animate-pulse"></div>
        <div className="absolute -bottom-8 -right-4 w-72 h-72 bg-emerald-400 rounded-full mix-blend-screen filter blur-xl opacity-15 animate-pulse animation-delay-2000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-lime-500 rounded-full mix-blend-screen filter blur-xl opacity-8 animate-pulse animation-delay-4000"></div>
      </div>
      
      <div className="max-w-7xl mx-auto relative z-10 h-full">
        {/* Header */}
        <header className="text-center py-8">
          <div className="relative">
            <h1 className="text-6xl font-bold bg-gradient-to-r from-green-400 via-emerald-400 to-lime-400 bg-clip-text text-transparent mb-4 animate-pulse">
              🧠 SuperRecall
            </h1>
            <div className="absolute inset-0 text-6xl font-bold text-green-500 opacity-5 blur-sm">
              🧠 SuperRecall
            </div>
          </div>
          <p className="text-xl text-green-100 font-light">
            Your AI-powered learning companion for dyslexic students
          </p>
          <div className="flex justify-center mt-4 space-y-2 flex-col items-center">
            <div className="px-6 py-2 bg-gradient-to-r from-green-600 to-emerald-600 rounded-full text-white text-sm font-medium shadow-lg shadow-green-500/30">
              ✨ Neural AI Experience
            </div>
            
            {/* Debug Panel - Remove in production */}
            <div className="text-xs text-gray-400 bg-black/40 px-4 py-2 rounded-lg border border-gray-600/20 mt-3">
              Debug: {memories.length} memories | Subjects: {[...new Set(memories.map(m => m.subject))].join(', ')}
              <br />
              <button 
                onClick={() => {
                  console.log('🗑️ Clearing localStorage and reloading...');
                  localStorage.clear();
                  window.location.reload();
                }}
                className="mt-1 px-2 py-1 bg-red-600/20 text-red-300 rounded text-xs hover:bg-red-600/40 mr-2"
              >
                Clear Storage
              </button>
              <button 
                onClick={() => {
                  console.log('💾 Current localStorage:', localStorage.getItem('superrecall-memories'));
                  console.log('🧠 Current memories:', memories);
                }}
                className="mt-1 px-2 py-1 bg-blue-600/20 text-blue-300 rounded text-xs hover:bg-blue-600/40 mr-2"
              >
                Debug Log
              </button>
              <button 
                onClick={addDemoPhysicsMemory}
                className="mt-1 px-2 py-1 bg-purple-600/20 text-purple-300 rounded text-xs hover:bg-purple-600/40"
              >
                🧪 Add Physics Demo
              </button>
            </div>
          </div>
        </header>

        <div className="grid lg:grid-cols-2 gap-8 min-h-[600px]">
          {/* Memory Bubbles Visualization */}
          <div className="space-y-6">
            {/* Subjects Overview */}
            <SubjectsOverview memories={memories} />
            
            {/* Memory Bubbles */}
            <div className="bg-black/80 backdrop-blur-xl rounded-3xl p-6 shadow-2xl border border-green-500/30 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 via-transparent to-emerald-500/5"></div>
              <div className="relative z-10 h-full flex flex-col">
                <h2 className="text-2xl font-bold bg-gradient-to-r from-green-300 to-emerald-300 bg-clip-text text-transparent mb-4 flex items-center">
                  💭 Neural Memory Grid
                  <span className="ml-3 px-3 py-1 bg-gradient-to-r from-green-600/40 to-emerald-600/40 rounded-full text-sm text-green-300 border border-green-500/30">
                    {memories.length} nodes active
                  </span>
                </h2>
                <div className="flex-1 min-h-[400px]">
                  <MemoryBubbles 
                    memories={memories} 
                    activeMemories={activeMemories}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Chat Interface */}
          <div className="bg-black/80 backdrop-blur-xl rounded-3xl p-6 shadow-2xl border border-green-500/30 flex flex-col relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 via-transparent to-emerald-500/5"></div>
            <div className="relative z-10 flex flex-col h-full">
              <h2 className="text-2xl font-bold bg-gradient-to-r from-green-300 to-emerald-300 bg-clip-text text-transparent mb-4 flex items-center">
                💬 Neural Interface
              </h2>
            
              <div className="flex-1 flex flex-col">
                <ChatInterface 
                  onNewMemory={handleNewMemory}
                  onRecall={handleRecall}
                  memories={memories}
                />
              </div>

              {/* Voice Controls */}
              <div className="mt-6 pt-6 border-t border-gradient-to-r from-purple-500/20 to-cyan-500/20">
                <VoiceControls 
                  isListening={isListening}
                  onStartListening={() => setIsListening(true)}
                  onStopListening={() => setIsListening(false)}
                  onVoiceInput={(text: string) => {
                    // Handle voice input
                    console.log('Voice input:', text);
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Demo Instructions */}
        <div className="mt-12 bg-black/80 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-green-500/30 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 via-transparent to-emerald-500/5"></div>
          <div className="relative z-10">
            <h3 className="text-2xl font-bold bg-gradient-to-r from-green-300 to-emerald-300 bg-clip-text text-transparent mb-6 flex items-center">
              🎯 Neural Command Center
            </h3>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="p-6 bg-gradient-to-br from-green-600/20 to-black/40 rounded-2xl border border-green-400/30">
                <div className="text-green-300 font-bold text-lg mb-2">1. 💾 Memory Ingestion</div>
                <div className="text-gray-200 text-sm">Store lecture notes and watch neural nodes form in the memory grid</div>
              </div>
              <div className="p-6 bg-gradient-to-br from-emerald-600/20 to-black/40 rounded-2xl border border-emerald-400/30">
                <div className="text-emerald-300 font-bold text-lg mb-2">2. 🧠 Neural Query</div>
                <div className="text-gray-200 text-sm">Ask questions and witness synaptic connections light up the grid</div>
              </div>
              <div className="p-6 bg-gradient-to-br from-lime-600/20 to-black/40 rounded-2xl border border-lime-400/30">
                <div className="text-lime-300 font-bold text-lg mb-2">3. ✨ AI Simplification</div>
                <div className="text-gray-200 text-sm">Transform complex data into dyslexic-friendly neural patterns</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
