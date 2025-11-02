'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, CheckCircle, XCircle, RotateCcw, ArrowRight, ArrowLeft, Zap } from 'lucide-react';
import { MCQ } from '@/types';

interface TopicFlashcardsProps {
  topic: string;
  subject: string;
  mcqs: MCQ[];
  onClose: () => void;
}

export default function TopicFlashcards({ topic, subject, mcqs, onClose }: TopicFlashcardsProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [answers, setAnswers] = useState<(number | null)[]>(new Array(mcqs.length).fill(null));
  const [completed, setCompleted] = useState(false);

  const currentMCQ = mcqs[currentIndex];
  const isCorrect = selectedAnswer === currentMCQ.correctAnswer;
  
  // Group MCQs by difficulty for progress display
  const easyMCQs = mcqs.filter(q => q.difficulty === 'easy');
  const mediumMCQs = mcqs.filter(q => q.difficulty === 'medium');
  const hardMCQs = mcqs.filter(q => q.difficulty === 'hard');

  const handleAnswerSelect = (answerIndex: number) => {
    if (showResult) return;
    
    setSelectedAnswer(answerIndex);
    setShowResult(true);
    
    // Update answers array
    const newAnswers = [...answers];
    newAnswers[currentIndex] = answerIndex;
    setAnswers(newAnswers);
  };

  const handleNext = () => {
    if (currentIndex < mcqs.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setSelectedAnswer(answers[currentIndex + 1]);
      setShowResult(answers[currentIndex + 1] !== null);
    } else {
      setCompleted(true);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setSelectedAnswer(answers[currentIndex - 1]);
      setShowResult(answers[currentIndex - 1] !== null);
    }
  };

  const calculateScore = () => {
    return answers.reduce((score: number, answer, index) => {
      return answer === mcqs[index].correctAnswer ? score + 1 : score;
    }, 0);
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'text-green-400 bg-green-900/30 border-green-500/50';
      case 'medium': return 'text-yellow-400 bg-yellow-900/30 border-yellow-500/50';
      case 'hard': return 'text-red-400 bg-red-900/30 border-red-500/50';
      default: return 'text-gray-400 bg-gray-900/30 border-gray-500/50';
    }
  };

  if (!mcqs.length) {
    return (
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-gradient-to-br from-gray-900 to-black border border-red-500/30 rounded-2xl p-8 max-w-md">
          <h3 className="text-xl font-bold text-red-400 mb-4">❌ No Flashcards Available</h3>
          <p className="text-gray-300 mb-6">Unable to generate flashcards for this topic right now.</p>
          <button
            onClick={onClose}
            className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  if (completed) {
    const score = calculateScore();
    const percentage = Math.round((score / mcqs.length) * 100);
    
    return (
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <motion.div 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-gradient-to-br from-purple-900/50 to-pink-900/50 border border-purple-500/50 rounded-2xl p-8 max-w-2xl w-full"
        >
          <div className="text-center">
            <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
              <Brain className="w-12 h-12 text-white" />
            </div>
            
            <h2 className="text-3xl font-bold bg-gradient-to-r from-purple-300 to-pink-300 bg-clip-text text-transparent mb-4">
              🎉 Flashcards Complete!
            </h2>
            
            <div className="mb-6">
              <div className="text-6xl font-bold text-white mb-2">{score}/{mcqs.length}</div>
              <div className="text-2xl text-purple-300">{percentage}% Correct</div>
            </div>
            
            <div className="mb-8 p-4 bg-black/40 rounded-lg">
              <h3 className="text-lg font-semibold text-purple-300 mb-3">📚 Topic Mastery: {topic}</h3>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div className="text-center">
                  <div className="text-green-400 font-bold">Easy</div>
                  <div className="text-gray-300">
                    {answers.slice(0, 5).filter((answer, i) => answer === mcqs[i].correctAnswer).length}/5
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-yellow-400 font-bold">Medium</div>
                  <div className="text-gray-300">
                    {answers.slice(5, 10).filter((answer, i) => answer === mcqs[i + 5].correctAnswer).length}/5
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-red-400 font-bold">Hard</div>
                  <div className="text-gray-300">
                    {answers.slice(10, 15).filter((answer, i) => answer === mcqs[i + 10].correctAnswer).length}/5
                  </div>
                </div>
              </div>
            </div>
            
            <div className="flex gap-4 justify-center">
              <button
                onClick={() => {
                  setCurrentIndex(0);
                  setAnswers(new Array(mcqs.length).fill(null));
                  setSelectedAnswer(null);
                  setShowResult(false);
                  setCompleted(false);
                }}
                className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white rounded-lg transition-all duration-200 flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Try Again
              </button>
              <button
                onClick={onClose}
                className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-gradient-to-br from-gray-900 to-black border border-green-500/30 rounded-2xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold bg-gradient-to-r from-green-300 to-emerald-300 bg-clip-text text-transparent">
              🧠 {topic} Flashcards
            </h2>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-sm text-gray-400">📚 {subject}</span>
              <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getDifficultyColor(currentMCQ.difficulty)}`}>
                {currentMCQ.difficulty.toUpperCase()}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Progress Bar */}
        <div className="mb-6">
          <div className="flex justify-between text-sm text-gray-400 mb-2">
            <span>Question {currentIndex + 1} of {mcqs.length}</span>
            <span>{Math.round(((currentIndex + 1) / mcqs.length) * 100)}% Complete</span>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-2">
            <div 
              className="bg-gradient-to-r from-green-500 to-emerald-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${((currentIndex + 1) / mcqs.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Question */}
        <div className="mb-8">
          <h3 className="text-xl font-semibold text-white mb-6 leading-relaxed">
            {currentMCQ.question}
          </h3>
          
          <div className="grid gap-3">
            {currentMCQ.options.map((option, index) => {
              let buttonClass = "p-4 text-left rounded-xl border transition-all duration-200 ";
              
              if (!showResult) {
                buttonClass += "border-gray-600 bg-gray-800/50 hover:bg-gray-700/50 hover:border-green-500/50 cursor-pointer";
              } else if (index === currentMCQ.correctAnswer) {
                buttonClass += "border-green-500 bg-green-900/30 text-green-300";
              } else if (index === selectedAnswer && selectedAnswer !== currentMCQ.correctAnswer) {
                buttonClass += "border-red-500 bg-red-900/30 text-red-300";
              } else {
                buttonClass += "border-gray-600 bg-gray-800/30 text-gray-400";
              }
              
              return (
                <motion.button
                  key={index}
                  onClick={() => handleAnswerSelect(index)}
                  className={buttonClass}
                  whileHover={!showResult ? { scale: 1.02 } : {}}
                  whileTap={!showResult ? { scale: 0.98 } : {}}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-sm font-bold">
                      {String.fromCharCode(65 + index)}
                    </div>
                    <span className="flex-1">{option}</span>
                    {showResult && index === currentMCQ.correctAnswer && (
                      <CheckCircle className="w-5 h-5 text-green-400" />
                    )}
                    {showResult && index === selectedAnswer && selectedAnswer !== currentMCQ.correctAnswer && (
                      <XCircle className="w-5 h-5 text-red-400" />
                    )}
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Explanation */}
        <AnimatePresence>
          {showResult && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mb-6 p-4 rounded-lg border ${isCorrect ? 'bg-green-900/20 border-green-500/50' : 'bg-red-900/20 border-red-500/50'}`}
            >
              <div className="flex items-start gap-3">
                {isCorrect ? (
                  <CheckCircle className="w-5 h-5 text-green-400 mt-0.5 flex-shrink-0" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-400 mt-0.5 flex-shrink-0" />
                )}
                <div>
                  <div className={`font-semibold mb-1 ${isCorrect ? 'text-green-300' : 'text-red-300'}`}>
                    {isCorrect ? '✅ Correct!' : '❌ Incorrect'}
                  </div>
                  <p className="text-gray-300 text-sm">{currentMCQ.explanation}</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation */}
        <div className="flex justify-between items-center">
          <button
            onClick={handlePrevious}
            disabled={currentIndex === 0}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-500 text-white rounded-lg transition-colors flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Previous
          </button>
          
          <div className="flex gap-2">
            {mcqs.map((_, index) => (
              <div
                key={index}
                className={`w-3 h-3 rounded-full ${
                  index === currentIndex 
                    ? 'bg-green-500' 
                    : answers[index] !== null 
                      ? 'bg-green-600/50' 
                      : 'bg-gray-600'
                }`}
              />
            ))}
          </div>
          
          {showResult && (
            <button
              onClick={handleNext}
              className="px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white rounded-lg transition-all duration-200 flex items-center gap-2"
            >
              {currentIndex === mcqs.length - 1 ? 'Finish' : 'Next'}
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}