'use client';

import { Memory } from '@/types';
import { useState } from 'react';
import { ChevronDown, ChevronUp, BookOpen, Sparkles } from 'lucide-react';

interface SubjectsOverviewProps {
  memories: Memory[];
}

export default function SubjectsOverview({ memories }: SubjectsOverviewProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  // Group memories by subject
  const subjectStats = memories.reduce((acc, memory) => {
    const subject = memory.subject;
    if (!acc[subject]) {
      acc[subject] = {
        count: 0,
        isCustom: !['Math', 'Science', 'History', 'English', 'Art'].includes(subject)
      };
    }
    acc[subject].count++;
    return acc;
  }, {} as Record<string, { count: number; isCustom: boolean }>);

  const subjects = Object.entries(subjectStats)
    .sort(([a], [b]) => {
      // Sort: Default subjects first, then custom subjects alphabetically
      const defaultSubjects = ['Math', 'Science', 'History', 'English', 'Art'];
      const aIsDefault = defaultSubjects.includes(a);
      const bIsDefault = defaultSubjects.includes(b);
      
      if (aIsDefault && bIsDefault) {
        return defaultSubjects.indexOf(a) - defaultSubjects.indexOf(b);
      }
      if (aIsDefault && !bIsDefault) return -1;
      if (!aIsDefault && bIsDefault) return 1;
      return a.localeCompare(b);
    });

  const getSubjectEmoji = (subject: string) => {
    const emojis: Record<string, string> = {
      Math: '🔢',
      Science: '🧪', 
      History: '📚',
      English: '📝',
      Art: '🎨'
    };
    return emojis[subject] || '✨';
  };

  if (subjects.length === 0) {
    return (
      <div className="bg-black/40 backdrop-blur-sm border border-green-400/30 rounded-xl p-4">
        <div className="flex items-center gap-2 text-green-300">
          <BookOpen className="w-5 h-5" />
          <span className="font-medium">Memory Subjects</span>
        </div>
        <p className="text-sm text-gray-400 mt-2">No memories stored yet. Start by adding your first memory!</p>
      </div>
    );
  }

  return (
    <div className="bg-black/40 backdrop-blur-sm border border-green-400/30 rounded-xl overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full p-4 flex items-center justify-between text-green-300 hover:bg-green-900/20 transition-all duration-200"
      >
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5" />
          <span className="font-medium">Memory Subjects</span>
          <span className="text-xs bg-green-600/30 px-2 py-1 rounded-full">
            {subjects.length} subject{subjects.length !== 1 ? 's' : ''}
          </span>
        </div>
        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>
      
      {isExpanded && (
        <div className="border-t border-green-400/20 p-4 space-y-2 max-h-64 overflow-y-auto scrollbar-thin scrollbar-thumb-green-600 scrollbar-track-black">
          {subjects.map(([subject, stats]) => (
            <div
              key={subject}
              className="flex items-center justify-between p-3 bg-green-900/10 hover:bg-green-900/20 rounded-lg border border-green-600/20 hover:border-green-500/40 transition-all duration-200"
            >
              <div className="flex items-center gap-3">
                <span className="text-lg">{getSubjectEmoji(subject)}</span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-green-100">{subject}</span>
                    {stats.isCustom && (
                      <div className="flex items-center gap-1 text-xs text-orange-300 bg-orange-500/20 px-2 py-0.5 rounded-full">
                        <Sparkles className="w-3 h-3" />
                        Custom
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-bold text-green-200">
                  {stats.count} memor{stats.count !== 1 ? 'ies' : 'y'}
                </div>
              </div>
            </div>
          ))}
          
          {/* Add New Subject Hint */}
          <div className="mt-4 p-3 bg-emerald-900/10 border border-emerald-500/20 rounded-lg">
            <div className="flex items-center gap-2 text-emerald-300 text-sm">
              <Sparkles className="w-4 h-4" />
              <span className="font-medium">Pro Tip:</span>
            </div>
            <p className="text-xs text-gray-300 mt-1">
              Create custom subjects like "Physics", "Algebra", "World War 2", etc. for better organization!
            </p>
          </div>
        </div>
      )}
    </div>
  );
}