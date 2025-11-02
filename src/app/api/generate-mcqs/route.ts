import { NextRequest, NextResponse } from 'next/server';

interface MCQ {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  difficulty: 'easy' | 'medium' | 'hard';
  explanation: string;
}

export async function POST(request: NextRequest) {
  try {
    const { topic, subject, userLevel } = await request.json();
    console.log(`📚 Generating MCQs for topic: "${topic}" in ${subject} (user level: ${userLevel})`);
    
    const openaiApiKey = process.env.NEXT_PUBLIC_OPENAI_API_KEY;
    
    if (!openaiApiKey) {
      return NextResponse.json(
        { error: 'OpenAI API key not configured' },
        { status: 500 }
      );
    }

    try {
      console.log('🤖 Generating MCQs with OpenAI...');
      const mcqs = await generateMCQsWithOpenAI(topic, subject, userLevel, openaiApiKey);
      console.log(`✅ Generated ${mcqs.length} MCQs successfully`);
      return NextResponse.json({ mcqs, source: 'openai' });
    } catch (error: any) {
      console.error('❌ OpenAI MCQ generation failed:', error);
      
      // Return specific error message for rate limiting
      if (error.message.includes('rate limit')) {
        return NextResponse.json(
          { error: 'OpenAI rate limit exceeded. Please try again in a moment.' },
          { status: 429 }
        );
      }
      
      return NextResponse.json(
        { error: 'AI service temporarily unavailable for MCQ generation' },
        { status: 503 }
      );
    }

  } catch (error) {
    console.error('💥 MCQ API route error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function generateMCQsWithOpenAI(topic: string, subject: string, userLevel: number, apiKey: string): Promise<MCQ[]> {
  const prompt = `Generate 15 multiple-choice questions about "${topic}" in ${subject}. The user's comprehension level is ${userLevel}/10.

Create exactly:
- 5 EASY questions (basic concepts, simple recall)
- 5 MEDIUM questions (application of concepts, connections) 
- 5 HARD questions (analysis, synthesis, complex scenarios)

Format your response as a valid JSON array of objects with this exact structure:
[
  {
    "id": "unique_id_1",
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswer": 0,
    "difficulty": "easy",
    "explanation": "Why this answer is correct and brief concept explanation"
  }
]

Requirements:
- Questions should be educational and build understanding
- Each question must have exactly 4 options (A, B, C, D)
- correctAnswer is the index (0, 1, 2, or 3) of the correct option
- Make questions progressively harder within each difficulty level
- Focus specifically on "${topic}" - don't include unrelated concepts
- explanations should be 1-2 sentences explaining the correct answer

Generate diverse question types: definitions, applications, comparisons, cause-effect, examples, and analysis.

Return ONLY the JSON array, no other text.`;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are an expert educational content creator who generates high-quality multiple-choice questions for adaptive learning. Always return valid JSON.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: 2000,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    const errorData = await response.text();
    throw new Error(`OpenAI API error: ${response.status} - ${errorData}`);
  }

  const data = await response.json();
  const content = data.choices[0].message.content.trim();
  
  try {
    const mcqs = JSON.parse(content);
    
    // Validate the structure
    if (!Array.isArray(mcqs) || mcqs.length !== 15) {
      throw new Error('Invalid MCQ structure - expected array of 15 questions');
    }
    
    // Validate each MCQ has required fields
    mcqs.forEach((mcq, index) => {
      if (!mcq.id || !mcq.question || !Array.isArray(mcq.options) || 
          mcq.options.length !== 4 || typeof mcq.correctAnswer !== 'number' || 
          !mcq.difficulty || !mcq.explanation) {
        throw new Error(`Invalid MCQ structure at index ${index}`);
      }
    });
    
    return mcqs;
  } catch (parseError) {
    console.error('Failed to parse MCQ JSON:', content);
    throw new Error('Failed to parse AI response as valid JSON');
  }
}

