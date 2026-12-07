export type SupportedLanguage = "en" | "fr" | "es" | "pt" | "ko";

export interface LanguageOption {
  code: SupportedLanguage;
  nativeName: string;
  englishName: string;
  localeHint: string;
  greetingLine: string;
  quickPrompts: { label: string; prompt: string }[];
}

export interface VoiceOption {
  id: string;
  displayName: string;
  description: string;
  accent?: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: "en",
    nativeName: "English",
    englishName: "English",
    localeHint: "Executive Register",
    greetingLine: "Good day. I am Worry — how may I assist you?",
    quickPrompts: [
      {
        label: "Executive Introduction",
        prompt: "Please introduce Raphaël Lacroix in 30 seconds for a hiring director.",
      },
      {
        label: "Groupe Figaro Experience",
        prompt: "Walk me through Raphaël's 6-month commercial internship at Groupe Figaro.",
      },
      {
        label: "Mock Interview",
        prompt: "Conduct a brief executive mock interview with me in English for a Business Engineering role.",
      },
    ],
  },
  {
    code: "fr",
    nativeName: "Français",
    englishName: "French",
    localeHint: "Registre Direction",
    greetingLine: "Bonjour. Je suis Worry — comment puis-je vous accompagner ?",
    quickPrompts: [
      {
        label: "Présentation Synthétique",
        prompt: "Présente Raphaël Lacroix en quelques phrases pour un recruteur exigeant.",
      },
      {
        label: "Parcours ESCE & International",
        prompt: "Détaille son cursus en Ingénierie d'Affaires à l'ESCE, Barcelone et l'Argentine.",
      },
      {
        label: "Expérience Groupe Figaro",
        prompt: "Quelles ont été ses missions et ses outils CRM chez Groupe Figaro ?",
      },
    ],
  },
  {
    code: "es",
    nativeName: "Español",
    englishName: "Spanish",
    localeHint: "Registro Ejecutivo",
    greetingLine: "Buenos días. Soy Worry — ¿en qué puedo asistirle hoy?",
    quickPrompts: [
      {
        label: "Perfil Ejecutivo",
        prompt: "Presenta el perfil académico y profesional de Raphaël Lacroix en español.",
      },
      {
        label: "Intercambio en Barcelona",
        prompt: "Cuéntame sobre su intercambio universitario en Barcelona y su próximo semestre en Argentina.",
      },
      {
        label: "Bateaux Parisiens",
        prompt: "¿Cuál fue su experiencia atendiendo a clientes internacionales en Bateaux Parisiens?",
      },
    ],
  },
  {
    code: "pt",
    nativeName: "Português",
    englishName: "Portuguese",
    localeHint: "Registro Executivo",
    greetingLine: "Bom dia. Sou o Worry — como posso ajudá-lo hoje?",
    quickPrompts: [
      {
        label: "Resumo Executivo",
        prompt: "Apresente o percurso profissional e académico de Raphaël Lacroix em português.",
      },
      {
        label: "Competências Comerciais",
        prompt: "Quais são as principais competências de negociação e CRM de Raphaël?",
      },
      {
        label: "Simulação de Entrevista",
        prompt: "Faça uma breve entrevista de negócios em português para avaliar o perfil dele.",
      },
    ],
  },
  {
    code: "ko",
    nativeName: "한국어",
    englishName: "Korean",
    localeHint: "비즈니스 격식체",
    greetingLine: "안녕하세요. 저는 Worry입니다. 무엇을 도와드릴까요?",
    quickPrompts: [
      {
        label: "핵심 프로필 소개",
        prompt: "라파엘 라크루아(Raphaël Lacroix)의 학력과 경력을 한국어로 간결하게 소개해 주세요.",
      },
      {
        label: "그루프 피가로 인턴십",
        prompt: "Groupe Figaro에서의 6개월 영업 인턴십 경험과 활용 툴을 설명해 주세요.",
      },
      {
        label: "비즈니스 회화 연습",
        prompt: "비즈니스 엔지니어링 직무 면접을 한국어로 짧게 진행해 주세요.",
      },
    ],
  },
];

export const FEATURED_MALE_VOICES: VoiceOption[] = [
  {
    id: "Charon",
    displayName: "Charon",
    description: "Calm, measured baritone with executive composure",
    accent: "Neutral",
  },
  {
    id: "Orus",
    displayName: "Orus",
    description: "Deep, authoritative timber suited for briefings",
    accent: "Neutral",
  },
  {
    id: "Fenrir",
    displayName: "Fenrir",
    description: "Warm, resonant cadence for natural dialogue",
    accent: "Neutral",
  },
  {
    id: "Puck",
    displayName: "Puck",
    description: "Crisp, articulate delivery with steady pacing",
    accent: "Neutral",
  },
];

export interface DossierEntry {
  id: string;
  period: string;
  role: string;
  organization: string;
  location: string;
  summary: string;
  highlights: string[];
  prompt: string;
}

