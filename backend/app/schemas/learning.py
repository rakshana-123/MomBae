from typing import List
from pydantic import BaseModel


class LearningArticle(BaseModel):
    id: str
    category: str
    title: str
    read_time: str
    summary: str
    key_takeaways: List[str]
    body: str


class FAQItem(BaseModel):
    question: str
    answer: str


class GlossaryItem(BaseModel):
    term: str
    definition: str


class LearningCentreResponse(BaseModel):
    trimester: int
    current_week: int
    articles: List[LearningArticle]
    faqs: List[FAQItem]
    glossary: List[GlossaryItem]
    prep_checklist: List[str]
