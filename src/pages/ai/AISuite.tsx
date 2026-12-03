import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link, useOutletContext } from 'react-router-dom';
import { 
  Sparkles, MessageSquare, FileCheck, Target, GraduationCap, 
  Compass, ShieldCheck, Crown, Lock, Send, CheckCircle2, 
  AlertTriangle, ChevronRight, RefreshCw, Zap, Award, BookOpen, 
  TrendingUp, Building, ArrowRight, User as UserIcon, Bot, ChevronDown, 
  ChevronUp, ExternalLink, ShieldAlert, Check, Play, Star
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import aiService, { 
  ResumeScoreResult, JobMatchResult, SkillGapResult, 
  InterviewQuestion, TrustSafetyResult, CareerPathResult 
} from '../../services/aiService';
import jobService from '../../services/jobService';
import { Job } from '../../types';

type AIToolKey = 'chat' | 'interview' | 'resume-score' | 'job-match' | 'skill-gap' | 'career-path' | 'scam-detector';

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  time: string;
  actions?: { label: string; action: string; path?: string }[];
}

const QUICK_PROMPTS = [
  '📊 How is my ATS Resume Score?',
  '🎯 Match my resume to jobs',
  '🧠 Top Python & Java interview questions',
  '💰 Expected salary in Chennai?',
  '🚀 What skills should I learn next?'
];

const TARGET_ROLES = [
  'Senior Software Engineer',
  'Full Stack Developer',
  'Backend Architect',
  'AI / ML Engineer',
  'DevOps & Cloud Engineer',
  'Mobile App Developer'
];

