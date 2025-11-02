// Adaptive Simplification Engine for SuperRecall+
// Learns user's comprehension level and adjusts complexity over time

interface UserProfile {
  id: string;
  comprehensionLevel: number; // 1-10 scale
  preferredComplexity: 'simple' | 'medium' | 'advanced';
  learningStyle: 'visual' | 'auditory' | 'kinesthetic' | 'mixed';
  subjectPreferences: Record<string, number>; // subject -> comfort level
  simplificationHistory: SimplificationEvent[];
  createdAt: Date;
  lastUpdated: Date;
}

interface SimplificationEvent {
  id: string;
  originalText: string;
  simplifiedText: string;
  complexityLevel: number;
  userFeedback?: 'too_simple' | 'perfect' | 'too_complex';
  subject: string;
  timestamp: Date;
  timeSpent: number; // seconds spent reading
}

interface AdaptiveSimplificationOptions {
  targetComplexity?: number;
  subject?: string;
  context?: string;
  maxLength?: number;
}

export class AdaptiveSimplificationEngine {
  private userProfile: UserProfile | null = null;
  private isInitialized = false;

  constructor() {
    // Don't load profile in constructor - wait for client-side initialization
  }

  private ensureInitialized() {
    if (!this.isInitialized && typeof window !== 'undefined') {
      console.log('🔄 Initializing AdaptiveSimplificationEngine on client side...');
      this.userProfile = this.loadUserProfile();
      this.isInitialized = true;
    }
  }

  private loadUserProfile(): UserProfile {
    // Check if we're in a browser environment
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return this.createNewUserProfile(false); // Don't save to storage during SSR
    }

