'use client';

import React from 'react';
import MathRenderer from './MathRenderer';

interface EnhancedContentRendererProps {
  content: string;
  className?: string;
}

export default function EnhancedContentRenderer({ content, className = '' }: EnhancedContentRendererProps) {
  // Function to detect and split content with math expressions
  const parseContentWithMath = (text: string) => {
    const parts: React.ReactNode[] = [];
    let currentIndex = 0;
    
    // First, auto-wrap any raw LaTeX that isn't properly delimited
    let processedText = text;
    
    // Pattern to detect raw LaTeX expressions that should be wrapped
    const rawLatexPattern = /(?<!\\[\[\(])(\\text\{[^}]+\}[^\\]*?(?:\\rightarrow|\\leftarrow|\\to)[^\\]*?\\text\{[^}]+\}|\\text\{[^}]+\}_?\{?[^}]*\}?(?:\s*[+\-=]\s*\\text\{[^}]+\}_?\{?[^}]*\}?)*|[A-Za-z0-9]+\\text\{[^}]+\}_?\{?[^}]*\}?(?:\s*[+\-=]\s*[A-Za-z0-9]*\\text\{[^}]+\}_?\{?[^}]*\}?)*)/g;
    
    // Wrap raw LaTeX expressions in display delimiters
    processedText = processedText.replace(rawLatexPattern, (match) => {
      // Don't wrap if already wrapped
      if (match.startsWith('\\[') || match.startsWith('\\(')) {
        return match;
      }
      console.log('🔧 Auto-wrapping raw LaTeX:', match);
      return `\\[${match}\\]`;
    });
    
    // Regex patterns for different math notation types
    const patterns = [
      { regex: /\\\[([\s\S]*?)\\\]/g, displayMode: true }, // Display math \[ ... \]
      { regex: /\\\(([\s\S]*?)\\\)/g, displayMode: false }, // Inline math \( ... \)
      { regex: /\$\$([\s\S]*?)\$\$/g, displayMode: true }, // Display math $$ ... $$
      { regex: /\$([^$\n]+)\$/g, displayMode: false }, // Inline math $ ... $
    ];
    
    // Find all math expressions
    const mathMatches: { start: number; end: number; content: string; displayMode: boolean }[] = [];
    
    patterns.forEach((pattern) => {
      let match;
      
      while ((match = pattern.regex.exec(processedText)) !== null) {
        const matchedContent = match[1] || match[0];
        console.log('📐 Found math match:', {
          pattern: pattern.regex.source,
          match: match[0],
          content: matchedContent,
          displayMode: pattern.displayMode
        });
        
        mathMatches.push({
          start: match.index!,
          end: match.index! + match[0].length,
          content: matchedContent,
          displayMode: pattern.displayMode
        });
      }
    });
    
    // Sort matches by position
    mathMatches.sort((a, b) => a.start - b.start);
    
    // Remove overlapping matches (keep the first one)
    const uniqueMatches = mathMatches.filter((match, index) => {
      return !mathMatches.slice(0, index).some(prevMatch => 
        match.start >= prevMatch.start && match.start < prevMatch.end
      );
    });
    
    if (uniqueMatches.length === 0) {
      // No math found, render as regular text with markdown-like formatting
      return renderFormattedText(processedText);
    }
    
    // Split text and render math + regular text
    uniqueMatches.forEach((match, index) => {
      // Add text before the math
      if (currentIndex < match.start) {
        const textPart = processedText.slice(currentIndex, match.start);
        parts.push(...renderFormattedText(textPart, index * 2));
      }
      
      // Add the math expression
      parts.push(
        <MathRenderer
          key={`math-${index}`}
          displayMode={match.displayMode}
          className="text-green-300"
        >
          {match.content}
        </MathRenderer>
      );
      
      currentIndex = match.end;
    });
    
    // Add remaining text after the last math
    if (currentIndex < processedText.length) {
      const textPart = processedText.slice(currentIndex);
      parts.push(...renderFormattedText(textPart, uniqueMatches.length * 2));
    }
    
    return parts;
  };
  
  // Function to render formatted text (bold, italic, etc.)
  const renderFormattedText = (text: string, keyOffset: number = 0): React.ReactNode[] => {
    const parts: React.ReactNode[] = [];
    const lines = text.split('\n');
    
    lines.forEach((line, lineIndex) => {
      if (lineIndex > 0) {
        parts.push(<br key={`br-${keyOffset}-${lineIndex}`} />);
      }
      
      // Handle bold text **text**
      const boldParts = line.split(/\*\*(.*?)\*\*/g);
      boldParts.forEach((part, partIndex) => {
        if (partIndex % 2 === 1) {
          // This is bold text
          parts.push(
            <strong key={`bold-${keyOffset}-${lineIndex}-${partIndex}`} className="font-bold text-green-300">
              {part}
            </strong>
          );
        } else if (part) {
          // Regular text
          parts.push(
            <span key={`text-${keyOffset}-${lineIndex}-${partIndex}`}>
              {part}
            </span>
          );
        }
      });
    });
    
    return parts;
  };
  
  return (
    <div className={`enhanced-content ${className}`}>
      {parseContentWithMath(content)}
    </div>
  );
}