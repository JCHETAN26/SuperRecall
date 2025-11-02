'use client';

import { useEffect, useRef } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface MathRendererProps {
  children: string;
  className?: string;
  displayMode?: boolean;
}

export default function MathRenderer({ children, className = '', displayMode = false }: MathRendererProps) {
  const mathRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (mathRef.current && children) {
      try {
        // Clean and prepare the LaTeX expression
        let mathExpression = children
          .replace(/\\\[|\\\]/g, '') // Remove \[ and \]
          .replace(/\\\(|\\\)/g, '') // Remove \( and \)
          .replace(/\\rightarrow/g, '\\rightarrow') // Chemistry arrows
          .replace(/\\leftarrow/g, '\\leftarrow')
          .replace(/\\psi/g, '\\psi') // Ensure psi is properly formatted
          .replace(/\\frac\{1\}\{\\sqrt\{2\}\}/g, '\\frac{1}{\\sqrt{2}}') // Fix common fraction formatting
          .replace(/\\rangle/g, '\\rangle')
          .replace(/\\langle/g, '\\langle')
          .replace(/\\uparrow/g, '\\uparrow')
          .replace(/\\downarrow/g, '\\downarrow')
          .trim();

        // Handle specific quantum mechanics notation
        if (mathExpression.includes('psi') || mathExpression.includes('rangle') || mathExpression.includes('langle')) {
          mathExpression = mathExpression
            .replace(/\|([^⟩]+)⟩/g, '|$1\\rangle') // Convert |state⟩ to |state\rangle
            .replace(/⟨([^|]+)\|/g, '\\langle$1|') // Convert ⟨state| to \langle state|
            .replace(/\|([^\\]+)\\/g, '|$1\\rangle') // Fix incomplete rangle
            .replace(/\\rangle_([AB])/g, '\\rangle_$1'); // Fix subscripts
        }

        katex.render(mathExpression, mathRef.current, {
          displayMode,
          throwOnError: false,
          errorColor: '#ff6b6b',
          macros: {
            // Quantum mechanics macros
            '\\psi': '\\psi',
            '\\Psi': '\\Psi',
            '\\uparrow': '\\uparrow',
            '\\downarrow': '\\downarrow',
            // Chemistry macros
            '\\ce': '\\text{#1}', // Chemical equations
            '\\rightarrow': '\\rightarrow',
            '\\leftarrow': '\\leftarrow',
            '\\leftrightarrow': '\\leftrightarrow',
            // Text shortcuts for common chemistry terms
            '\\CO': '\\text{CO}_2',
            '\\HO': '\\text{H}_2\\text{O}',
            '\\glucose': '\\text{C}_6\\text{H}_{12}\\text{O}_6',
            '\\oxygen': '\\text{O}_2'
          },
          trust: true
        });
      } catch (error) {
        // Fallback to original text if rendering fails
        if (mathRef.current) {
          mathRef.current.textContent = children;
        }
      }
    }
  }, [children, displayMode]);

  return (
    <span 
      ref={mathRef} 
      className={`math-renderer ${displayMode ? 'block my-4' : 'inline'} ${className}`}
      style={{
        fontSize: displayMode ? '1.2em' : '1em',
        lineHeight: displayMode ? '1.6' : '1.4'
      }}
    />
  );
}