export const AISuite: React.FC = () => {
  const { tool } = useParams<{ tool?: string }>();
  const navigate = useNavigate();
  const { user, isProUser } = useAuth();
  const { openProModal } = useOutletContext<{ openProModal: () => void }>();

  // Determine active tool
  const validTools: AIToolKey[] = ['chat', 'interview', 'resume-score', 'job-match', 'skill-gap', 'career-path', 'scam-detector'];
  const initialTool: AIToolKey = validTools.includes(tool as AIToolKey) ? (tool as AIToolKey) : 'chat';
  const [activeTool, setActiveTool] = useState<AIToolKey>(initialTool);

  useEffect(() => {
    if (tool && validTools.includes(tool as AIToolKey)) {
      setActiveTool(tool as AIToolKey);
    }
  }, [tool]);

  const handleSelectTool = (t: AIToolKey) => {
    setActiveTool(t);
    navigate(`/ai/${t}`);
  };

  const isPro = isProUser();

  // -------------------------------------------------------------
  // 1. AI COPILOT CHAT STATE
  // -------------------------------------------------------------
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm1',
      sender: 'ai',
      text: `Hello ${user?.name || 'there'}! 👋 I am your **JoBuffer AI Career Copilot**.\n\nI can analyze your resume, recommend top matching jobs, coach you through interview questions, and identify skill gaps for higher pay.\n\nHow can I help your job search today?`,
      time: 'Just now',
      actions: [
        { label: '📊 Check Resume ATS Score', action: 'navigate', path: '/ai/resume-score' },
        { label: '🧠 AI Interview Prep', action: 'navigate', path: '/ai/interview' },
        { label: '🔍 Find High-Match Jobs', action: 'navigate', path: '/jobs' }
      ]
    }
  ]);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatScrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSendChat = async (textToSend?: string) => {
    if (!isPro) {
      openProModal();
      return;
    }
    const q = (textToSend || chatInput).trim();
    if (!q) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: q,
      time: 'Just now'
    };
    setMessages(prev => [...prev, userMsg]);
    if (!textToSend) setChatInput('');
    setIsTyping(true);

    try {
      const res = await aiService.chatWithCopilot(q, user);
      setMessages(prev => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: res.reply,
          time: 'Just now',
          actions: res.suggestedActions
        }
      ]);
    } catch {
      const fallback = aiService.generateChatbotResponse(q, user);
      setMessages(prev => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: fallback.reply,
          time: 'Just now',
          actions: fallback.suggestedActions
        }
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  // -------------------------------------------------------------
  // 2. INTERVIEW COACH STATE
  // -------------------------------------------------------------
  const [activeCategory, setActiveCategory] = useState('All');
  const [interviewQuestions, setInterviewQuestions] = useState<InterviewQuestion[]>(aiService.getInterviewQuestions());
  const [expandedQuestionId, setExpandedQuestionId] = useState<string | null>('q1');
  const [practiceAnswers, setPracticeAnswers] = useState<Record<string, string>>({});
  const [evaluations, setEvaluations] = useState<Record<string, any>>({});
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);

  useEffect(() => {
    if (!isPro) return;
    aiService.fetchInterviewQuestionsAPI(user?.headline || 'Frontend Developer', activeCategory)
      .then(qList => {
        if (qList && qList.length > 0) {
          setInterviewQuestions(qList);
        }
      })
      .catch(() => {});
  }, [activeCategory, user?.headline, isPro]);

  const handleEvaluateAnswer = async (qId: string, qText: string) => {
    if (!isPro) {
      openProModal();
      return;
    }
    const ans = practiceAnswers[qId] || '';
    if (!ans.trim()) return;

    setEvaluatingId(qId);
    try {
      const res = await aiService.evaluateInterviewAnswerAPI(qText, ans);
      setEvaluations(prev => ({ ...prev, [qId]: res }));
    } catch {
      const fallback = aiService.evaluateCandidateAnswer(qText, ans);
      setEvaluations(prev => ({ ...prev, [qId]: fallback }));
    } finally {
      setEvaluatingId(null);
    }
  };

  // -------------------------------------------------------------
  // 3. ATS RESUME SCORE STATE
  // -------------------------------------------------------------
  const [scoreData, setScoreData] = useState<ResumeScoreResult | null>(null);
  const [loadingScore, setLoadingScore] = useState(false);

  useEffect(() => {
    if (activeTool === 'resume-score' && !scoreData) {
      loadResumeScore();
    }
  }, [activeTool]);

  const loadResumeScore = async () => {
    setLoadingScore(true);
    try {
      const skills = Array.isArray(user?.skills) ? user.skills : [];
      const res = await aiService.scoreResumeDeep(
        user?.resumeName || `${user?.name || 'Candidate'} Resume`,
        user?.headline || '',
        skills
      );
      setScoreData(res);
    } catch {
      setScoreData(aiService.calculateResumeScore(user?.skills || []));
    } finally {
      setLoadingScore(false);
    }
  };

  // -------------------------------------------------------------
  // 4. JOB MATCH STATE
  // -------------------------------------------------------------
  const [jobList, setJobList] = useState<Job[]>([]);
  const [selectedJob, setSelectedJob] = useState<any>(null);
  const [matchResult, setMatchResult] = useState<JobMatchResult | null>(null);

  useEffect(() => {
    jobService.getJobs({ limit: 10 }).then(res => {
      if (res && res.length > 0) {
        setJobList(res);
        setSelectedJob(res[0]);
        const match = aiService.matchResumeToJob(user?.skills || [], res[0]);
        setMatchResult(match);
      }
    });
  }, [user?.skills]);

  const handleJobSelect = (j: Job) => {
    setSelectedJob(j);
    const match = aiService.matchResumeToJob(user?.skills || [], j);
    setMatchResult(match);
  };

  // -------------------------------------------------------------
  // 5. SKILL GAP STATE
  // -------------------------------------------------------------
  const [selectedRole, setSelectedRole] = useState(TARGET_ROLES[0]);
  const [gapResult, setGapResult] = useState<SkillGapResult>(
    aiService.analyzeSkillGap(user?.skills || [], TARGET_ROLES[0])
  );

  useEffect(() => {
    aiService.analyzeSkillGapAPI(user?.skills || [], selectedRole)
      .then(setGapResult)
      .catch(() => setGapResult(aiService.analyzeSkillGap(user?.skills || [], selectedRole)));
  }, [selectedRole, user?.skills]);

  // -------------------------------------------------------------
  // 6. CAREER PATH STATE
  // -------------------------------------------------------------
  const [careerData, setCareerData] = useState<CareerPathResult>(
    aiService.getPersonalizedCareerPath(user)
  );

  useEffect(() => {
    aiService.getCareerPathAPI(user)
      .then(setCareerData)
      .catch(() => setCareerData(aiService.getPersonalizedCareerPath(user)));
  }, [user]);

  // -------------------------------------------------------------
  // 7. SCAM SHIELD STATE
  // -------------------------------------------------------------
  const sampleJobForSafety = {
    title: 'Senior Software Engineer',
    company: { name: 'ORASSYS Hiring Partner' },
    salary: '₹12,00,000 - ₹18,00,000',
    description: 'We are hiring experienced backend engineers for our cloud microservices platform in Chennai.'
  };
  const [safetyResult, setSafetyResult] = useState<TrustSafetyResult>(
    aiService.auditJobTrustAndSafety(sampleJobForSafety)
  );

  // Tools Navigation Metadata
  const toolsMeta: Array<{
    id: AIToolKey;
    title: string;
    subtitle: string;
    icon: any;
    color: string;
    badge: string;
  }> = [
    {
      id: 'chat',
      title: 'AI Copilot Chat',
      subtitle: '24/7 personal conversational mentor',
      icon: MessageSquare,
      color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/60 dark:text-blue-400',
      badge: 'Interactive'
    },
    {
      id: 'interview',
      title: 'AI Mock Interview',
      subtitle: 'Technical, STAR & System Design practice',
      icon: Sparkles,
      color: 'text-pink-600 bg-pink-50 dark:bg-pink-950/60 dark:text-pink-400',
      badge: 'Coach'
    },
    {
      id: 'resume-score',
      title: 'ATS Resume Score',
      subtitle: 'Audit keyword density & ATS rating',
      icon: FileCheck,
      color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-400',
      badge: 'Audit'
    },
    {
      id: 'job-match',
      title: 'Job Compatibility',
      subtitle: 'Match resume before 1-Click apply',
      icon: Target,
      color: 'text-purple-600 bg-purple-50 dark:bg-purple-950/60 dark:text-purple-400',
      badge: 'Match'
    },
    {
      id: 'skill-gap',
      title: 'Skill Gap & Roadmap',
      subtitle: 'High-demand missing skills to boost CTC',
      icon: GraduationCap,
      color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-400',
      badge: '+40% CTC'
    },
    {
      id: 'career-path',
      title: 'Career Pathway',
      subtitle: 'Milestone salary ladder & trajectory',
      icon: Compass,
      color: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-950/60 dark:text-cyan-400',
      badge: 'Milestone'
    },
    {
      id: 'scam-detector',
      title: 'Scam & Trust Shield',
      subtitle: 'Anti-fraud & verified recruiter engine',
      icon: ShieldCheck,
      color: 'text-red-600 bg-red-50 dark:bg-red-950/60 dark:text-red-400',
      badge: 'Verified'
    }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      
      {/* 1. Header & Pro Status Banner */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
              <Sparkles className="w-4 h-4" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              JoBuffer Intelligence
            </span>
            {isPro ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200">
                <Crown className="w-3.5 h-3.5 fill-amber-500 text-amber-600" />
                PRO UNLOCKED
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200 border border-amber-200 dark:border-amber-800">
                <Lock className="w-3 h-3" />
                PRO LOCKED
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            JoBuffer Pro AI Hub
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Full 7-tool intelligence suite: Copilot, Interview Coach, ATS Audit, Job Matcher, Skill Gap, Career Ladder & Scam Shield
          </p>
        </div>

        {/* Upgrade / Active Badge */}
        {isPro ? (
          <div className="px-4 py-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span className="text-xs font-bold text-amber-900 dark:text-amber-200">All 7 AI Tools Active & Unlimited</span>
          </div>
        ) : (
          <button
            onClick={openProModal}
            className="px-5 py-2.5 rounded-xl font-bold text-xs bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 hover:brightness-105 shadow-md flex items-center gap-1.5 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Pay &amp; Unlock PRO (From ₹299/mo)</span>
          </button>
        )}
      </div>

      {/* 2. Top Tool Switcher Pill Tabs (All 7 Tools from Mobile App) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {toolsMeta.map(t => {
          const isActive = activeTool === t.id;
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => handleSelectTool(t.id)}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all border cursor-pointer ${
                isActive
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-600/20'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.title}</span>
              {!isPro && <Lock className="w-3 h-3 text-amber-500 shrink-0" />}
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                isActive ? 'bg-indigo-700 text-indigo-100' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
              }`}>
                {t.badge}
              </span>
            </button>
          );
        })}
      </div>

      {/* 3. ACTIVE TOOL WORKSPACE (LOCKED UNTIL PRO PAYMENT ACTIVATED) */}
      {!isPro ? (() => {
        const activeMeta = toolsMeta.find(t => t.id === activeTool) || toolsMeta[0];
        const ActiveIcon = activeMeta.icon;
        return (
          <div className="bg-white dark:bg-slate-800 rounded-3xl border-2 border-amber-300/80 dark:border-amber-800/70 p-8 sm:p-12 text-center shadow-lg space-y-6">
            <div className="mx-auto w-20 h-20 rounded-3xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 flex items-center justify-center relative">
              <ActiveIcon className="w-9 h-9 text-amber-700 dark:text-amber-300" />
              <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 flex items-center justify-center shadow-md">
                <Lock className="w-4 h-4" />
              </div>
            </div>

            <div className="max-w-lg mx-auto space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
                <Lock className="w-3 h-3" />
                PRO Feature Locked
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                {activeMeta.title} requires JoBuffer PRO
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                {activeMeta.subtitle}. Pay the plan amount &amp; activate your PRO membership to unlock {activeMeta.title} and all 7 AI career tools.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto text-left">
              {[
                'All 7 AI Career Tools Unlocked',
                'ATS Resume Audit & Job Match',
                '100 Applications / Day Priority'
              ].map((benefit) => (
                <div
                  key={benefit}
                  className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{benefit}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                onClick={openProModal}
                className="px-7 py-3.5 rounded-2xl font-black text-sm text-slate-950 bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 hover:brightness-105 shadow-lg shadow-amber-500/20 flex items-center gap-2 cursor-pointer transition-all"
              >
                <Crown className="w-4 h-4 fill-slate-950" />
                <span>Pay &amp; Activate JoBuffer PRO (₹299+)</span>
              </button>
              <Link
                to="/subscriptions"
                className="px-5 py-3 rounded-2xl font-bold text-xs text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 flex items-center gap-1.5 transition-all"
              >
                <span>Compare All PRO Plans</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        );
      })() : (
      <>
      {/* ---------------------------------------------------------- */}
      {/* TOOL 1: AI COPILOT CHAT */}
      {/* ---------------------------------------------------------- */}
      {activeTool === 'chat' && (
        <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col h-[650px] overflow-hidden">
          {/* Chat Header */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-black shadow-xs">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <span>JoBuffer AI Career Copilot</span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                </h3>
                <p className="text-xs text-slate-500">24/7 personal career mentor & interview coach</p>
              </div>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
              Interactive
            </span>
          </div>

          {/* Messages Thread */}
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-3 max-w-2xl ${m.sender === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
              >
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                  m.sender === 'user'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-blue-600 text-white'
                }`}>
                  {m.sender === 'user' ? (user?.name?.charAt(0) || 'U') : <Bot className="w-4 h-4" />}
                </div>

                <div className="space-y-2">
                  <div className={`p-4 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                    m.sender === 'user'
                      ? 'bg-indigo-600 text-white rounded-tr-xs'
                      : 'bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200 rounded-tl-xs whitespace-pre-line'
                  }`}>
                    {m.text}
                  </div>

                  {/* Action suggestions pills */}
                  {m.actions && m.actions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {m.actions.map((act, i) => (
                        <button
                          key={i}
                          onClick={() => act.path && navigate(act.path)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-700 dark:text-slate-200 transition-all cursor-pointer shadow-2xs"
                        >
                          <span>{act.label}</span>
                          <ArrowRight className="w-3 h-3 text-indigo-500" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex items-center gap-2 text-xs text-slate-400 italic">
                <Bot className="w-4 h-4 animate-bounce text-blue-500" />
                <span>AI Copilot is formulating answer...</span>
              </div>
            )}
            <div ref={chatScrollRef} />
          </div>

          {/* Quick Prompts Bar */}
          <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-700 flex gap-1.5 overflow-x-auto scrollbar-none bg-slate-50/50 dark:bg-slate-900/50">
            {QUICK_PROMPTS.map((p, i) => (
              <button
                key={i}
                onClick={() => handleSendChat(p)}
                className="px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap bg-white dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 transition-all cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>

          {/* Input Box */}
          <form
            onSubmit={(e) => { e.preventDefault(); handleSendChat(); }}
            className="p-3 border-t border-slate-100 dark:border-slate-700 flex items-center gap-2 bg-white dark:bg-slate-800"
          >
            <input
              type="text"
              placeholder="Ask anything about jobs, interviews, resume scoring, or CTC..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              className="flex-1 px-4 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white outline-hidden focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={!chatInput.trim()}
              className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-40 transition-all cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* ---------------------------------------------------------- */}
      {/* TOOL 2: AI MOCK INTERVIEW COACH */}
      {/* ---------------------------------------------------------- */}
      {activeTool === 'interview' && (
        <div className="space-y-6">
          {/* Category Filter Pills */}
          <div className="flex gap-2 border-b border-slate-200 dark:border-slate-700 pb-3 overflow-x-auto scrollbar-none">
            {['All', 'Technical', 'Behavioral', 'System Design', 'HR'].map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeCategory === cat
                    ? 'bg-pink-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-pink-300'
                }`}
              >
                {cat} Round
              </button>
            ))}
          </div>

          {/* Question Cards List */}
          <div className="space-y-4">
            {interviewQuestions
              .filter(q => activeCategory === 'All' || q.category === activeCategory)
              .map((q) => {
                const isExpanded = expandedQuestionId === q.id;
                const evalData = evaluations[q.id];
                return (
                  <div
                    key={q.id}
                    className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-4"
                  >
                    <div
                      onClick={() => setExpandedQuestionId(isExpanded ? null : q.id)}
                      className="flex items-start justify-between gap-4 cursor-pointer"
                    >
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-pink-100 text-pink-800 dark:bg-pink-950 dark:text-pink-300">
                            {q.category}
                          </span>
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            q.difficulty === 'Easy' ? 'bg-emerald-100 text-emerald-800' :
                            q.difficulty === 'Medium' ? 'bg-amber-100 text-amber-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {q.difficulty}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {q.question}
                        </h3>
                      </div>
                      <button className="text-slate-400 hover:text-slate-600">
                        {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-700/60 space-y-4 animate-in fade-in">
                        {/* Key Points Checklist */}
                        <div>
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                            Key Points to Cover:
                          </p>
                          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {q.keyPoints.map((kp, idx) => (
                              <li key={idx} className="text-xs text-slate-600 dark:text-slate-400 flex items-start gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-pink-500 mt-1.5 shrink-0" />
                                <span>{kp}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Ideal Exemplar Answer */}
                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                            ⭐ Ideal Answer Framework:
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed italic">
                            "{q.idealAnswer}"
                          </p>
                        </div>

                        {/* Interactive Practice Textarea */}
                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                            Type Your Practice Answer (AI will grade & evaluate):
                          </label>
                          <textarea
                            rows={3}
                            placeholder="Draft your answer here using the STAR method..."
                            value={practiceAnswers[q.id] || ''}
                            onChange={(e) => setPracticeAnswers({ ...practiceAnswers, [q.id]: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                          />
                        </div>

                        <div className="flex items-center justify-between">
                          <button
                            onClick={() => handleEvaluateAnswer(q.id, q.question)}
                            disabled={evaluatingId === q.id || !practiceAnswers[q.id]?.trim()}
                            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-pink-600 hover:bg-pink-700 disabled:opacity-40 transition-all cursor-pointer flex items-center gap-1.5"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>{evaluatingId === q.id ? 'Evaluating...' : 'Evaluate Answer with AI'}</span>
                          </button>
                        </div>

                        {/* Evaluation Result */}
                        {evalData && (
                          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-2 animate-in fade-in">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-emerald-800 dark:text-emerald-200">
                                AI Evaluation Score: {evalData.score}/100
                              </span>
                              <span className="text-[11px] font-bold text-emerald-600">Grade A</span>
                            </div>
                            <p className="text-xs text-emerald-900 dark:text-emerald-300 font-medium">
                              {evalData.feedback}
                            </p>
                            {evalData.strengths && (
                              <div className="text-[11px] text-slate-600 dark:text-slate-300">
                                <strong>Strengths:</strong> {evalData.strengths.join(', ')}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------- */}
      {/* TOOL 3: ATS RESUME SCORE */}
      {/* ---------------------------------------------------------- */}
      {activeTool === 'resume-score' && (
        <div className="space-y-6">
          {loadingScore ? (
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-12 text-center border border-slate-200 dark:border-slate-700">
              <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                AI ATS Engine scanning active resume...
              </p>
            </div>
          ) : scoreData ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Overall Score Gauge Card */}
              <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col items-center justify-center text-center space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  OVERALL ATS RATING
                </span>
                <div className="relative w-36 h-36 flex items-center justify-center">
                  <svg className="w-36 h-36 transform -rotate-90">
                    <circle cx="72" cy="72" r="58" stroke="currentColor" strokeWidth="10" className="text-slate-100 dark:text-slate-700" fill="transparent" />
                    <circle cx="72" cy="72" r="58" stroke="currentColor" strokeWidth="10" className="text-emerald-500" strokeDasharray={364} strokeDashoffset={364 - (364 * scoreData.overallScore) / 100} strokeLinecap="round" fill="transparent" />
                  </svg>
                  <div className="absolute text-center">
                    <span className="text-4xl font-black text-slate-900 dark:text-white">{scoreData.overallScore}</span>
                    <span className="text-xs font-bold text-emerald-600 block mt-0.5">GRADE {scoreData.grade}</span>
                  </div>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Calculated against 500+ recruiter ATS algorithms across Tamil Nadu & India
                </p>
                <button
                  onClick={loadResumeScore}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3 text-slate-500" />
                  <span>Rescan Resume</span>
                </button>
              </div>

              {/* 4 Category Breakdown & Analysis */}
              <div className="md:col-span-2 bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-700 shadow-xs space-y-5">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  ATS Parsability & Content Breakdown
                </h3>

                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                    <div className="flex justify-between text-xs font-bold mb-1">
                      <span className="text-slate-600 dark:text-slate-400">ATS Parsability</span>
                      <span className="text-emerald-600">{scoreData.categories.atsParsability}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${scoreData.categories.atsParsability}%` }} />
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                    <div className="flex justify-between text-xs font-bold mb-1">
                      <span className="text-slate-600 dark:text-slate-400">Keyword Density</span>
                      <span className="text-indigo-600">{scoreData.categories.hardSkillsKeyword}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${scoreData.categories.hardSkillsKeyword}%` }} />
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                    <div className="flex justify-between text-xs font-bold mb-1">
                      <span className="text-slate-600 dark:text-slate-400">Impact Metrics</span>
                      <span className="text-amber-600">{scoreData.categories.impactQuantification}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div className="h-full bg-amber-500 rounded-full" style={{ width: `${scoreData.categories.impactQuantification}%` }} />
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                    <div className="flex justify-between text-xs font-bold mb-1">
                      <span className="text-slate-600 dark:text-slate-400">Brevity & Layout</span>
                      <span className="text-purple-600">{scoreData.categories.brevityFormatting}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                      <div className="h-full bg-purple-500 rounded-full" style={{ width: `${scoreData.categories.brevityFormatting}%` }} />
                    </div>
                  </div>
                </div>

                {/* Missing High-Value Keywords */}
                <div>
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Missing High-Value Keywords to Include:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {scoreData.missingKeywords.map(kw => (
                      <span key={kw} className="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-50 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                        + {kw}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Key Strengths & Improvements */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div>
                    <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-1.5">
                      ✓ Strengths Identified:
                    </p>
                    <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                      {scoreData.strengths.map((s, i) => (
                        <li key={i} className="flex items-start gap-1">
                          <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="text-xs font-bold text-amber-700 dark:text-amber-400 mb-1.5">
                      💡 Suggested Enhancements:
                    </p>
                    <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                      {scoreData.improvements.map((imp, i) => (
                        <li key={i} className="flex items-start gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                          <span>{imp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* ---------------------------------------------------------- */}
      {/* TOOL 4: RESUME-TO-JOB MATCHING */}
      {/* ---------------------------------------------------------- */}
      {activeTool === 'job-match' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Select Job Column */}
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Select Job to Compare
            </h3>
            <p className="text-xs text-slate-500">Pick any active recruiter opening:</p>

            <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
              {jobList.map((job) => {
                const isSelected = selectedJob?.id === job.id;
                return (
                  <div
                    key={job.id}
                    onClick={() => handleJobSelect(job)}
                    className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'border-purple-500 bg-purple-50/50 dark:bg-purple-950/40 shadow-xs'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                      {job.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {job.company?.name} • {job.location}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Compatibility Breakdown Column */}
          <div className="md:col-span-2 bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-700 shadow-xs space-y-5">
            {matchResult && selectedJob ? (
              <>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Target Role</span>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">{selectedJob.title}</h3>
                    <p className="text-xs text-slate-500">{selectedJob.company?.name} • {selectedJob.location}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-3xl font-black text-purple-600 dark:text-purple-400">
                      {matchResult.matchScore}%
                    </span>
                    <span className="block text-[11px] font-bold text-emerald-600">High Compatibility</span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-100 dark:border-purple-900/60 text-xs text-purple-900 dark:text-purple-300">
                  {matchResult.summary}
                </div>

                {/* Matched vs Missing Skills */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-2">
                      ✓ Overlapping Skills:
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {matchResult.matchedSkills.map((s) => (
                        <span key={s} className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-bold text-amber-700 dark:text-amber-400 mb-2">
                      ⚠️ Recommended Skills to Add:
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {matchResult.missingSkills.map((s) => (
                        <span key={s} className="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Recommendations */}
                <div>
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Actionable Optimization Advice:
                  </p>
                  <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                    {matchResult.recommendations.map((r, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-purple-500 shrink-0 mt-0.5" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------- */}
      {/* TOOL 5: SKILL GAP & ROADMAP */}
      {/* ---------------------------------------------------------- */}
      {activeTool === 'skill-gap' && (
        <div className="space-y-6">
          {/* Target Role Selector Pills */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Select Target Career Ladder Step:
            </p>
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
              {TARGET_ROLES.map((r) => (
                <button
                  key={r}
                  onClick={() => setSelectedRole(r)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    selectedRole === r
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-amber-400'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* Readiness & Salary Projection Card */}
          <div className="bg-gradient-to-r from-amber-500/15 via-amber-500/5 to-transparent rounded-3xl p-6 sm:p-7 border border-amber-300 dark:border-amber-900/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-300">
                AI Career Readiness Analysis
              </span>
              <h3 className="text-xl font-black text-slate-900 dark:text-white mt-0.5">
                Target: {gapResult.targetRole}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                Projected CTC Growth: <strong>{gapResult.projectedSalaryGrowth}</strong>
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right">
                <span className="text-3xl font-black text-amber-600 dark:text-amber-400">
                  {gapResult.readinessScore}%
                </span>
                <span className="block text-[11px] font-bold text-slate-500">Readiness Score</span>
              </div>
            </div>
          </div>

          {/* 3-Phase Step-by-Step Curriculum */}
          <div className="space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Multi-Phase Upskilling Roadmap
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {gapResult.learningRoadmap.map((step) => (
                <div
                  key={step.step}
                  className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 font-black text-xs flex items-center justify-center">
                        #{step.step}
                      </span>
                      <span className="text-xs font-semibold text-slate-400">{step.duration}</span>
                    </div>

                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {step.title}
                    </h4>

                    <ul className="space-y-1.5 pt-2">
                      {step.topics.map((top, idx) => (
                        <li key={idx} className="text-xs text-slate-600 dark:text-slate-400 flex items-start gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                          <span>{top}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-700 text-[11px] text-slate-500">
                    📖 <strong>Resources:</strong> {step.resources}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------- */}
      {/* TOOL 6: CAREER PATHWAY */}
      {/* ---------------------------------------------------------- */}
      {activeTool === 'career-path' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-cyan-600 to-blue-600 rounded-3xl p-6 text-white shadow-sm">
            <div className="flex items-center gap-2">
              <Compass className="w-6 h-6" />
              <h3 className="text-lg font-bold">Personalized Career Pathway</h3>
            </div>
            <p className="text-xs text-cyan-100 mt-1 max-w-2xl">
              AI-mapped career ladder analyzing your current technical experience against high-compensation industry trajectories.
            </p>
          </div>

          {/* Ladder Progression Cards */}
          <div className="space-y-4">
            
            {/* Step 1: Current */}
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-black text-xs flex items-center justify-center shrink-0">
                NOW
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900 dark:text-white">{careerData.currentRole}</h4>
                <p className="text-xs text-slate-500">Current Baseline Compensation: {careerData.currentSalary}</p>
              </div>
            </div>

            {/* Connecting upside pill */}
            <div className="flex items-center justify-center gap-2 py-1">
              <div className="h-6 w-0.5 bg-cyan-400" />
              <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" />
                +140% Compensation Upside
              </span>
              <div className="h-6 w-0.5 bg-cyan-400" />
            </div>

            {/* Step 2: Next Milestone */}
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border-2 border-cyan-500 shadow-xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-cyan-100 text-cyan-900">
                    NEXT MILESTONE • {careerData.nextMilestone.timeline}
                  </span>
                  <h4 className="text-base font-bold text-slate-900 dark:text-white mt-1">
                    {careerData.nextMilestone.role}
                  </h4>
                </div>
                <div className="text-sm font-black text-emerald-600">
                  {careerData.nextMilestone.salaryRange}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Key Competencies to Acquire:
                </p>
                <div className="flex flex-wrap gap-1">
                  {careerData.nextMilestone.keySkillsToAcquire.map(s => (
                    <span key={s} className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-cyan-50 text-cyan-900 dark:bg-cyan-950 dark:text-cyan-300">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Connecting line */}
            <div className="flex items-center justify-center py-1">
              <div className="h-6 w-0.5 bg-blue-500" />
            </div>

            {/* Step 3: Future Milestone */}
            <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 border border-slate-200 dark:border-slate-700 shadow-xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-indigo-100 text-indigo-900">
                    LONG TERM GOAL • {careerData.futureMilestone.timeline}
                  </span>
                  <h4 className="text-base font-bold text-slate-900 dark:text-white mt-1">
                    {careerData.futureMilestone.role}
                  </h4>
                </div>
                <div className="text-sm font-black text-indigo-600">
                  {careerData.futureMilestone.salaryRange}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  Strategic Leadership Focus:
                </p>
                <div className="flex flex-wrap gap-1">
                  {careerData.futureMilestone.strategicFocus.map(s => (
                    <span key={s} className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-300">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------- */}
      {/* TOOL 7: SCAM & TRUST SHIELD */}
      {/* ---------------------------------------------------------- */}
      {activeTool === 'scam-detector' && (
        <div className="space-y-6">
          {/* Trust Score Header */}
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 sm:p-7 border border-slate-200 dark:border-slate-700 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center font-black">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    AI Trust & Safety Index
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                    {safetyResult.trustScore}/100 VERIFIED
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Multi-layer anti-fraud screening monitors recruiter credentials, duplicate vacancies, and registration fees
                </p>
              </div>
            </div>
          </div>

          {/* 4 Pillars of Protection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {[
              {
                title: 'Zero Upfront Fee Guarantee',
                desc: 'Job listings asking for registration, training deposits, or ID fees are immediately terminated.',
                icon: ShieldCheck,
                color: 'text-emerald-600'
              },
              {
                title: 'Corporate Verification',
                desc: 'Employer CIN, GST, and corporate email domain authentication prior to posting.',
                icon: Building,
                color: 'text-blue-600'
              },
              {
                title: 'Anti-Duplicate Engine',
                desc: 'Algorithms detect duplicate job reposts and artificially inflated vacancy counts.',
                icon: AlertTriangle,
                color: 'text-purple-600'
              },
              {
                title: 'No-Ghosting Policy',
                desc: 'Recruiters are required to respond or update application statuses within active hiring windows.',
                icon: Award,
                color: 'text-amber-600'
              }
            ].map((p, i) => {
              const Icon = p.icon;
              return (
                <div
                  key={i}
                  className="bg-white dark:bg-slate-800 rounded-3xl p-5 border border-slate-200 dark:border-slate-700 shadow-xs space-y-2"
                >
                  <Icon className={`w-6 h-6 ${p.color}`} />
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">{p.title}</h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed">{p.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
};

export default AISuite;
