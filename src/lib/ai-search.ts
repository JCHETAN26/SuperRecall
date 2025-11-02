// AI-powered semantic search for memory recall

interface Memory {
  id: string;
  content: string;
  subject: string;
  timestamp: Date;
  simplified: boolean;
}

interface SearchResult {
  memory: Memory;
  relevanceScore: number;
  explanation: string;
}

interface SubjectContext {
  detectedSubject: string | null;
  confidence: number;
  reasoning: string;
}

export class AIMemorySearch {
  private openaiApiKey: string;

  constructor() {
    this.openaiApiKey = process.env.NEXT_PUBLIC_OPENAI_API_KEY || '';
  }

  async searchMemories(query: string, memories: Memory[]): Promise<SearchResult[]> {
    if (memories.length === 0) {
      console.log('❌ No memories to search');
      return [];
    }

    console.log(`🔍 Starting search for: "${query}" across ${memories.length} memories`);

    try {
      // First, detect the subject context of the question
      const subjectContext = await this.detectSubjectContext(query, memories);
      console.log('🎯 AI Subject Detection:', subjectContext);
      
      // Filter memories by detected subject (if confident enough)
      let filteredMemories = memories;
      if (subjectContext.detectedSubject && subjectContext.confidence >= 60) {
        filteredMemories = memories.filter(m => 
          m.subject.toLowerCase() === subjectContext.detectedSubject?.toLowerCase()
        );
        console.log(`📚 Filtered to ${subjectContext.detectedSubject}: ${filteredMemories.length}/${memories.length} memories`);
      } else {
        console.log('🌐 Searching across all subjects (low confidence or no subject detected)');
      }
      
      // If no memories in detected subject, fall back to all memories
      if (filteredMemories.length === 0) {
        console.log('⚠️ No memories in detected subject, expanding search to all memories');
        filteredMemories = memories;
      }
      
      // Use OpenAI for semantic understanding on filtered memories
      const relevantMemories = await this.analyzeWithOpenAI(query, filteredMemories);
      
      if (relevantMemories.length > 0) {
        console.log(`✅ OpenAI found ${relevantMemories.length} relevant memories`);
        return relevantMemories;
      }
      
      console.log('⚠️ OpenAI found no relevant memories, trying broader search');
      // Try again with all memories if filtered search returned nothing
      if (filteredMemories.length < memories.length) {
        const broadResults = await this.analyzeWithOpenAI(query, memories);
        if (broadResults.length > 0) {
          console.log(`✅ Broader search found ${broadResults.length} memories`);
          return broadResults;
        }
      }
      
      throw new Error('OpenAI search returned no results');
      
    } catch (error) {
      console.log('🔄 OpenAI failed, using local search fallback...', error);
      // Direct fallback to reliable local search
      const localResults = this.fallbackSearchWithSubjects(query, memories);
      console.log(`✅ Local search found ${localResults.length} memories`);
      return localResults;
    }
  }