    try {
      const stored = localStorage.getItem('superrecall-user-profile');
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          ...parsed,
          createdAt: new Date(parsed.createdAt),
          lastUpdated: new Date(parsed.lastUpdated),
          simplificationHistory: parsed.simplificationHistory.map((event: any) => ({
            ...event,
            timestamp: new Date(event.timestamp)
          }))
        };
      }
    } catch (error) {
      console.error('Failed to load user profile:', error);
    }

    // Create new user profile
    return this.createNewUserProfile();
  }

  private createNewUserProfile(saveToStorage: boolean = true): UserProfile {
    const profile: UserProfile = {
      id: Date.now().toString(),
      comprehensionLevel: 5, // Start at medium level
      preferredComplexity: 'medium',
      learningStyle: 'mixed',
      subjectPreferences: {},
      simplificationHistory: [],
      createdAt: new Date(),
      lastUpdated: new Date()
    };

    if (saveToStorage) {
      this.saveUserProfile(profile);
    }
    return profile;
  }

  private saveUserProfile(profile: UserProfile) {
    // Check if we're in a browser environment
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return;
    }

    try {
      localStorage.setItem('superrecall-user-profile', JSON.stringify(profile));
      console.log('💾 User profile saved with comprehension level:', profile.comprehensionLevel);
    } catch (error) {
      console.error('Failed to save user profile:', error);
    }
  }

  async adaptiveSimplify(
    text: string, 
    options: AdaptiveSimplificationOptions = {}
  ): Promise<{
    simplified: string;
    complexityLevel: number;
    adaptationReason: string;
  }> {
    // Ensure we're initialized on client side
    this.ensureInitialized();
    
    if (!this.userProfile) {
      console.error('❌ AdaptiveSimplificationEngine not properly initialized');
      return {
        simplified: this.fallbackSimplification(text, 5),
        complexityLevel: 5,
        adaptationReason: '📚 Using our built-in explanation system to help make this easier to understand!'
      };
    }

    // Determine target complexity based on user's profile and subject
    const targetComplexity = this.calculateTargetComplexity(
      options.subject || 'general',
      options.targetComplexity
    );

    console.log(`🧠 Adaptive simplification: targeting level ${targetComplexity}/10 for user level ${this.userProfile.comprehensionLevel}`);
    console.log('🔑 Using server-side API route for AI calls');

    try {
      // Use AI to simplify with adaptive complexity
      console.log(`🤖 Calling simplifyWithAI with level ${targetComplexity}...`);
      const simplified = await this.simplifyWithAI(text, targetComplexity, options);
      console.log(`✅ AI simplification completed: ${simplified.substring(0, 100)}...`);
      
      // Record this simplification event
      const event: SimplificationEvent = {
        id: Date.now().toString(),
        originalText: text,
        simplifiedText: simplified,
        complexityLevel: targetComplexity,
        subject: options.subject || 'general',
        timestamp: new Date(),
        timeSpent: 0 // Will be updated when user provides feedback
      };

      this.userProfile.simplificationHistory.push(event);
      this.userProfile.lastUpdated = new Date();
      this.saveUserProfile(this.userProfile);

      return {
        simplified,
        complexityLevel: targetComplexity,
        adaptationReason: `Adapted to level ${targetComplexity} for ${options.subject || 'general'} subject`
      };
    } catch (error: any) {
      console.error('❌ Adaptive simplification failed:', error);
      console.error('Error details:', error);
      console.log('🔄 Using enhanced local explanation system...');
      
      // Get the user's current level for better fallback
      const currentLevel = this.getCurrentLevel(options.subject);
      const fallbackComplexity = options.context === 'feedback_too_hard' ? Math.max(1, currentLevel - 2) : currentLevel;
      
      // Determine fallback reason based on error type
      const isTimeout = error.name === 'AbortError' || error.message.includes('timeout');
      const isRateLimit = error.message.includes('rate limit');
      
      let adaptationReason: string;
      if (isTimeout) {
        adaptationReason = `📚 Request took longer than expected, so our local system is stepping in! Adapted to level ${fallbackComplexity}/10 for your learning style.`;
      } else if (isRateLimit) {
        adaptationReason = `📚 OpenAI is busy right now, so our local system is helping out! Adapted to level ${fallbackComplexity}/10 for your learning style.`;
      } else {
        adaptationReason = `📚 Our local explanation system is helping out while OpenAI takes a quick break! Adapted to level ${fallbackComplexity}/10 for your learning style.`;
      }
      
      return {
        simplified: this.fallbackSimplification(text, fallbackComplexity, options.context),
        complexityLevel: fallbackComplexity,
        adaptationReason
      };
    }
  }

  private calculateTargetComplexity(subject: string, requestedComplexity?: number): number {
    if (requestedComplexity) return Math.max(1, Math.min(10, requestedComplexity));

    if (!this.userProfile) return 5; // Default fallback

    // Start with user's general comprehension level
    let targetLevel = this.userProfile.comprehensionLevel;

    // Adjust for subject-specific performance
    const subjectComfort = this.userProfile.subjectPreferences[subject] || 5;
    targetLevel = (targetLevel + subjectComfort) / 2;

    // Analyze recent performance for this subject
    const recentEvents = this.userProfile.simplificationHistory
      .filter(event => event.subject === subject)
      .slice(-5); // Last 5 events

    if (recentEvents.length > 0) {
      const avgFeedback = this.calculateAverageFeedbackScore(recentEvents);
      
      // Adjust based on feedback trends
      if (avgFeedback > 0.5) {
        targetLevel += 0.5; // User finds it too simple, increase complexity
      } else if (avgFeedback < -0.5) {
        targetLevel -= 0.5; // User finds it too complex, decrease complexity
      }
    }

    // Ensure within bounds
    return Math.max(1, Math.min(10, Math.round(targetLevel)));
  }

  private calculateAverageFeedbackScore(events: SimplificationEvent[]): number {
    const feedbackScores = events
      .filter(event => event.userFeedback)
      .map(event => {
        switch (event.userFeedback) {
          case 'too_simple': return 1;
          case 'perfect': return 0;
          case 'too_complex': return -1;
          default: return 0;
        }
      });

    if (feedbackScores.length === 0) return 0;
    return feedbackScores.reduce((sum: number, score) => sum + score, 0) / feedbackScores.length;
  }

  private async simplifyWithAI(
    text: string, 
    complexity: number, 
    options: AdaptiveSimplificationOptions
  ): Promise<string> {
    // Use the API route for secure server-side AI calls with retry logic
    const maxRetries = 2;
    let lastError: any;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`🔄 AI attempt ${attempt}/${maxRetries}`);
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout for AI processing
        
        const response = await fetch('/api/adaptive-simplify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            text,
            complexity,
            context: options.context,
            subject: options.subject,
          }),
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'API request failed');
        }

        const data = await response.json();
        console.log(`✅ AI succeeded on attempt ${attempt}`);
        return data.simplified;
        
      } catch (error: any) {
        lastError = error;
        const isTimeout = error.name === 'AbortError';
        console.error(`❌ AI attempt ${attempt} failed:`, isTimeout ? 'Request timeout (30s exceeded)' : error.message);
        
        // If it's a timeout or 503 error, wait before retrying
        if (attempt < maxRetries && (isTimeout || error.message.includes('503') || error.message.includes('temporarily unavailable'))) {
          console.log(`⏳ Waiting ${attempt * 2} seconds before retry...`);
          await new Promise(resolve => setTimeout(resolve, attempt * 2000));
          continue;
        }
        
        // If it's the last attempt or a non-retryable error, throw
        throw lastError;
      }
    }
    
    throw lastError;
  }

  private fallbackSimplification(text: string, targetComplexity: number = 5, context?: string): string {
    console.log(`🔄 Using enhanced local simplification for level ${targetComplexity}/10...`);
    
    // Add context-aware introduction
    let prefix = '';
    if (context === 'feedback_too_hard') {
      prefix = "💭 Let me explain this in a simpler way:\n\n";
    } else if (context === 'feedback_more_detail') {
      prefix = "🔍 Here's a more detailed explanation:\n\n";
    } else {
      prefix = "📚 Here's a clear explanation:\n\n";
    }
    
    // Comprehensive simplification dictionary
    const simplifications: Record<string, string> = {
      // Physics terms
      'quantum entanglement': 'when tiny particles become magically connected',
      'phenomenon': 'something amazing that happens',
      'particles': 'super tiny pieces of matter',
      'independently': 'on their own',
      'instantaneously': 'immediately, like magic',
      'measurement': 'checking or testing something',
      'property': 'special feature or characteristic',
      'determines': 'decides or controls',
      'corresponding': 'matching or related',
      'locality': 'being close by in space',
      'experimentally': 'through careful experiments',
      'verified': 'proven to be true',
      'cryptography': 'secret codes and hidden messages',
      'teleportation': 'moving things instantly from one place to another',
      
      // Math terms
      'quadratic': 'a special type of math equation',
      'formula': 'math recipe or rule',
      'equation': 'math problem with an equals sign',
      'variable': 'letter that stands for a number',
      'coefficient': 'number in front of a letter',
      'discriminant': 'special part of a math formula',
      
      // Science terms
      'photosynthesis': 'how plants make their own food',
      'chlorophyll': 'green stuff in plants',
      'carbon dioxide': 'gas that we breathe out',
      'glucose': 'sugar that gives energy',
      'organism': 'living thing',
      'cellular': 'having to do with tiny cells',
      'mitochondria': 'power houses of cells',
      
      // History terms
      'invasion': 'attacking and entering a country',
      'alliance': 'friendship between countries',
      'treaty': 'written agreement between countries',
      'democracy': 'when people vote to choose their leaders',
      'dictatorship': 'when one person has all the power',
      
      // General complex words
      'approximately': 'about or around',
      'significant': 'important',
      'consequently': 'as a result',
      'furthermore': 'also',
      'nevertheless': 'but still',
      'subsequently': 'after that',
      'initially': 'at first',
      'ultimately': 'in the end',
      'specifically': 'exactly',
      'particularly': 'especially'
    };
    
    let simplified = text;
    
    // Replace complex terms with simpler explanations
    for (const [complex, simple] of Object.entries(simplifications)) {
      simplified = simplified.replace(new RegExp(complex, 'gi'), simple);
    }
    
    // Break long sentences into shorter ones
    simplified = simplified
      .replace(/[;:]/g, '.') // Convert semicolons and colons to periods
      .replace(/\.\s+/g, '. ') // Normalize spacing
      .replace(/,\s+(?=\w+\s+(that|which|who))/g, '. This ') // Break up relative clauses
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim();
    
    // Split into sentences and improve them
    const sentences = simplified
      .split('.')
      .map(s => s.trim())
      .filter(s => s.length > 0)
      .map(sentence => {
        // Add simple connectors to make it flow better
        if (sentence.length > 100) {
          // Try to break very long sentences
          const midPoint = sentence.indexOf(',', sentence.length / 2);
          if (midPoint > 0) {
            const part1 = sentence.substring(0, midPoint).trim();
            const part2 = sentence.substring(midPoint + 1).trim();
            return part1 + '. Then, ' + part2;
          }
        }
        return sentence;
      });
    
    // Adjust explanation length and complexity based on target level
    let mainContent: string;
    let encouragement: string;
    
    if (targetComplexity <= 3) {
      // Elementary level - very simple
      mainContent = sentences.slice(0, 2).join('. ') + '.';
      encouragement = '\n\n🌟 **Good job asking!** You can always ask me to explain things differently if you want!';
    } else if (targetComplexity <= 6) {
      // Middle/High school level
      mainContent = sentences.slice(0, 3).join('. ') + '.';
      encouragement = '\n\n💡 **Keep exploring!** Ask me for more examples or to explain any part in detail!';
    } else {
      // College+ level
      mainContent = sentences.join('. ') + '.';
      encouragement = '\n\n🔬 **Dive deeper!** Feel free to ask for more technical details or related concepts!';
    }
    
    return prefix + mainContent + encouragement;
  }

  getUserProfile(): UserProfile {
    this.ensureInitialized();
    if (!this.userProfile) {
      // Return default profile if not initialized
      return this.createNewUserProfile(false);
    }
    return { ...this.userProfile };
  }

  // Manual comprehension level adjustment
  setComprehensionLevel(level: number, subject?: string) {
    this.ensureInitialized();
    if (!this.userProfile) return level;

    // Ensure level is within bounds
    const adjustedLevel = Math.max(1, Math.min(10, level));
    
    if (subject) {
      // Set subject-specific level
      this.userProfile.subjectPreferences[subject] = adjustedLevel;
      console.log(`🎯 Set ${subject} comprehension level to ${adjustedLevel}`);
    } else {
      // Set overall comprehension level
      this.userProfile.comprehensionLevel = adjustedLevel;
      console.log(`🧠 Set overall comprehension level to ${adjustedLevel}`);
    }

    this.userProfile.lastUpdated = new Date();
    this.saveUserProfile(this.userProfile);

    return adjustedLevel;
  }

  // Get current effective comprehension level for a subject
  getCurrentLevel(subject?: string): number {
    this.ensureInitialized();
    if (!this.userProfile) return 5; // Default fallback

    if (subject && this.userProfile.subjectPreferences[subject]) {
      return this.userProfile.subjectPreferences[subject];
    }
    return this.userProfile.comprehensionLevel;
  }

  // Set learning style preference
  setLearningStyle(style: 'visual' | 'auditory' | 'kinesthetic' | 'mixed') {
    this.ensureInitialized();
    if (!this.userProfile) return;

    this.userProfile.learningStyle = style;
    this.userProfile.lastUpdated = new Date();
    this.saveUserProfile(this.userProfile);
    console.log(`🎨 Learning style updated to: ${style}`);
  }

  recordUserFeedback(
    eventId: string, 
    feedback: 'too_simple' | 'perfect' | 'too_complex',
    timeSpent: number
  ) {
    this.ensureInitialized();
    if (!this.userProfile) return;

    const event = this.userProfile.simplificationHistory.find(e => e.id === eventId);
    if (event) {
      event.userFeedback = feedback;
      event.timeSpent = timeSpent;

      // Update user's comprehension level based on feedback
      const adjustment = feedback === 'too_simple' ? 1 : feedback === 'too_complex' ? -1 : 0;
      const newLevel = Math.max(1, Math.min(5, this.userProfile.comprehensionLevel + adjustment));
      this.setComprehensionLevel(newLevel, event.subject);
      
      this.userProfile.lastUpdated = new Date();
      this.saveUserProfile(this.userProfile);

      console.log(`📊 Feedback recorded: ${feedback}, new comprehension level: ${this.userProfile.comprehensionLevel}`);
    }
  }

  getPersonalizationStats() {
    this.ensureInitialized();
    if (!this.userProfile) {
      return {
        comprehensionLevel: 5,
        totalSimplifications: 0,
        subjectsLearned: 0,
        averageComplexity: 5,
        learningStyle: 'mixed' as const,
        recentTrend: 'stable' as const
      };
    }

    return {
      comprehensionLevel: this.userProfile.comprehensionLevel,
      totalSimplifications: this.userProfile.simplificationHistory.length,
      subjectsLearned: Object.keys(this.userProfile.subjectPreferences).length,
      averageComplexity: this.calculateAverageComplexity(),
      learningStyle: this.userProfile.learningStyle,
      recentTrend: this.getRecentTrend()
    };
  }

  private calculateAverageComplexity(): number {
    if (!this.userProfile) return 3;
    const recent = this.userProfile.simplificationHistory.slice(-10);
    if (recent.length === 0) return this.userProfile.comprehensionLevel;
    
    const sum = recent.reduce((acc, event) => acc + event.complexityLevel, 0);
    return Math.round(sum / recent.length * 10) / 10;
  }

  private getRecentTrend(): 'improving' | 'stable' | 'declining' {
    if (!this.userProfile) return 'stable';
    const recent = this.userProfile.simplificationHistory.slice(-10);
    if (recent.length < 3) return 'stable';

    const first = recent.slice(0, Math.floor(recent.length / 2));
    const second = recent.slice(Math.floor(recent.length / 2));

    const firstAvg = first.reduce((acc, e) => acc + e.complexityLevel, 0) / first.length;
    const secondAvg = second.reduce((acc, e) => acc + e.complexityLevel, 0) / second.length;

    if (secondAvg > firstAvg + 0.3) return 'improving';
    if (secondAvg < firstAvg - 0.3) return 'declining';
    return 'stable';
  }
}

