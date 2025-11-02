# 🧠 SuperRecall - AI-Powered Learning Assistant for Dyslexic Students# SuperRecall 🧠



> Empowering dyslexic learners with adaptive AI technology and visual memory bubbles for enhanced educational experiences.**AI-Powered Learning Assistant for Dyslexic Students**



## 🌟 OverviewSuperRecall helps dyslexic students by recording lecture notes, providing visual memory bubbles, and offering simplified explanations with voice support.



SuperRecall is an innovative Next.js application designed specifically for dyslexic students, providing an adaptive AI learning companion that simplifies complex educational content and creates engaging visual memory experiences. Built with accessibility and personalized learning at its core.## ✨ Features



## ✨ Key Features- **💭 Memory Bubbles**: Visual representation of stored memories, color-coded by subject

- **🎤 Voice Input**: Speech-to-text for hands-free note taking

### 🎯 **Adaptive AI Simplification Engine**- **🔊 Text-to-Speech**: Listen to answers and explanations

- **Smart Content Analysis**: Automatically detects and adjusts complexity levels based on user comprehension- **🧠 Smart Recall**: Ask questions and get relevant memories instantly

- **Subject-Aware Learning**: Tailors explanations for different academic subjects (Math, Science, History, etc.)- **✂️ Text Simplification**: AI-powered simplification for dyslexic learners

- **Real-time Feedback Loop**: Continuously improves responses based on user feedback ("too simple", "perfect", "too complex")- **🎨 Accessibility**: Designed specifically for learning differences



### 🗣️ **Voice-First Interface**## 🚀 Quick Start

- **Speech-to-Text Input**: Record lectures and notes using natural voice commands

- **Text-to-Speech Output**: Listen to simplified explanations and answers1. **Install dependencies:**

- **Accessibility Optimized**: Designed for users with reading difficulties   ```bash

   npm install

### 💭 **Visual Memory Bubbles**   ```

- **Color-Coded Organization**: Different colors for various subjects and complexity levels

- **Interactive Timeline**: Visual representation of learning progress and memory retention2. **Run the development server:**

- **Smart Categorization**: Automatic grouping by subject, date, and importance   ```bash

   npm run dev

### 🎓 **Intelligent Learning Features**   ```

- **Contextual Query Processing**: Handles follow-up questions and builds on previous conversations

- **Topic-Specific Flashcards**: Auto-generates multiple-choice questions from stored content3. **Open your browser:**