  private async detectSubjectContext(query: string, memories: Memory[]): Promise<SubjectContext> {
    const availableSubjects = [...new Set(memories.map(m => m.subject))];
    
    const prompt = `
QUESTION: "${query}"

AVAILABLE SUBJECTS: ${availableSubjects.join(', ')}

TASK: Determine which subject this question belongs to based on the content and context.

Consider:
- Math questions: numbers, equations, calculations, formulas
- Science questions: plants, animals, chemistry, physics, biology
- History questions: dates, wars, countries, historical events  
- English questions: grammar, literature, writing, reading
- Art questions: drawing, colors, creativity, design
- Custom subjects: match specific topic names

Return ONLY a JSON object:
{
  "detectedSubject": "exact subject name from available subjects or null",
  "confidence": 0-100,
  "reasoning": "brief explanation"
}
`;

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.openaiApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content: 'You are a subject classification expert. Analyze questions and determine which academic subject they belong to.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          max_tokens: 200,
          temperature: 0.2
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(`OpenAI API error: ${data.error?.message}`);

      const aiResponse = data.choices[0].message.content;
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('No JSON found in response');

      return JSON.parse(jsonMatch[0]);
    } catch (error) {
      console.error('Subject detection failed:', error);
      return this.detectSubjectContextFallback(query, memories);
    }
  }

  private detectSubjectContextFallback(query: string, memories: Memory[]): SubjectContext {
    const queryLower = query.toLowerCase();
    const availableSubjects = [...new Set(memories.map(m => m.subject))];
    
    // Subject keyword patterns
    const subjectPatterns = {
      'Math': ['math', 'number', 'calculate', 'equation', 'formula', '+', '-', '*', '/', '=', 'solve', 'add', 'subtract', 'multiply', 'divide'],
      'Science': ['plant', 'animal', 'biology', 'chemistry', 'physics', 'photosynthesis', 'energy', 'cell', 'molecule', 'atom'],
      'History': ['war', 'country', 'year', 'century', 'battle', 'invasion', 'historical', 'past', '1939', 'germany', 'poland'],
      'English': ['grammar', 'write', 'read', 'literature', 'story', 'poem', 'sentence', 'word', 'language', 'essay'],
      'Art': ['draw', 'paint', 'color', 'design', 'creative', 'picture', 'artistic', 'sketch', 'canvas']
    };
    
    let bestMatch: SubjectContext = { detectedSubject: null, confidence: 0, reasoning: 'No clear subject detected' };
    
    // Check available subjects against patterns
    for (const subject of availableSubjects) {
      // Direct subject name match
      if (queryLower.includes(subject.toLowerCase())) {
        return { 
          detectedSubject: subject, 
          confidence: 95, 
          reasoning: `Direct mention of subject "${subject}"` 
        };
      }
      
      // Pattern matching
      const patterns = subjectPatterns[subject as keyof typeof subjectPatterns] || [];
      const matches = patterns.filter(pattern => queryLower.includes(pattern));
      
      if (matches.length > 0) {
        const confidence = Math.min(90, (matches.length / patterns.length) * 100 + 50);
        if (confidence > bestMatch.confidence) {
          bestMatch = {
            detectedSubject: subject,
            confidence,
            reasoning: `Matched keywords: ${matches.join(', ')}`
          };
        }
      }
    }
    
    return bestMatch;
  }

  private async analyzeWithOpenAI(query: string, memories: Memory[]): Promise<SearchResult[]> {
    const prompt = this.createAnalysisPrompt(query, memories);

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: `You are an AI assistant helping dyslexic students find relevant memories. 
            Analyze the student's question and determine which stored memories are most relevant. 
            Consider semantic meaning, not just keywords. A student asking "how do plants eat?" 
            should find memories about photosynthesis. Return a JSON array with matching memories.`
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 1000,
        temperature: 0.3
      }),
    });

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(`OpenAI API error: ${data.error?.message || 'Unknown error'}`);
    }

    const aiResponse = data.choices[0].message.content;
    return this.parseAIResponse(aiResponse, memories);
  }

  private createAnalysisPrompt(query: string, memories: Memory[]): string {
    const memoriesText = memories.map((memory, index) => 
      `Memory ${index}: [${memory.subject}] "${memory.content}"`
    ).join('\n');

    return `
STUDENT QUESTION: "${query}"

AVAILABLE MEMORIES:
${memoriesText}

TASK: Determine which memories are relevant to answer the student's question. Consider:
- Semantic meaning and concepts, not just exact keywords
- Educational connections (e.g., "how plants eat" relates to photosynthesis)
- Subject matter relationships
- Student learning context

For each relevant memory, provide:
1. Memory index (0, 1, 2, etc.)
2. Relevance score (0-100)
3. Brief explanation of why it's relevant

Return ONLY a valid JSON array like this:
[
  {
    "memoryIndex": 0,
    "relevanceScore": 95,
    "explanation": "This memory about photosynthesis directly answers how plants make food"
  }
]

If no memories are relevant, return an empty array: []
`;
  }

  private parseAIResponse(aiResponse: string, memories: Memory[]): SearchResult[] {
    try {
      // Extract JSON from the response
      const jsonMatch = aiResponse.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        console.log('No JSON found in AI response:', aiResponse);
        return [];
      }

      const analysisResults = JSON.parse(jsonMatch[0]);
      
      return analysisResults
        .filter((result: any) => 
          result.memoryIndex >= 0 && 
          result.memoryIndex < memories.length && 
          result.relevanceScore > 30 // Only include memories with decent relevance
        )
        .map((result: any) => ({
          memory: memories[result.memoryIndex],
          relevanceScore: result.relevanceScore,
          explanation: result.explanation
        }))
        .sort((a: SearchResult, b: SearchResult) => b.relevanceScore - a.relevanceScore); // Sort by relevance

    } catch (error) {
      console.error('Failed to parse AI response:', error, aiResponse);
      return [];
    }
  }

  private fallbackSearchWithSubjects(query: string, memories: Memory[]): SearchResult[] {
    // First try to detect subject context
    const subjectContext = this.detectSubjectContextFallback(query, memories);
    
    // Filter by subject if confident
    let filteredMemories = memories;
    if (subjectContext.detectedSubject && subjectContext.confidence >= 60) {
      filteredMemories = memories.filter(m => 
        m.subject.toLowerCase() === subjectContext.detectedSubject?.toLowerCase()
      );
      console.log(`📚 Fallback filtering to ${subjectContext.detectedSubject}: ${filteredMemories.length} memories`);
    }
    
    // If no memories in detected subject, use all memories
    if (filteredMemories.length === 0) {
      filteredMemories = memories;
    }
    
    return this.simpleSearch(query, filteredMemories);
  }

  private simpleSearch(query: string, memories: Memory[]): SearchResult[] {
    const queryLower = query.toLowerCase();
    
    return memories
      .map(memory => {
        const contentLower = memory.content.toLowerCase();
        const subjectLower = memory.subject.toLowerCase();
        
        let score = 0;
        let explanation = '';
        
        // Direct matches
        if (contentLower.includes(queryLower)) {
          score = 90;
          explanation = 'Direct content match';
        } else if (subjectLower.includes(queryLower)) {
          score = 70;
          explanation = 'Subject area match';
        } else {
          // Word-based matching
          const queryWords = queryLower.split(/\s+/).filter(word => word.length > 2);
          const matchedWords = queryWords.filter(word => contentLower.includes(word));
          
          if (matchedWords.length > 0) {
            score = (matchedWords.length / queryWords.length) * 60;
            explanation = `Matched keywords: ${matchedWords.join(', ')}`;
          }
        }
        
        return {
          memory,
          relevanceScore: score,
          explanation
        };
      })
      .filter(result => result.relevanceScore > 30)
      .sort((a, b) => b.relevanceScore - a.relevanceScore);
  }

  // Keep the old method name for backward compatibility
  private fallbackSearch(query: string, memories: Memory[]): SearchResult[] {
    return this.fallbackSearchWithSubjects(query, memories);
  }
}

// Export a singleton instance
export const aiSearch = new AIMemorySearch();