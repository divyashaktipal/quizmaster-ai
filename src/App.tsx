import React, { useState, useEffect } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  User
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  onSnapshot,
  query,
  orderBy,
  addDoc,
  serverTimestamp,
  getDocs
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { 
  Trophy, 
  BookOpen, 
  Settings, 
  LogOut, 
  ChevronRight, 
  Brain, 
  MapPin, 
  Globe,
  Plus,
  Trash2,
  Edit2,
  X,
  Send,
  HelpCircle,
  Eye,
  Info,
  ArrowLeft,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn, calculateDistance } from './lib/utils';
import { chatWithAI } from './services/gemini';
import ReactMarkdown from 'react-markdown';

// --- Types ---
interface Question {
  id: string;
  type: 'mcq' | 'input';
  text: string;
  options?: string[];
  correctAnswer: string;
  hint: string;
  explanation: string;
}

interface Quiz {
  id: string;
  title: string;
  description: string;
  questions: Question[];
  createdAt: any;
}

interface Attempt {
  id: string;
  userId: string;
  quizId: string;
  score: number;
  totalQuestions: number;
  timestamp: any;
  location?: { latitude: number; longitude: number };
  userEmail?: string;
}

interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  isAdmin: boolean;
  location?: { latitude: number; longitude: number };
  totalScore: number;
}

// --- Components ---

const Button = ({ className, variant = 'primary', ...props }: any) => {
  const variants: any = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700',
    secondary: 'bg-white text-indigo-600 border border-indigo-600 hover:bg-indigo-50',
    ghost: 'bg-transparent text-gray-600 hover:bg-gray-100',
    danger: 'bg-red-600 text-white hover:bg-red-700',
  };
  return (
    <button 
      className={cn(
        'px-4 py-2 rounded-xl font-medium transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2',
        variants[variant],
        className
      )}
      {...props}
    />
  );
};

const Card = ({ children, className }: any) => (
  <div className={cn('bg-white rounded-2xl shadow-sm border border-gray-100 p-4', className)}>
    {children}
  </div>
);