// Lazy singleton instance
let adaptiveEngineInstance: AdaptiveSimplificationEngine | null = null;

export const adaptiveEngine = {
  getInstance(): AdaptiveSimplificationEngine {
    if (!adaptiveEngineInstance) {
      adaptiveEngineInstance = new AdaptiveSimplificationEngine();
    }
    return adaptiveEngineInstance;
  },

  async adaptiveSimplify(text: string, options: AdaptiveSimplificationOptions = {}) {
    return this.getInstance().adaptiveSimplify(text, options);
  },

  setComprehensionLevel(level: number, subject?: string) {
    return this.getInstance().setComprehensionLevel(level, subject);
  },

  getCurrentLevel(subject?: string) {
    return this.getInstance().getCurrentLevel(subject);
  },

  getUserProfile() {
    return this.getInstance().getUserProfile();
  },

  getPersonalizationStats() {
    return this.getInstance().getPersonalizationStats();
  },

  setLearningStyle(style: 'visual' | 'auditory' | 'kinesthetic' | 'mixed') {
    return this.getInstance().setLearningStyle(style);
  },

  recordUserFeedback(eventId: string, feedback: 'too_simple' | 'perfect' | 'too_complex', timeSpent: number) {
    return this.getInstance().recordUserFeedback(eventId, feedback, timeSpent);
  }
};