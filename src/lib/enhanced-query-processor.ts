// Enhanced AI Query Processing for SuperRecall
// Handles follow-up questions, summaries, and contextual responses

interface Memory {
  id: string;
  content: string;
  subject: string;
  timestamp: Date;
}

interface SearchResult {
  memory: Memory;
  relevanceScore: number;
  explanation: string;
}

interface QueryAnalysis {
  queryType: 'followup' | 'summary' | 'definition' | 'general' | 'specific';
  confidence: number;
  extractedTopic?: string;
  reasoning: string;
}

interface EnhancedResponse {
  response: string;
  usedMemories: SearchResult[];
  responseType: 'memory_based' | 'ai_generated' | 'hybrid';
  subject: string;
}

export class EnhancedQueryProcessor {
  private openaiApiKey: string;

  constructor() {
    this.openaiApiKey = process.env.NEXT_PUBLIC_OPENAI_API_KEY || '';
  }

  async processQuery(
    query: string, 
    memories: Memory[], 
    searchResults: SearchResult[]
  ): Promise<EnhancedResponse> {
    console.log(`🧠 Processing enhanced query: "${query}"`);
    
    try {
      // Analyze the query to understand what type of response is needed
      const queryAnalysis = await this.analyzeQuery(query, memories);
      console.log('🔍 Query analysis:', queryAnalysis);

      // Determine the subject context - be more conservative
      const primarySubject = this.determinePrimarySubjectConservative(query, searchResults, memories);
      console.log('📚 Primary subject (conservative):', primarySubject);

      // Generate appropriate response based on query type
      let enhancedResponse: EnhancedResponse;

      if (searchResults.length > 0) {
        // We have relevant memories - create hybrid response
        enhancedResponse = await this.generateHybridResponse(
          query, 
          queryAnalysis, 
          searchResults, 
          primarySubject
        );
      } else {
        // No direct memories found - generate AI response with context
        enhancedResponse = await this.generateContextualResponse(
          query, 
          queryAnalysis, 
          memories, 
          primarySubject
        );
      }

      return enhancedResponse;

    } catch (error) {
      console.error('❌ Enhanced query processing failed:', error);
      
      // Fallback to simple response
      return {
        response: this.generateFallbackResponse(query, searchResults),
        usedMemories: searchResults,
        responseType: 'memory_based',
        subject: this.determinePrimarySubject(searchResults, memories)
      };
    }
  }