const Input = ({ className, ...props }: any) => (
  <input 
    className={cn(
      'w-full px-4 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all',
      className
    )}
    {...props}
  />
);

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'dashboard' | 'quiz' | 'admin' | 'results' | 'auth'>('auth');
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [lastAttempt, setLastAttempt] = useState<Attempt | null>(null);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);

  useEffect(() => {
    const seedQuizzes = async () => {
      const q = query(collection(db, 'quizzes'));
      const snapshot = await getDocs(q);
      if (snapshot.empty) {
        await addDoc(collection(db, 'quizzes'), {
          title: 'General Knowledge AI',
          description: 'Test your knowledge on various topics with AI-powered hints.',
          createdAt: serverTimestamp(),
          questions: [
            {
              id: '1',
              type: 'mcq',
              text: 'Which planet is known as the Red Planet?',
              options: ['Venus', 'Mars', 'Jupiter', 'Saturn'],
              correctAnswer: 'Mars',
              hint: 'It is the fourth planet from the Sun.',
              explanation: 'Mars is often called the Red Planet because of iron oxide on its surface, which gives it a reddish appearance.'
            },
            {
              id: '2',
              type: 'input',
              text: 'What is the capital of France?',
              correctAnswer: 'Paris',
              hint: 'It is known as the City of Light.',
              explanation: 'Paris is the capital and most populous city of France.'
            },
            {
              id: '3',
              type: 'mcq',
              text: 'What is the largest ocean on Earth?',
              options: ['Atlantic', 'Indian', 'Arctic', 'Pacific'],
              correctAnswer: 'Pacific',
              hint: 'It covers more than 30% of the Earth\'s surface.',
              explanation: 'The Pacific Ocean is the largest and deepest of Earth\'s oceanic divisions.'
            }
          ]
        });
      }
    };
    if (profile?.isAdmin) {
      seedQuizzes();
    }
  }, [profile]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUser(user);
        const docRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          setProfile(docSnap.data() as UserProfile);
        } else {
          const newProfile = {
            uid: user.uid,
            email: user.email!,
            displayName: user.displayName || 'User',
            isAdmin: user.email === 'divyashaktipal@gmail.com', // Default admin
            totalScore: 0
          };
          await setDoc(docRef, newProfile);
          setProfile(newProfile);
        }
        setView('dashboard');
      } else {
        setUser(null);
        setProfile(null);
        setView('auth');
      }
      setLoading(false);
    });

    // Get location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        setUserLocation({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude
        });
      });
    }

    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = () => signOut(auth);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
        >
          <Brain className="w-12 h-12 text-indigo-600" />
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans selection:bg-indigo-100">
      <div className="max-w-md mx-auto min-h-screen flex flex-col relative bg-white shadow-xl overflow-hidden">
        {/* Header */}
        {view !== 'auth' && (
          <header className="px-6 py-4 flex items-center justify-between border-bottom border-gray-100 bg-white/80 backdrop-blur-md sticky top-0 z-10">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-200">
                <Brain className="w-5 h-5 text-white" />
              </div>
              <h1 className="font-bold text-lg tracking-tight">QuizMaster</h1>
            </div>
            <div className="flex items-center gap-3">
              {profile?.isAdmin && (
                <button onClick={() => setView('admin')} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                  <Settings className="w-5 h-5 text-gray-600" />
                </button>
              )}
              <button onClick={handleLogout} className="p-2 hover:bg-red-50 rounded-full transition-colors">
                <LogOut className="w-5 h-5 text-red-500" />
              </button>
            </div>
          </header>
        )}

        <main className="flex-1 overflow-y-auto px-6 py-4 pb-24">
          <AnimatePresence mode="wait">
            {view === 'auth' && <AuthView onLogin={handleLogin} />}
            {view === 'dashboard' && (
              <DashboardView 
                onStartQuiz={(quiz) => {
                  setActiveQuiz(quiz);
                  setView('quiz');
                }} 
              />
            )}
            {view === 'quiz' && activeQuiz && (
              <QuizPlayer 
                quiz={activeQuiz} 
                userLocation={userLocation}
                onComplete={(attempt) => {
                  setLastAttempt(attempt);
                  setView('results');
                }}
                onCancel={() => setView('dashboard')}
              />
            )}
            {view === 'results' && lastAttempt && (
              <ResultsView 
                attempt={lastAttempt} 
                userLocation={userLocation}
                onClose={() => setView('dashboard')} 
              />
            )}
            {view === 'admin' && (
              <AdminView onBack={() => setView('dashboard')} />
            )}
          </AnimatePresence>
        </main>

        {/* Bottom Nav */}
        {view === 'dashboard' && (
          <nav className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-8 py-4 flex justify-around items-center">
            <button className="flex flex-col items-center gap-1 text-indigo-600">
              <BookOpen className="w-6 h-6" />
              <span className="text-[10px] font-bold uppercase tracking-wider">Quizzes</span>
            </button>
            <button onClick={() => setView('results')} className="flex flex-col items-center gap-1 text-gray-400 hover:text-indigo-600 transition-colors">
              <Trophy className="w-6 h-6" />
              <span className="text-[10px] font-bold uppercase tracking-wider">Rankings</span>
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}

// --- Views ---

function AuthView({ onLogin }: any) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="h-full flex flex-col items-center justify-center text-center gap-8 py-12"
    >
      <div className="w-24 h-24 bg-indigo-600 rounded-3xl flex items-center justify-center shadow-2xl shadow-indigo-200 mb-4">
        <Brain className="w-12 h-12 text-white" />
      </div>
      <div>
        <h2 className="text-3xl font-bold mb-2">QuizMaster AI</h2>
        <p className="text-gray-500 max-w-[280px] mx-auto">
          Master any subject with AI-powered quizzes and real-time rankings.
        </p>
      </div>
      <Button onClick={onLogin} className="w-full py-4 text-lg shadow-xl shadow-indigo-100">
        <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5 mr-2" alt="Google" />
        Sign in with Google
      </Button>
    </motion.div>
  );
}

