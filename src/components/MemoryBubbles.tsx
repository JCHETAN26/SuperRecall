'use client';

import { motion } from 'framer-motion';
import { Memory } from '@/types';

interface MemoryBubblesProps {
  memories: Memory[];
  activeMemories: string[];
}

const subjectColors = {
  Math: 'bg-gradient-to-br from-blue-400 via-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/60',
  Science: 'bg-gradient-to-br from-emerald-400 via-green-500 to-teal-600 shadow-lg shadow-emerald-500/60', 
  History: 'bg-gradient-to-br from-red-400 via-pink-500 to-rose-600 shadow-lg shadow-pink-500/60',
  English: 'bg-gradient-to-br from-purple-400 via-violet-500 to-purple-600 shadow-lg shadow-purple-500/60',
  Art: 'bg-gradient-to-br from-yellow-400 via-orange-500 to-amber-600 shadow-lg shadow-orange-500/60'
};

// Generate dynamic colors for custom subjects
const generateCustomColor = (subject: string) => {
  const colors = [
    'bg-gradient-to-br from-lime-400 via-green-500 to-emerald-600 shadow-lg shadow-lime-500/60',
    'bg-gradient-to-br from-teal-400 via-cyan-500 to-blue-600 shadow-lg shadow-teal-500/60',
    'bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600 shadow-lg shadow-sky-500/60',
    'bg-gradient-to-br from-violet-400 via-purple-500 to-fuchsia-600 shadow-lg shadow-violet-500/60',
    'bg-gradient-to-br from-pink-400 via-rose-500 to-red-600 shadow-lg shadow-pink-500/60',
    'bg-gradient-to-br from-orange-400 via-amber-500 to-yellow-600 shadow-lg shadow-orange-500/60',
    'bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-600 shadow-lg shadow-emerald-500/60',
    'bg-gradient-to-br from-slate-400 via-zinc-500 to-gray-600 shadow-lg shadow-slate-500/60'
  ];
  
  // Use subject name to generate consistent color
  let hash = 0;
  for (let i = 0; i < subject.length; i++) {
    hash = subject.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

const getSubjectColor = (subject: string) => {
  return subjectColors[subject as keyof typeof subjectColors] || generateCustomColor(subject);
};

export default function MemoryBubbles({ memories, activeMemories }: MemoryBubblesProps) {
  return (
    <div className="relative w-full h-full min-h-[400px] overflow-hidden rounded-2xl bg-gradient-to-br from-black via-gray-900/90 to-black border border-green-500/20">
      {memories.map((memory, index) => {
        const isActive = activeMemories.includes(memory.id);
        const baseColor = getSubjectColor(memory.subject);
        const isCustomSubject = !Object.keys(subjectColors).includes(memory.subject);
        
        return (
          <motion.div
            key={memory.id}
            className={`absolute rounded-full cursor-pointer transition-all duration-300 ${baseColor} ${
              isActive ? 'ring-4 ring-green-300 shadow-2xl shadow-green-400/80 scale-125' : 'hover:shadow-xl hover:scale-110'
            } border-2 border-white/30`}
            style={{
              width: 60 + (index % 3) * 20,
              height: 60 + (index % 3) * 20,
              left: `${20 + (index * 37) % 60}%`,
              top: `${15 + (index * 31) % 70}%`,
            }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ 
              scale: isActive ? 1.2 : 1, 
              opacity: 1,
            }}
            transition={{ 
              duration: 0.5, 
              delay: index * 0.1,
              type: "spring",
              stiffness: 100 
            }}
            whileHover={{ scale: 1.1 }}
          >
            {/* Bubble Content */}
            <div className="w-full h-full flex items-center justify-center text-white font-bold text-xs relative">
              {memory.subject.slice(0, 3)}
              {/* Custom subject indicator */}
              {isCustomSubject && (
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full border border-white/50 animate-pulse">
                  <div className="w-full h-full rounded-full bg-white/20"></div>
                </div>
              )}
            </div>
            
            {/* Pulsing animation for active bubbles */}
            {isActive && (
              <>
                <motion.div
                  className="absolute inset-0 rounded-full bg-green-400/50 border-2 border-green-300/80"
                  animate={{ 
                    scale: [1, 2.2, 1],
                    opacity: [0.9, 0.1, 0.9] 
                  }}
                  transition={{ 
                    duration: 1.5, 
                    repeat: Infinity,
                    ease: "easeInOut" 
                  }}
                />
                <motion.div
                  className="absolute inset-0 rounded-full bg-emerald-400/30"
                  animate={{ 
                    scale: [1, 1.6, 1],
                    opacity: [0.7, 0.1, 0.7] 
                  }}
                  transition={{ 
                    duration: 1, 
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: 0.3
                  }}
                />
                <motion.div
                  className="absolute inset-0 rounded-full bg-lime-400/20"
                  animate={{ 
                    scale: [1, 1.2, 1],
                    opacity: [0.5, 0.1, 0.5] 
                  }}
                  transition={{ 
                    duration: 0.8, 
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: 0.6
                  }}
                />
              </>
            )}

            {/* Tooltip */}
            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-3 px-3 py-2 bg-black/90 backdrop-blur-sm border border-green-400/40 text-green-200 text-xs rounded-lg opacity-0 hover:opacity-100 transition-opacity duration-200 whitespace-nowrap pointer-events-none z-10 shadow-lg shadow-green-500/20">
              {memory.content.slice(0, 50)}...
            </div>
          </motion.div>
        );
      })}

      {/* Neural network particles */}
      {[...Array(15)].map((_, i) => {
        const positions = [
          { left: 15, top: 20 }, { left: 85, top: 30 }, { left: 25, top: 70 }, { left: 75, top: 10 },
          { left: 45, top: 80 }, { left: 65, top: 40 }, { left: 10, top: 60 }, { left: 90, top: 90 },
          { left: 30, top: 15 }, { left: 70, top: 85 }, { left: 55, top: 25 }, { left: 20, top: 45 },
          { left: 5, top: 35 }, { left: 95, top: 55 }, { left: 40, top: 5 }
        ];
        
        const position = positions[i] || { left: 50, top: 50 };
        
        return (
          <motion.div
            key={i}
            className="absolute w-1.5 h-1.5 bg-gradient-to-r from-green-400 to-emerald-400 rounded-full shadow-sm shadow-green-400/60"
            style={{
              left: `${position.left}%`,
              top: `${position.top}%`,
            }}
            animate={{
              y: [-20, 20, -20],
              x: [-10, 10, -10],
              opacity: [0.3, 1, 0.3],
              scale: [0.5, 1.5, 0.5],
            }}
            transition={{
              duration: 4 + (i * 0.2),
              repeat: Infinity,
              ease: "easeInOut",
              delay: i * 0.2,
            }}
          />
        );
      })}

      {/* Connection lines between particles */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none">
        <defs>
          <linearGradient id="connectionGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.6"/>
            <stop offset="50%" stopColor="#34d399" stopOpacity="0.4"/>
            <stop offset="100%" stopColor="#6ee7b7" stopOpacity="0.2"/>
          </linearGradient>
        </defs>
        {[...Array(6)].map((_, i) => (
          <motion.line
            key={i}
            x1={`${15 + i * 15}%`}
            y1={`${20 + i * 12}%`}
            x2={`${75 - i * 8}%`}
            y2={`${60 + i * 8}%`}
            stroke="url(#connectionGradient)"
            strokeWidth="1.5"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 0.7 }}
            transition={{ duration: 2 + i * 0.5, repeat: Infinity, repeatType: "reverse", delay: i * 0.3 }}
          />
        ))}
      </svg>

      {/* Neural Legend */}
      <div className="absolute bottom-3 left-3 bg-black/80 backdrop-blur-xl rounded-xl p-3 border border-green-400/40 shadow-lg shadow-green-500/20 z-20">
        <h4 className="text-xs font-bold text-green-300 mb-2 flex items-center">
          <span className="w-1.5 h-1.5 bg-gradient-to-r from-green-400 to-emerald-400 rounded-full mr-1.5 animate-pulse"></span>
          Neural Categories
        </h4>
        <div className="grid grid-cols-2 gap-1.5 text-[10px]">
          {Object.entries(subjectColors).map(([subject, colorClass]) => (
            <div key={subject} className="flex items-center gap-1.5">
              <div className={`w-2 h-2 rounded-full ${colorClass} border border-white/40`}></div>
              <span className="text-white font-medium">{subject}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}