- **Mathematical Formula Rendering**: LaTeX support for complex equations and scientific notation   Navigate to [http://localhost:3000](http://localhost:3000)

- **Conservative AI Responses**: Only provides answers when relevant content exists in memory

## 🎯 Demo Instructions

### ☁️ **Cloud Integration**

- **Supermemory.ai Integration**: Secure cloud storage for all learning materials### Store a Memory

- **Offline Fallback**: Continues working even without internet connectivity1. Click "💾 Store Memory" 

- **Cross-Device Sync**: Access your memories from any device2. Select a subject (Math, Science, History, etc.)

3. Type or speak your lecture notes

## 🚀 Technology Stack4. Watch a new colored bubble appear!



- **Frontend**: Next.js 14 with TypeScript, Tailwind CSS, Framer Motion### Ask Questions  

- **AI Integration**: OpenAI GPT-4o-mini for adaptive text simplification1. Click "🔍 Ask Question"

- **Math Rendering**: KaTeX and react-katex for LaTeX formula support  2. Type: "What did my teacher say about photosynthesis?"

- **Cloud Storage**: Supermemory.ai API with graceful fallback3. Watch relevant bubbles light up as memories activate

- **Accessibility**: Web Speech API for voice input/output4. Get your answer with "Listen" and "Make it simpler" options

- **State Management**: React hooks with persistent local storage

### Voice Features

## 🎯 Target Audience- Click "Voice Input" to speak your notes

- Click "Test Voice" to hear SuperRecall introduce itself

- **Primary**: Students with dyslexia and reading difficulties- Use "Listen" on any answer to hear it spoken aloud

- **Secondary**: Visual learners who prefer simplified explanations

- **Educators**: Teachers looking for adaptive learning tools## 🏗️ Tech Stack

- **Parents**: Supporting children with learning differences

- **Frontend**: Next.js 14 + TypeScript + Tailwind CSS

## 🔧 Installation & Setup- **Animation**: Framer Motion for smooth bubble animations

- **Voice**: Web Speech API (built into browsers)

### Prerequisites- **AI Memory**: Supermemory.ai integration

- Node.js 18+ - **Simplification**: OpenAI GPT-4 for dyslexic-friendly text

- npm or yarn- **Icons**: Lucide React

- OpenAI API key

- Supermemory.ai account (optional)## 🎨 Memory Bubble Colors



### Environment Variables- 🔵 **Blue**: Math

Create a `.env.local` file:- 🟢 **Green**: Science  

```bash- 🔴 **Red**: History

OPENAI_API_KEY=your_openai_api_key_here- 🟣 **Purple**: English

SUPERMEMORY_API_KEY=your_supermemory_key_here  # Optional- 🟡 **Yellow**: Art

SUPERMEMORY_BASE_URL=https://api.supermemory.ai  # Optional- ⚫ **Gray**: Other

```

**SuperRecall: Give learners a superpower! 🦸‍♀️🦸‍♂️**

### Installation Steps
```bash
# Clone the repository
git clone https://github.com/yourusername/SuperRecall.git
cd SuperRecall

# Install dependencies
npm install

# Run development server
npm run dev

# Open in browser
open http://localhost:3000
```

## 🎮 Usage Guide

### Getting Started
1. **Voice Input**: Click the microphone to record lecture notes or ask questions
2. **Text Input**: Type questions or paste content to simplify
3. **Memory Storage**: All interactions are automatically saved as memory bubbles
4. **Adaptive Learning**: Provide feedback to help the AI learn your preferences

### Key Interactions
- **"Simplify this..."**: Get easier explanations of complex content
- **"Generate flashcards for..."**: Create practice questions from stored memories
- **"What did I learn about..."**: Search and retrieve past memories
- **"This is too complex/simple"**: Train the AI to your comprehension level

## 🎨 Memory Bubble Colors

- 🔵 **Blue**: Math & Mathematics
- 🟢 **Green**: Science & Biology  
- 🔴 **Red**: History & Social Studies
- 🟣 **Purple**: English & Literature
- 🟡 **Yellow**: Art & Creative Subjects
- ⚫ **Gray**: General & Other Topics

## 🏆 Demo Instructions

### Store a Memory
1. Click "💾 Store Memory" 
2. Select a subject from the dropdown
3. Type or speak your lecture notes
4. Watch a new colored bubble appear with smooth animation!

### Ask Questions  
1. Click "🔍 Ask Question"
2. Type: "What did my teacher say about photosynthesis?"
3. Watch relevant bubbles light up as memories activate
4. Get adaptive answers with "Listen" and "Make it simpler" options

### Voice Features
- Click "Voice Input" to speak your notes hands-free
- Click "Test Voice" to hear SuperRecall's introduction
- Use "Listen" button on any answer for audio output

## 🧪 Testing & Development

```bash
# Type checking
npm run type-check

# Build for production  
npm run build

# Start production server
npm start

# Lint code
npm run lint
```

## 📈 Roadmap

### Phase 1: Core Features ✅
- [x] Adaptive AI simplification
- [x] Voice input/output
- [x] Memory bubbles visualization
- [x] Cloud integration
- [x] Mathematical formula rendering
- [x] Contextual query processing

### Phase 2: Enhanced Learning 🚧
- [ ] Spaced repetition algorithms
- [ ] Progress tracking dashboard
- [ ] Collaborative learning features
- [ ] Mobile app development

### Phase 3: Advanced AI 🔮
- [ ] Multimodal learning (images, videos)
- [ ] Predictive difficulty adjustment
- [ ] Learning style detection
- [ ] AI tutoring sessions

## 🤝 Contributing

We welcome contributions! Please ensure:
1. Follow TypeScript best practices
2. Maintain accessibility standards (WCAG 2.1 AA)
3. Test voice features across different browsers
4. Ensure mobile responsiveness

## 📄 License

MIT License - see LICENSE for details.

## 🙏 Acknowledgments

- **OpenAI**: For providing the GPT-4o-mini API
- **Supermemory.ai**: For cloud memory storage capabilities
- **Next.js Team**: For the excellent React framework
- **Accessibility Community**: For guidance on inclusive design

---

**SuperRecall: Give learners a superpower! 🦸‍♀️🦸‍♂️**