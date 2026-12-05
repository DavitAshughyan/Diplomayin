export type SectionIconKey =
  | "book-open"
  | "languages"
  | "headphones"
  | "file-text"
  | "pen-line"
  | "mic"
  | "music"
  | "clipboard-check"
  | "layout-dashboard";

export interface LearningSection {
  slug: string;
  href: string;
  title: string;
  navLabel: string;
  category: "core" | "special";
  levels: string;
  shortDescription: string;
  seoDescription: string;
  icon: SectionIconKey;
  highlights: string[];
}

export const CORE_TRACKS: LearningSection[] = [
  {
    slug: "grammar",
    href: "/grammar",
    title: "Grammar",
    navLabel: "Grammar",
    category: "core",
    levels: "A0 – B2",
    shortDescription:
      "Structured rules, examples, common mistakes, and interactive topic quizzes.",
    seoDescription:
      "Master English grammar from A0 to B2 with explanations, comparison tables, and interactive topic quizzes.",
    icon: "book-open",
    highlights: ["Tenses & parts of speech", "Common mistakes", "Interactive topic quizzes"],
  },
  {
    slug: "vocabulary",
    href: "/vocabulary",
    title: "Vocabulary",
    navLabel: "Vocabulary",
    category: "core",
    levels: "A0 – B2",
    shortDescription:
      "Thematic word lists, pronunciation audio, flashcards, and unfamiliar word tracking.",
    seoDescription:
      "Build English vocabulary from A0 to B2 with thematic word packs, pronunciation audio, flashcards, and spaced review.",
    icon: "languages",
    highlights: ["Thematic word packs", "Audio pronunciation", "Flashcards & word matching"],
  },
  {
    slug: "listening",
    href: "/listening",
    title: "Listening",
    navLabel: "Listening",
    category: "core",
    levels: "A1 – B2",
    shortDescription:
      "Level-graded audio lessons with interactive transcripts and comprehension tasks.",
    seoDescription:
      "Improve English listening comprehension across A1 to B2 with graded audio tracks, transcripts, and vocabulary breakdowns.",
    icon: "headphones",
    highlights: ["Graded audio lessons", "Transcript toggle", "Grammar & vocab breakdown"],
  },
  {
    slug: "reading",
    href: "/reading",
    title: "Reading",
    navLabel: "Reading",
    category: "core",
    levels: "A1 – B2",
    shortDescription:
      "Adapted articles and stories with synchronized read-along audio and instant word lookup.",
    seoDescription:
      "Practice English reading from A1 to B2 with level-adapted texts, read-along audio sync, and comprehension checks.",
    icon: "file-text",
    highlights: ["Read-along audio sync", "Instant word lookup", "Comprehension questions"],
  },
  {
    slug: "writing",
    href: "/writing",
    title: "Writing",
    navLabel: "Writing",
    category: "core",
    levels: "A1 – B2",
    shortDescription:
      "Guided sentence building, emails, and essays with AI-powered grammar and style feedback.",
    seoDescription:
      "Develop English writing skills from A1 to B2 with structured prompts and AI-assisted grammar, coherence, and vocabulary feedback.",
    icon: "pen-line",
    highlights: ["Guided prompts (A1–B2)", "AI grammar & style review", "Score & rewrite tips"],
  },
  {
    slug: "speaking",
    href: "/speaking",
    title: "Speaking",
    navLabel: "Speaking",
    category: "core",
    levels: "A1 – B2",
    shortDescription:
      "Pronunciation practice, read-aloud exercises, and real-time AI conversation dialogues.",
    seoDescription:
      "Practice English speaking from A1 to B2 with pronunciation feedback, read-aloud tasks, and interactive AI dialogues.",
    icon: "mic",
    highlights: ["Pronunciation feedback", "Role-play dialogues", "Fluency & clarity tips"],
  },
];

export const SPECIAL_SECTIONS: LearningSection[] = [
  {
    slug: "songs",
    href: "/songs",
    title: "Learning English through Songs",
    navLabel: "Songs",
    category: "special",
    levels: "A1 – B2",
    shortDescription:
      "Synchronized lyrics, idiom breakdowns, and multi-difficulty gap-fill listening tasks.",
    seoDescription:
      "Learn English through songs with line-synced lyrics, grammar and idiom explanations, and interactive gap-fill exercises.",
    icon: "music",
    highlights: ["Synced lyrics & audio", "10% / 25% / 45% gap-fill modes", "Idiom & grammar notes"],
  },
  {
    slug: "exams",
    href: "/exams",
    title: "Tests & Exams",
    navLabel: "Tests & Exams",
    category: "special",
    levels: "A0 – B2",
    shortDescription:
      "Comprehensive level exams, placement tests, and detailed post-exam performance summaries.",
    seoDescription:
      "Evaluate your English level from A0 to B2 with comprehensive grammar, vocabulary, and multi-skill exams.",
    icon: "clipboard-check",
    highlights: ["A0–B2 level placement", "Comprehensive grammar exams", "Score & mistake review"],
  },
];

export const ALL_PUBLIC_SECTIONS: LearningSection[] = [...CORE_TRACKS, ...SPECIAL_SECTIONS];

export const MY_LEARNING_SPACE_LINK = {
  href: "/learning-space",
  title: "My Learning Space",
  navLabel: "My Learning Space",
  description:
    "Your personalized daily study plan, progress metrics, mistake analysis, and spaced review.",
};