export const CANDIDATE_PROFILE = {
  fullName: "Raphaël Lacroix",
  headline: "Master in Business Engineering · ESCE International Business School",
  birthDate: "21 April 2004",
  location: "Noisy-le-Roi, France",
  email: "Raph.lacroix2104@gmail.com",
  phone: "+33 6 88 13 86 42",
  cvUrl: "/assets/aistudio/CV_2026_1d94e862.pdf",
  tools: ["Salesforce", "Kantar", "Excel", "PowerPoint", "Photoshop"],
  softSkills: [
    "Interpersonal Communication",
    "Commercial Negotiation",
    "Teamwork",
    "Adaptability",
    "Sense of Responsibility",
  ],
  cvLanguages: [
    { language: "French", level: "Native" },
    { language: "English", level: "B2 · Upper Intermediate" },
    { language: "Spanish", level: "B1 · Intermediate" },
  ],
  interests: ["Formula 1", "Padel", "Cycling", "Cinema", "Travel"],
};

export const EDUCATION_ENTRIES: DossierEntry[] = [
  {
    id: "esce-master",
    period: "2025 – 2027",
    role: "Master Ingénierie d'Affaires (Business Engineering)",
    organization: "ESCE International Business School",
    location: "Paris · Argentina (1 Mar – 1 Aug 2026)",
    summary:
      "Graduate track focused on complex B2B sales, international account strategy, and negotiation, including a study semester in Argentina.",
    highlights: [
      "International study semester in Argentina (March – August 2026)",
      "Enterprise account development and commercial engineering curriculum",
    ],
    prompt: "Tell me about Raphaël's Master in Business Engineering at ESCE and his semester in Argentina.",
  },
  {
    id: "esce-bachelor",
    period: "2022 – 2025",
    role: "Bachelor in International Business",
    organization: "ESCE International Business School",
    location: "Paris · Barcelona (2025)",
    summary:
      "Three-year undergraduate business program culminating in a 4-month academic exchange at the University of Barcelona.",
    highlights: [
      "4-month exchange at the University of Barcelona in 2025",
      "Foundations in international trade, marketing, and finance",
    ],
    prompt: "What did Raphaël gain from his Bachelor at ESCE and his exchange at the University of Barcelona?",
  },
  {
    id: "lycee-corneille",
    period: "2019 – 2022",
    role: "Baccalauréat Général",
    organization: "Lycée Pierre Corneille",
    location: "La Celle-Saint-Cloud, France",
    summary:
      "Specialized in Mathematics and Economic & Social Sciences (SES).",
    highlights: ["Quantitative analytical grounding in Mathematics & Economics"],
    prompt: "Summarize Raphaël's secondary education background at Lycée Pierre Corneille.",
  },
];

export const EXPERIENCE_ENTRIES: DossierEntry[] = [
  {
    id: "bateaux-parisiens",
    period: "Jan 2026 – Feb 2026",
    role: "Agent d'accueil / Billetterie",
    organization: "Bateaux Parisiens",
    location: "Paris, France",
    summary:
      "Frontline hospitality, ticketing, and multilingual guest coordination for high-volume international river cruise departures.",
    highlights: [
      "Welcomed and guided international visitors in English and Spanish",
      "Managed ticketing, quay boarding logistics, and service sales",
    ],
    prompt: "How did Raphaël perform in his bilingual hospitality and ticketing role at Bateaux Parisiens?",
  },
  {
    id: "vaquette-briguet",
    period: "Jun 2025",
    role: "Vendangeur (Champagne Harvest)",
    organization: "Vaquette-Briguet",
    location: "Champagne, France",
    summary:
      "Intensive seasonal harvest operations requiring precision sorting, sustained cadence, and tight collective execution.",
    highlights: [
      "Manual grape picking, quality sorting, and daily field logistics",
      "Demonstrated endurance, discipline, and team coordination",
    ],
    prompt: "What does the Champagne harvest experience at Vaquette-Briguet reveal about Raphaël's work ethic?",
  },
  {
    id: "groupe-figaro",
    period: "Jul 2024 – Dec 2024",
    role: "Commercial – Pôle International (6-Month Internship)",
    organization: "Groupe Figaro",
    location: "Paris, France",
    summary:
      "Six-month international commercial internship driving outbound prospecting, client advisory, and CRM-backed pipeline preparation.",
    highlights: [
      "Prospected international accounts and delivered personalized client follow-up",
      "Prepared strategic management briefings using Salesforce, Kantar, and Excel",
    ],
    prompt: "Give a detailed briefing on Raphaël's 6-month commercial internship at Groupe Figaro.",
  },
  {
    id: "kert-bde",
    period: "2023 – Present",
    role: "Responsable Sponsoring & BDE Member",
    organization: "KERT Karting Association & ESCE BDE",
    location: "Paris, France",
    summary:
      "Partner acquisition and race funding for the KERT Karting Association alongside student event organization with the BDE.",
    highlights: [
      "Secured corporate sponsorships and race funding for KERT",
      "Organized student afterworks, evenings, and integration weekend (2023–2024)",
    ],
    prompt: "Tell me about Raphaël's sponsoring responsibilities at KERT Karting and his involvement in the BDE.",
  },
  {
    id: "accrocamp",
    period: "May 2023 – Jul 2023",
    role: "Assistant Commercial",
    organization: "Accrocamp",
    location: "Rueil-Malmaison, France",
    summary:
      "Combined park operations, safety briefings, and B2B outreach targeting corporate works councils (CSE) for team-building events.",
    highlights: [
      "Conducted B2B prospecting with CSE corporate accounts",
      "Handled visitor reception, ticketing, cash register, and safety briefings",
    ],
    prompt: "Explain Raphaël's B2B prospecting and commercial assistant duties at Accrocamp Rueil-Malmaison.",
  },
];