function DashboardView({ onStartQuiz }: { onStartQuiz: (quiz: Quiz) => void }) {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'quizzes'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Quiz));
      setQuizzes(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Available Quizzes</h2>
        <div className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full uppercase tracking-wider">
          {quizzes.length} Quizzes
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1,2,3].map(i => <div key={i} className="h-32 bg-gray-100 rounded-2xl animate-pulse" />)}
        </div>
      ) : quizzes.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-20" />
          <p>No quizzes available yet.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {quizzes.map((quiz) => (
            <motion.div
              key={quiz.id}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onStartQuiz(quiz)}
            >
              <Card className="cursor-pointer group">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-lg group-hover:text-indigo-600 transition-colors">{quiz.title}</h3>
                  <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-indigo-600 transition-all" />
                </div>
                <p className="text-gray-500 text-sm line-clamp-2 mb-4">{quiz.description}</p>
                <div className="flex items-center gap-4 text-xs font-medium text-gray-400">
                  <span className="flex items-center gap-1">
                    <HelpCircle className="w-3 h-3" />
                    {quiz.questions.length} Questions
                  </span>
                  <span className="flex items-center gap-1">
                    <Trophy className="w-3 h-3" />
                    100 Points
                  </span>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}

function QuizPlayer({ quiz, onComplete, onCancel, userLocation }: { quiz: Quiz, onComplete: (a: Attempt) => void, onCancel: () => void, userLocation: any }) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showHint, setShowHint] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'model', text: string }[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const currentQuestion = quiz.questions[currentIdx];

  const handleNext = () => {
    if (currentIdx < quiz.questions.length - 1) {
      setCurrentIdx(currentIdx + 1);
      setShowHint(false);
      setShowAnswer(false);
      setShowExplanation(false);
      setChatMessages([]);
    } else {
      finishQuiz();
    }
  };

  const finishQuiz = async () => {
    let score = 0;
    quiz.questions.forEach(q => {
      if (answers[q.id]?.toLowerCase().trim() === q.correctAnswer.toLowerCase().trim()) {
        score += 1;
      }
    });

    const attemptData = {
      userId: auth.currentUser!.uid,
      userEmail: auth.currentUser!.email,
      quizId: quiz.id,
      score,
      totalQuestions: quiz.questions.length,
      timestamp: serverTimestamp(),
      location: userLocation
    };

    const docRef = await addDoc(collection(db, 'attempts'), attemptData);
    onComplete({ id: docRef.id, ...attemptData, timestamp: new Date() } as any);
  };

  const handleChat = async () => {
    if (!chatInput.trim()) return;
    const msg = chatInput;
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', text: msg }]);
    setIsTyping(true);

    try {
      const response = await chatWithAI(msg, currentQuestion.text, []);
      setChatMessages(prev => [...prev, { role: 'model', text: response }]);
    } catch (err) {
      console.error(err);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="h-full flex flex-col gap-6">
      {/* Progress */}
      <div className="flex items-center justify-between">
        <button onClick={onCancel} className="p-2 -ml-2 hover:bg-gray-100 rounded-full">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1 mx-4 h-2 bg-gray-100 rounded-full overflow-hidden">
          <motion.div 
            className="h-full bg-indigo-600"
            initial={{ width: 0 }}
            animate={{ width: `${((currentIdx + 1) / quiz.questions.length) * 100}%` }}
          />
        </div>
        <span className="text-xs font-bold text-gray-400">{currentIdx + 1}/{quiz.questions.length}</span>
      </div>

      {/* Question */}
      <Card className="p-6">
        <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest mb-2 block">Question {currentIdx + 1}</span>
        <h3 className="text-xl font-bold leading-tight mb-6">{currentQuestion.text}</h3>

        {currentQuestion.type === 'mcq' ? (
          <div className="space-y-3">
            {currentQuestion.options?.map((opt, i) => (
              <button
                key={i}
                onClick={() => setAnswers({ ...answers, [currentQuestion.id]: opt })}
                className={cn(
                  'w-full p-4 rounded-xl border text-left transition-all flex items-center justify-between group',
                  answers[currentQuestion.id] === opt 
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700' 
                    : 'border-gray-100 hover:border-indigo-200'
                )}
              >
                <span className="font-medium">{opt}</span>
                {answers[currentQuestion.id] === opt && <CheckCircle2 className="w-5 h-5" />}
              </button>
            ))}
          </div>
        ) : (
          <Input 
            placeholder="Type your answer here..."
            value={answers[currentQuestion.id] || ''}
            onChange={(e: any) => setAnswers({ ...answers, [currentQuestion.id]: e.target.value })}
            className="py-4 text-lg"
          />
        )}
      </Card>

      {/* Actions */}
      <div className="grid grid-cols-3 gap-3">
        <Button variant="ghost" onClick={() => setShowHint(!showHint)} className={cn(showHint && 'text-amber-600 bg-amber-50')}>
          <HelpCircle className="w-4 h-4" />
          Hint
        </Button>
        <Button variant="ghost" onClick={() => setShowAnswer(!showAnswer)} className={cn(showAnswer && 'text-green-600 bg-green-50')}>
          <Eye className="w-4 h-4" />
          Reveal
        </Button>
        <Button variant="ghost" onClick={() => setShowExplanation(!showExplanation)} className={cn(showExplanation && 'text-indigo-600 bg-indigo-50')}>
          <Info className="w-4 h-4" />
          Explain
        </Button>
      </div>

      {/* Feedback Panels */}
      <AnimatePresence>
        {showHint && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
            <div className="bg-amber-50 border border-amber-100 p-4 rounded-xl text-amber-800 text-sm italic">
              💡 {currentQuestion.hint}
            </div>
          </motion.div>
        )}
        {showAnswer && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
            <div className="bg-green-50 border border-green-100 p-4 rounded-xl text-green-800 text-sm font-bold">
              ✅ Correct Answer: {currentQuestion.correctAnswer}
            </div>
          </motion.div>
        )}
        {showExplanation && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
            <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-xl text-indigo-800 text-sm">
              <p className="font-bold mb-1">Explanation:</p>
              {currentQuestion.explanation}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1" />

      <div className="flex gap-3">
        <Button onClick={() => setIsChatOpen(true)} variant="secondary" className="flex-1">
          <Brain className="w-5 h-5" />
          Ask AI
        </Button>
        <Button onClick={handleNext} className="flex-[2]">
          {currentIdx === quiz.questions.length - 1 ? 'Finish Quiz' : 'Next Question'}
          <ChevronRight className="w-5 h-5" />
        </Button>
      </div>

      {/* AI Chat Drawer */}
      <AnimatePresence>
        {isChatOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setIsChatOpen(false)}
              className="fixed inset-0 bg-black/20 backdrop-blur-sm z-20"
            />
            <motion.div 
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white rounded-t-3xl shadow-2xl z-30 h-[80vh] flex flex-col"
            >
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center">
                    <Brain className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h4 className="font-bold">Quiz Assistant</h4>
                    <p className="text-[10px] text-green-500 font-bold uppercase tracking-widest">Online</p>
                  </div>
                </div>
                <button onClick={() => setIsChatOpen(false)} className="p-2 hover:bg-gray-100 rounded-full">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {chatMessages.length === 0 && (
                  <div className="text-center py-12 text-gray-400">
                    <Brain className="w-12 h-12 mx-auto mb-4 opacity-10" />
                    <p className="text-sm">Ask me anything about this question!</p>
                  </div>
                )}
                {chatMessages.map((m, i) => (
                  <div key={i} className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
                    <div className={cn(
                      'max-w-[85%] p-4 rounded-2xl text-sm prose prose-sm max-w-none',
                      m.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none prose-invert' : 'bg-gray-100 text-gray-800 rounded-tl-none'
                    )}>
                      <ReactMarkdown>{m.text}</ReactMarkdown>
                    </div>
                  </div>
                ))}
                {isTyping && (
                  <div className="flex justify-start">
                    <div className="bg-gray-100 p-4 rounded-2xl rounded-tl-none flex gap-1">
                      <motion.div animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1 }} className="w-1.5 h-1.5 bg-gray-400 rounded-full" />
                      <motion.div animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-1.5 h-1.5 bg-gray-400 rounded-full" />
                      <motion.div animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-1.5 h-1.5 bg-gray-400 rounded-full" />
                    </div>
                  </div>
                )}
              </div>

              <div className="p-6 border-t border-gray-100 bg-gray-50">
                <div className="flex gap-2">
                  <Input 
                    placeholder="Type your message..." 
                    value={chatInput}
                    onChange={(e: any) => setChatInput(e.target.value)}
                    onKeyPress={(e: any) => e.key === 'Enter' && handleChat()}
                  />
                  <Button onClick={handleChat} className="px-3">
                    <Send className="w-5 h-5" />
                  </Button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function ResultsView({ attempt, userLocation, onClose }: { attempt: Attempt, userLocation: any, onClose: () => void }) {
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [tab, setTab] = useState<'district' | 'global'>('global');

  useEffect(() => {
    const q = query(collection(db, 'attempts'), orderBy('score', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Attempt));
      setAttempts(data);
    });
    return () => unsubscribe();
  }, []);

  const filteredAttempts = attempts.filter(a => {
    if (tab === 'global') return true;
    if (!userLocation || !a.location) return false;
    const dist = calculateDistance(
      userLocation.latitude, 
      userLocation.longitude, 
      a.location.latitude, 
      a.location.longitude
    );
    return dist <= 50;
  });

  const userRank = filteredAttempts.findIndex(a => a.id === attempt.id) + 1;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
      <div className="text-center py-8">
        <div className="w-20 h-20 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Trophy className="w-10 h-10 text-indigo-600" />
        </div>
        <h2 className="text-3xl font-bold mb-1">Quiz Complete!</h2>
        <p className="text-gray-500">You scored {attempt.score} out of {attempt.totalQuestions}</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card className="text-center p-6 bg-indigo-600 text-white border-none">
          <p className="text-[10px] font-bold uppercase tracking-widest opacity-70 mb-1">Score</p>
          <p className="text-3xl font-bold">{Math.round((attempt.score / attempt.totalQuestions) * 100)}%</p>
        </Card>
        <Card className="text-center p-6">
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1">Rank</p>
          <p className="text-3xl font-bold text-indigo-600">#{userRank || '-'}</p>
        </Card>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold">Leaderboard</h3>
          <div className="flex bg-gray-100 p-1 rounded-xl">
            <button 
              onClick={() => setTab('global')}
              className={cn('px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all', tab === 'global' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-400')}
            >
              <Globe className="w-3 h-3 inline mr-1" />
              Global
            </button>
            <button 
              onClick={() => setTab('district')}
              className={cn('px-3 py-1 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all', tab === 'district' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-400')}
            >
              <MapPin className="w-3 h-3 inline mr-1" />
              District
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {filteredAttempts.slice(0, 10).map((a, i) => (
            <div key={a.id} className={cn(
              'flex items-center justify-between p-4 rounded-xl border',
              a.id === attempt.id ? 'border-indigo-600 bg-indigo-50' : 'border-gray-100'
            )}>
              <div className="flex items-center gap-4">
                <span className="w-6 font-bold text-gray-400">#{i + 1}</span>
                <div>
                  <p className="font-bold text-sm">{a.userEmail?.split('@')[0]}</p>
                  <p className="text-[10px] text-gray-400">{new Date(a.timestamp?.toDate?.() || a.timestamp).toLocaleDateString()}</p>
                </div>
              </div>
              <p className="font-bold text-indigo-600">{a.score}/{a.totalQuestions}</p>
            </div>
          ))}
        </div>
      </div>

      <Button onClick={onClose} className="w-full py-4">Back to Home</Button>
    </motion.div>
  );
}

function AdminView({ onBack }: { onBack: () => void }) {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newQuiz, setNewQuiz] = useState<Partial<Quiz>>({ title: '', description: '', questions: [] });

  useEffect(() => {
    const q = query(collection(db, 'quizzes'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setQuizzes(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Quiz)));
    });
    return () => unsubscribe();
  }, []);

  const handleAddQuiz = async () => {
    if (!newQuiz.title || newQuiz.questions?.length === 0) return;
    await addDoc(collection(db, 'quizzes'), {
      ...newQuiz,
      createdAt: serverTimestamp()
    });
    setIsAdding(false);
    setNewQuiz({ title: '', description: '', questions: [] });
  };

  const deleteQuiz = async (id: string) => {
    // In a real app, delete the doc. For now, we'll just log.
    console.log('Delete quiz', id);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="p-2 -ml-2 hover:bg-gray-100 rounded-full">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="text-2xl font-bold">Admin Panel</h2>
        <Button onClick={() => setIsAdding(true)} className="p-2 rounded-full">
          <Plus className="w-5 h-5" />
        </Button>
      </div>

      <div className="space-y-4">
        {quizzes.map(quiz => (
          <Card key={quiz.id} className="flex items-center justify-between">
            <div>
              <h4 className="font-bold">{quiz.title}</h4>
              <p className="text-xs text-gray-400">{quiz.questions.length} Questions</p>
            </div>
            <div className="flex gap-2">
              <button className="p-2 text-gray-400 hover:text-indigo-600"><Edit2 className="w-4 h-4" /></button>
              <button onClick={() => deleteQuiz(quiz.id)} className="p-2 text-gray-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
            </div>
          </Card>
        ))}
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/50 backdrop-blur-sm"
          >
            <Card className="w-full max-w-sm max-h-[80vh] overflow-y-auto space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-xl">Create Quiz</h3>
                <button onClick={() => setIsAdding(false)}><X className="w-6 h-6" /></button>
              </div>
              <Input placeholder="Quiz Title" value={newQuiz.title} onChange={(e: any) => setNewQuiz({ ...newQuiz, title: e.target.value })} />
              <textarea 
                className="w-full p-4 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500"
                placeholder="Description"
                value={newQuiz.description}
                onChange={(e: any) => setNewQuiz({ ...newQuiz, description: e.target.value })}
              />
              
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h4 className="font-bold text-sm">Questions ({newQuiz.questions?.length})</h4>
                  <Button variant="secondary" className="text-xs py-1" onClick={() => {
                    const q: Question = {
                      id: Math.random().toString(36).substr(2, 9),
                      type: 'mcq',
                      text: 'New Question',
                      options: ['Option 1', 'Option 2', 'Option 3', 'Option 4'],
                      correctAnswer: 'Option 1',
                      hint: 'Think about it...',
                      explanation: 'This is why it is correct.'
                    };
                    setNewQuiz({ ...newQuiz, questions: [...(newQuiz.questions || []), q] });
                  }}>Add Question</Button>
                </div>
                {newQuiz.questions?.map((q, i) => (
                  <div key={q.id} className="p-3 bg-gray-50 rounded-xl text-xs flex justify-between items-center">
                    <span className="truncate flex-1 mr-2">{q.text}</span>
                    <button onClick={() => {
                      const qs = [...(newQuiz.questions || [])];
                      qs.splice(i, 1);
                      setNewQuiz({ ...newQuiz, questions: qs });
                    }} className="text-red-500"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>

              <Button onClick={handleAddQuiz} className="w-full py-4">Save Quiz</Button>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
