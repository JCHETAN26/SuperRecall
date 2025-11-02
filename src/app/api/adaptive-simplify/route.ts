import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { text, complexity, context, subject } = await request.json();
    console.log(`📝 API Route: Simplifying "${text.substring(0, 50)}..." at level ${complexity} for ${subject}`);
    
    const openaiApiKey = process.env.NEXT_PUBLIC_OPENAI_API_KEY;
    
    if (!openaiApiKey) {
      console.error('❌ OpenAI API key not configured');
      return NextResponse.json(
        { error: 'OpenAI API key not configured' },
        { status: 500 }
      );
    }

    try {
      console.log('🤖 Using OpenAI for text simplification...');
      const result = await callOpenAI(text, complexity, context, subject, openaiApiKey);
      console.log('✅ OpenAI simplification completed successfully');
      return NextResponse.json({ simplified: result, source: 'openai' });
    } catch (error: any) {
      console.error('❌ OpenAI failed:', error);
      
      // Return specific error message for rate limiting
      if (error.message.includes('rate limit')) {
        return NextResponse.json(
          { error: 'OpenAI rate limit exceeded. Please try again in a moment.' },
          { status: 429 }
        );
      }
      
      // Return service unavailable for other OpenAI errors to trigger client fallback
      return NextResponse.json(
        { error: 'AI service temporarily unavailable' },
        { status: 503 }
      );
    }

  } catch (error) {
    console.error('💥 API route error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function callOpenAI(text: string, complexity: number, context: string, subject: string, apiKey: string) {
  console.log('🤖 Calling OpenAI API...');
  const complexityDescriptions = {
    1: 'elementary school level (ages 6-8) - use very simple words and short sentences',
    2: 'elementary school level (ages 8-10) - use basic vocabulary and examples', 
    3: 'middle school level (ages 10-12) - use everyday language with simple analogies',
    4: 'early high school level (ages 12-14) - use clear explanations with examples',
    5: 'high school level (ages 14-16) - use standard vocabulary with some technical terms',
    6: 'late high school level (ages 16-18) - use more advanced concepts but keep clear',
    7: 'early college level - use academic language but explain technical terms',
    8: 'college level - use technical vocabulary appropriate for undergraduates',
    9: 'advanced undergraduate level - use specialized terminology and concepts',
    10: 'graduate/professional level - use expert-level language and concepts'
  };

  const complexityDesc = complexityDescriptions[complexity as keyof typeof complexityDescriptions] || 'appropriate level';

  let contextualHint = '';
  if (context === 'feedback_too_hard') {
    contextualHint = 'The user found the previous explanation too difficult. Make this MUCH simpler with more examples and analogies.';
  } else if (context === 'feedback_more_detail') {
    contextualHint = 'The user wants more depth and detail. Expand with additional information and technical specifics.';
  }

  let specificInstructions = '';
  if (complexity <= 3) {
    specificInstructions = `
- Use very simple words (avoid words longer than 8 letters when possible)
- Write short sentences (10-15 words maximum)
- Use analogies with everyday objects (like toys, food, animals, family situations)
- Add emojis to make it fun and engaging
- Break into small paragraphs
- Use "like" and "imagine" comparisons frequently
- Explain like you're talking to a curious child`;
  } else if (complexity <= 6) {
    specificInstructions = `
- Use clear, everyday language 
- Include practical examples and analogies from daily life
- Explain any technical terms immediately after using them
- Use bullet points or numbered lists
- Keep paragraphs short (3-4 sentences)`;
  } else {
    specificInstructions = `
- Use appropriate technical vocabulary for this level
- Provide comprehensive explanations with detailed examples
- Include connections to related concepts
- Use precise academic language while maintaining clarity`;
  }

  const prompt = `You are explaining "${subject || 'this topic'}" to someone at ${complexityDesc}.

${contextualHint}

ORIGINAL TEXT: "${text}"

SPECIFIC INSTRUCTIONS FOR LEVEL ${complexity}/10:
${specificInstructions}

ADAPTATION REQUIREMENTS:
- Level 1-3: Use simple analogies, everyday examples, very basic words, lots of "imagine" and "like" comparisons
- Level 4-6: Use clear explanations with relatable examples, define technical terms immediately  
- Level 7-10: Use technical language appropriate for that education level, provide comprehensive analysis

CRITICAL MATHEMATICAL FORMATTING RULES - THIS IS MANDATORY:
- Every single mathematical or chemical expression MUST be wrapped in \\[ \\] delimiters
- NEVER write mathematical expressions without these delimiters
- WRONG: E = mc^2 or \\text{CO}_2 + \\text{H}_2\\text{O} (these will display as plain text)
- RIGHT: \\[E = mc^2\\] or \\[\\text{CO}_2 + \\text{H}_2\\text{O}\\] (these will render properly)
- Chemistry examples: 
  * \\[\\text{Carbon Dioxide} + \\text{Water} + \\text{Sunlight} \\rightarrow \\text{Glucose} + \\text{Oxygen}\\]
  * \\[6\\text{CO}_2 + 6\\text{H}_2\\text{O} + \\text{light energy} \\rightarrow \\text{C}_6\\text{H}_{12}\\text{O}_6 + 6\\text{O}_2\\]
- Physics examples:
  * \\[F = ma\\]  
  * \\[E = mc^2\\]
- Use \\text{} for all words and chemical names inside equations
- REMEMBER: If you don't use \\[ \\] delimiters, the math will appear as ugly text!

${context === 'feedback_too_hard' ? 
  'CRITICAL: The user said the previous explanation was too hard. Make this SIGNIFICANTLY simpler with more examples.' :
  context === 'feedback_more_detail' ?
  'CRITICAL: The user wants more detail. Add deeper explanations, more examples, and technical specifics.' :
  'Provide an explanation perfectly suited for this comprehension level.'}

Write your explanation now for level ${complexity}/10:`;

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
          content: `You are an expert educational assistant specializing in adaptive learning for dyslexic students. Always provide clear, level-appropriate explanations.`
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: 800,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    const errorData = await response.text();
    console.error(`❌ OpenAI API error: ${response.status} - ${errorData}`);
    
    if (response.status === 429) {
      throw new Error(`OpenAI rate limit exceeded - too many requests`);
    } else if (response.status === 503) {
      throw new Error(`OpenAI service temporarily unavailable`);
    } else if (response.status >= 500) {
      throw new Error(`OpenAI server error: ${response.status}`);
    } else {
      throw new Error(`OpenAI API error: ${response.status} - ${errorData}`);
    }
  }

  const data = await response.json();
  return data.choices[0].message.content.trim();
}

