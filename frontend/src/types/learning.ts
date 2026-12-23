export interface LearningArticle {
  id: string;
  category: string;
  title: string;
  read_time: string;
  summary: string;
  key_takeaways: string[];
  body: string;
}

export interface FAQItem {
  question: string;
  answer: string;
}

export interface GlossaryItem {
  term: string;
  definition: string;
}

export interface LearningCentreOverview {
  trimester: number;
  current_week: number;
  articles: LearningArticle[];
  faqs: FAQItem[];
  glossary: GlossaryItem[];
  prep_checklist: string[];
}