  private async analyzeQuery(query: string, memories: Memory[]): Promise<QueryAnalysis> {
    const availableSubjects = [...new Set(memories.map(m => m.subject))];
    
    const prompt = `
QUERY: "${query}"

AVAILABLE MEMORY SUBJECTS: ${availableSubjects.join(', ')}

TASK: Analyze this query to understand what type of response the student needs.

Query Types:
- "followup": Follow-up questions about specific concepts (e.g., "what is CH4?", "explain benzene", "what does mitosis do?")
- "summary": Requests for summaries or overviews (e.g., "summarize organic chemistry", "give me an overview of photosynthesis")
- "definition": Direct definition requests (e.g., "define photosynthesis", "what is a molecule?")
- "specific": Specific detailed questions (e.g., "how does CH4 bond?", "steps of cell division")
- "general": General learning questions (e.g., "how do plants grow?", "why is chemistry important?")

For followup/specific questions, try to extract the main topic they're asking about.

Return ONLY a JSON object:
{
  "queryType": "one of the types above",
  "confidence": 0-100,
  "extractedTopic": "main concept they're asking about (if applicable)",
  "reasoning": "brief explanation of your analysis"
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
              content: 'You are an expert at analyzing student queries to understand their learning intent.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          max_tokens: 300,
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
      console.error('Query analysis failed:', error);
      
      // Fallback analysis
      return this.analyzeQueryFallback(query);
    }
  }

  private analyzeQueryFallback(query: string): QueryAnalysis {
    const queryLower = query.toLowerCase();
    
    // Simple pattern matching for query types
    if (queryLower.match(/what is|what are|define|explain .+[?]?$/)) {
      const topicMatch = queryLower.match(/what is (.+)|what are (.+)|define (.+)|explain (.+)/);
      return {
        queryType: 'definition',
        confidence: 80,
        extractedTopic: topicMatch ? (topicMatch[1] || topicMatch[2] || topicMatch[3] || topicMatch[4])?.trim() : undefined,
        reasoning: 'Definition request pattern detected'
      };
    }
    
    if (queryLower.includes('summarize') || queryLower.includes('overview') || queryLower.includes('summary')) {
      return {
        queryType: 'summary',
        confidence: 85,
        reasoning: 'Summary request detected'
      };
    }
    
    if (queryLower.match(/^(how|why|when|where) .+/)) {
      return {
        queryType: 'specific',
        confidence: 70,
        reasoning: 'Specific question pattern (how/why/when/where)'
      };
    }
    
    // Check if it's a short, specific term (likely a follow-up)
    if (query.trim().split(' ').length <= 3 && query.length < 20) {
      return {
        queryType: 'followup',
        confidence: 60,
        extractedTopic: query.trim(),
        reasoning: 'Short query suggests follow-up question'
      };
    }
    
    return {
      queryType: 'general',
      confidence: 50,
      reasoning: 'No specific pattern detected'
    };
  }

  private determinePrimarySubject(searchResults: SearchResult[], allMemories: Memory[]): string {
    if (searchResults.length > 0) {
      // Use the subject from the most relevant memory
      return searchResults[0].memory.subject;
    }
    
    // Fallback to most common subject
    const subjectCounts = allMemories.reduce((counts, memory) => {
      counts[memory.subject] = (counts[memory.subject] || 0) + 1;
      return counts;
    }, {} as Record<string, number>);
    
    return Object.entries(subjectCounts)
      .sort(([,a], [,b]) => b - a)[0]?.[0] || 'General';
  }

  private determinePrimarySubjectConservative(query: string, searchResults: SearchResult[], allMemories: Memory[]): string {
    // If we have search results, use those first
    if (searchResults.length > 0) {
      return searchResults[0].memory.subject;
    }
    
    // Try to detect subject from query content
    const detectedSubject = this.detectSubjectFromQuery(query, allMemories);
    if (detectedSubject) {
      return detectedSubject;
    }
    
    // If no clear detection and no memories, return a generic subject
    if (allMemories.length === 0) {
      return 'General';
    }
    
    // Fallback to most common subject only if we can't detect from query
    const subjectCounts = allMemories.reduce((counts, memory) => {
      counts[memory.subject] = (counts[memory.subject] || 0) + 1;
      return counts;
    }, {} as Record<string, number>);
    
    return Object.entries(subjectCounts)
      .sort(([,a], [,b]) => b - a)[0]?.[0] || 'General';
  }

  private detectSubjectFromQuery(query: string, memories: Memory[]): string | null {
    const queryLower = query.toLowerCase();
    const availableSubjects = [...new Set(memories.map(m => m.subject))];
    
    // Chemical/chemistry patterns
    if (queryLower.match(/ch4|methane|benzene|molecule|atom|chemical|formula|compound|reaction/)) {
      return availableSubjects.find(s => s.toLowerCase().includes('chem')) || null;
    }
    
    // Math patterns  
    if (queryLower.match(/equation|calculate|solve|\d+|\+|\-|\*|\/|=/)) {
      return availableSubjects.find(s => s.toLowerCase().includes('math')) || null;
    }
    
    // Biology patterns
    if (queryLower.match(/cell|organism|plant|animal|biology|photosynthesis|mitosis/)) {
      return availableSubjects.find(s => s.toLowerCase().includes('bio')) || null;
    }
    
    // Physics patterns
    if (queryLower.match(/physics|energy|force|velocity|acceleration|momentum/)) {
      return availableSubjects.find(s => s.toLowerCase().includes('phys')) || null;
    }
    
    // Direct subject name match
    for (const subject of availableSubjects) {
      if (queryLower.includes(subject.toLowerCase())) {
        return subject;
      }
    }
    
    return null;
  }

  private async generateHybridResponse(
    query: string,
    analysis: QueryAnalysis,
    searchResults: SearchResult[],
    subject: string
  ): Promise<EnhancedResponse> {
    const memoryContent = searchResults.map(r => r.memory.content).join('\n\n');
    
    const prompt = `
STUDENT QUERY: "${query}"
QUERY TYPE: ${analysis.queryType}
SUBJECT: ${subject}
${analysis.extractedTopic ? `SPECIFIC TOPIC: ${analysis.extractedTopic}` : ''}

RELEVANT MEMORY CONTENT:
${memoryContent}

TASK: Generate a comprehensive response that addresses the student's specific question using the provided memory content.

Guidelines:
- For "followup" questions: Focus specifically on what they're asking about (e.g., if they ask "what is CH4?" and you have organic chemistry content, explain methane specifically)
- For "definition" requests: Provide clear, concise definitions with examples
- For "summary" requests: Create organized overviews covering key points
- For "specific" questions: Give detailed explanations with step-by-step information
- Always use the memory content as your primary source
- If the memory content doesn't directly answer their question, use it as context to provide the best possible answer
- Keep explanations appropriate for dyslexic students (clear, structured, with examples)

Format your response with:
- Clear headings where appropriate
- Bullet points for lists
- Examples to illustrate concepts
- Proper LaTeX formatting for any mathematical/chemical expressions: \\[formula\\]

Generate a helpful, educational response:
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
              content: 'You are an expert educator helping dyslexic students learn. Provide clear, well-structured explanations that directly answer their questions.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          max_tokens: 800,
          temperature: 0.7
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(`OpenAI API error: ${data.error?.message}`);

      const aiResponse = data.choices[0].message.content;

      return {
        response: aiResponse,
        usedMemories: searchResults,
        responseType: 'hybrid',
        subject
      };
    } catch (error) {
      console.error('Hybrid response generation failed:', error);
      throw error;
    }
  }

  private async generateContextualResponse(
    query: string,
    analysis: QueryAnalysis,
    allMemories: Memory[],
    subject: string
  ): Promise<EnhancedResponse> {
    // Check if we have ANY memories in the detected/relevant subject area
    const subjectMemories = allMemories.filter(m => m.subject === subject);
    
    // If no memories exist in this subject area, don't generate AI response
    if (subjectMemories.length === 0) {
      console.log(`❌ No memories found in subject "${subject}" - suggesting content storage instead of AI generation`);
      
      return {
        response: this.generateNoContentResponse(query, analysis, subject),
        usedMemories: [],
        responseType: 'memory_based', // Use this to indicate it's a "no content" response
        subject
      };
    }
    
    // Check if the query is related to the existing memories in this subject
    const isQueryRelated = this.isQueryRelatedToMemories(query, subjectMemories);
    
    if (!isQueryRelated) {
      console.log(`🤔 Query "${query}" doesn't seem related to existing ${subject} memories - suggesting content addition`);
      
      return {
        response: this.generateUnrelatedQueryResponse(query, analysis, subject, subjectMemories),
        usedMemories: [],
        responseType: 'memory_based',
        subject
      };
    }
    
    // Only proceed with AI generation if we have related content
    console.log(`✅ Query is related to existing ${subject} memories - generating AI response with context`);
    
    const contextContent = subjectMemories.slice(0, 3).map(m => m.content).join('\n\n');
    
    const prompt = `
STUDENT QUERY: "${query}"
QUERY TYPE: ${analysis.queryType}
SUBJECT: ${subject}
${analysis.extractedTopic ? `SPECIFIC TOPIC: ${analysis.extractedTopic}` : ''}

RELATED MEMORY CONTEXT (for background):
${contextContent || 'No specific memories available, use general knowledge'}

TASK: The student is asking a question that isn't directly covered in their stored memories. Generate an educational response using your knowledge while relating it to their subject area when possible.

Guidelines:
- Provide accurate, educational information appropriate for the student's learning level
- If you recognize the topic from their memory context, make connections
- For chemistry questions (like "what is CH4?"), provide chemical explanations with proper formulas
- Use clear, dyslexic-friendly formatting
- Include examples and practical applications
- Use LaTeX formatting for chemical/mathematical expressions: \\[formula\\]

Generate a comprehensive educational response:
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
              content: 'You are an expert educator with deep knowledge across all academic subjects. Provide clear, accurate explanations for students.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          max_tokens: 800,
          temperature: 0.7
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(`OpenAI API error: ${data.error?.message}`);

      const aiResponse = data.choices[0].message.content;

      return {
        response: aiResponse,
        usedMemories: [],
        responseType: 'ai_generated',
        subject
      };
    } catch (error) {
      console.error('Contextual response generation failed:', error);
      throw error;
    }
  }

  private generateFallbackResponse(query: string, searchResults: SearchResult[]): string {
    if (searchResults.length > 0) {
      let response = `🤖 **Based on your stored memories:**\n\n`;
      
      searchResults.forEach((result, i) => {
        const relevanceEmoji = result.relevanceScore >= 80 ? '🎯' : result.relevanceScore >= 60 ? '✅' : '💡';
        response += `${relevanceEmoji} **Memory ${i + 1}** (${Math.round(result.relevanceScore)}% relevant):\n`;
        response += `${result.memory.content}\n\n`;
      });
      
      return response;
    }
    
    return `🤔 **I don't have specific information about "${query}" in your memory bank yet.**\n\nTo get better answers:\n• Store relevant notes about this topic\n• Ask more specific questions\n• Try rephrasing your question\n\n💡 **Tip:** The more you store, the better I can help you learn!`;
  }

  private generateNoContentResponse(query: string, analysis: QueryAnalysis, subject: string): string {
    const queryType = analysis.queryType;
    const topic = analysis.extractedTopic || query;

    if (queryType === 'definition' || queryType === 'followup') {
      return `🤔 **I don't have information about "${topic}" yet.**\n\n**To get specific answers about ${topic}:**\n• First, store some ${subject} notes or lessons\n• Include information about ${topic} in your stored content\n• Then ask follow-up questions for detailed explanations\n\n📚 **Suggestion:** Store content like:\n"${topic} is..." or "${topic} refers to..." to build your knowledge base.\n\n💡 **Remember:** I work best when I have your study materials to reference!`;
    }

    if (queryType === 'summary') {
      return `📋 **No ${subject} content to summarize yet.**\n\n**To get summaries:**\n• Store your ${subject} class notes, textbook sections, or lessons\n• Include key concepts and explanations\n• Then ask for summaries or overviews\n\n📚 **Example:** Store content about different ${subject} topics, then ask "summarize ${subject}" for a comprehensive review.\n\n💾 **Start by uploading:** Class notes, homework, or study materials in ${subject}.`;
    }

    return `🎯 **Ready to learn about ${subject}!**\n\n**To get started:**\n• Switch to "Memory Upload" mode\n• Store your ${subject} study materials\n• Include notes, definitions, and key concepts\n• Then ask questions for personalized explanations\n\n📚 **Build your ${subject} knowledge base first, then I can provide detailed, contextual answers!**\n\n💡 **Tip:** The more content you store, the better I can help with follow-up questions.`;
  }

  private generateUnrelatedQueryResponse(query: string, analysis: QueryAnalysis, subject: string, existingMemories: Memory[]): string {
    const existingTopics = existingMemories.map(m => {
      // Extract key topics from memory content (first 50 chars as preview)
      const preview = m.content.substring(0, 50).replace(/\n/g, ' ').trim();
      return preview + (m.content.length > 50 ? '...' : '');
    }).slice(0, 2); // Show up to 2 examples

    const topic = analysis.extractedTopic || query;

    return `🤔 **Your question about "${topic}" doesn't match your stored ${subject} content.**\n\n**Your current ${subject} memories cover:**\n${existingTopics.map(topic => `• ${topic}`).join('\n')}\n\n**To get answers about "${topic}":**\n• Store relevant ${subject} content that includes information about ${topic}\n• Add notes, definitions, or explanations related to ${topic}\n• Then ask follow-up questions for detailed answers\n\n💡 **Suggestion:** Upload ${subject} materials that cover ${topic}, then I can provide comprehensive explanations!`;
  }

  private isQueryRelatedToMemories(query: string, memories: Memory[]): boolean {
    const queryLower = query.toLowerCase();
    const queryWords = queryLower.split(/\s+/).filter(word => word.length > 2);
    
    // Check if any significant words from the query appear in the memories
    let totalMatches = 0;
    let totalContent = '';
    
    memories.forEach(memory => {
      const contentLower = memory.content.toLowerCase();
      totalContent += contentLower + ' ';
      
      queryWords.forEach(word => {
        if (contentLower.includes(word)) {
          totalMatches++;
        }
      });
    });
    
    // If we have less than 20% word overlap, consider it unrelated
    const matchPercentage = queryWords.length > 0 ? (totalMatches / queryWords.length) : 0;
    
    // Also check for topic-related keywords
    const hasTopicRelation = this.checkTopicRelation(queryLower, totalContent);
    
    console.log(`🔍 Query relation check: ${Math.round(matchPercentage * 100)}% word match, topic relation: ${hasTopicRelation}`);
    
    return matchPercentage >= 0.2 || hasTopicRelation; // 20% word match OR topic relation
  }

  private checkTopicRelation(queryLower: string, contentLower: string): boolean {
    // Check for conceptual relationships
    const scienceKeywords = ['atom', 'molecule', 'element', 'compound', 'reaction', 'chemical', 'formula'];
    const mathKeywords = ['number', 'equation', 'formula', 'calculate', 'solve'];
    const biologyKeywords = ['cell', 'organism', 'plant', 'animal', 'genetics'];
    
    const queryHasScience = scienceKeywords.some(keyword => queryLower.includes(keyword));
    const contentHasScience = scienceKeywords.some(keyword => contentLower.includes(keyword));
    
    const queryHasMath = mathKeywords.some(keyword => queryLower.includes(keyword));
    const contentHasMath = mathKeywords.some(keyword => contentLower.includes(keyword));
    
    const queryHasBiology = biologyKeywords.some(keyword => queryLower.includes(keyword));
    const contentHasBiology = biologyKeywords.some(keyword => contentLower.includes(keyword));
    
    return (queryHasScience && contentHasScience) || 
           (queryHasMath && contentHasMath) || 
           (queryHasBiology && contentHasBiology);
  }
}

export const enhancedQueryProcessor = new EnhancedQueryProcessor();