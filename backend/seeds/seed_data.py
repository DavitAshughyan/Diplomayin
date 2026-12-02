"""
Seed script to populate sample A0-B2 educational content for all tracks.

Usage (from backend/):
    python -m seeds.seed_data
"""

import asyncio
from sqlalchemy import select

from app.core.database import async_session
from app.models.content import Lesson, VocabularyItem


SAMPLE_LESSONS = [
    # Grammar (A0 - B2)
    {
        "track": "grammar",
        "level": "A0",
        "title": "The Verb 'To Be' (am / is / are)",
        "content_body": {
            "description": "Learn how to use am, is, and are in positive, negative, and question forms.",
            "rules": ["I am", "You/We/They are", "He/She/It is"],
            "examples": ["I am a student.", "She is happy.", "Are they at home?"],
        },
    },
    {
        "track": "grammar",
        "level": "A1",
        "title": "Present Simple Tense",
        "content_body": {
            "description": "Use Present Simple for habits, routines, and general truths.",
            "rules": ["Add -s/-es for he/she/it", "Use do/does for questions and negatives"],
            "examples": ["I work every day.", "He plays football on Sundays."],
        },
    },
    {
        "track": "grammar",
        "level": "A2",
        "title": "Past Simple vs. Past Continuous",
        "content_body": {
            "description": "Distinguish between completed past actions and ongoing actions in the past.",
            "rules": ["Past Simple: verb + -ed or irregular", "Past Continuous: was/were + verb-ing"],
            "examples": ["I was reading when the phone rang."],
        },
    },
    {
        "track": "grammar",
        "level": "B1",
        "title": "Present Perfect Tense",
        "content_body": {
            "description": "Connect past experiences and actions to the present.",
            "rules": ["have/has + past participle"],
            "examples": ["I have lived in Yerevan for five years."],
        },
    },
    {
        "track": "grammar",
        "level": "B2",
        "title": "Third Conditional & Mixed Conditionals",
        "content_body": {
            "description": "Express hypothetical past situations and their imagined results.",
            "rules": ["If + past perfect, would have + past participle"],
            "examples": ["If I had studied harder, I would have passed the exam."],
        },
    },
    # Listening (A1 - B2)
    {
        "track": "listening",
        "level": "A1",
        "title": "Ordering Coffee at a Cafe",
        "content_body": {
            "transcript": "Barista: Good morning! What can I get you? Customer: A medium latte, please.",
            "questions": [{"q": "What did the customer order?", "options": ["Tea", "Latte", "Espresso"], "answer": "Latte"}],
        },
        "audio_url": None,
        "timestamps": [{"segment_id": 1, "start": 0.0, "end": 3.2, "text": "Good morning! What can I get you?"}],
    },
    {
        "track": "listening",
        "level": "B1",
        "title": "A Job Interview",
        "content_body": {
            "transcript": "Interviewer: Tell me about your previous experience. Candidate: I worked as a junior developer for two years.",
            "questions": [{"q": "How long did the candidate work as a junior developer?", "options": ["1 year", "2 years", "3 years"], "answer": "2 years"}],
        },
        "audio_url": None,
        "timestamps": [{"segment_id": 1, "start": 0.0, "end": 4.0, "text": "Tell me about your previous experience."}],
    },
    # Reading (A1 - B2)
    {
        "track": "reading",
        "level": "A2",
        "title": "A Weekend in London",
        "content_body": {
            "text": "Last weekend, Anna visited London. She saw Big Ben and walked along the River Thames.",
            "questions": [{"q": "Which river did Anna walk along?", "options": ["Nile", "Thames", "Seine"], "answer": "Thames"}],
        },
        "audio_url": None,
        "timestamps": [
            {"segment_id": 1, "start": 0.0, "end": 3.0, "text": "Last weekend, Anna visited London."},
            {"segment_id": 2, "start": 3.1, "end": 6.5, "text": "She saw Big Ben and walked along the River Thames."},
        ],
    },
    {
        "track": "reading",
        "level": "B2",
        "title": "The Rise of Artificial Intelligence in Education",
        "content_body": {
            "text": "Adaptive learning platforms personalize instruction to each student's pace and weaknesses.",
            "questions": [{"q": "What do adaptive learning platforms do?", "options": ["Personalize instruction", "Replace teachers"], "answer": "Personalize instruction"}],
        },
    },
    # Writing (A1 - B2)
    {
        "track": "writing",
        "level": "A1",
        "title": "Introduce Yourself",
        "content_body": {
            "prompt": "Write 3-5 sentences about your name, age, city, and hobbies.",
            "min_words": 20,
        },
    },
    {
        "track": "writing",
        "level": "B2",
        "title": "Remote Work: Advantages and Challenges",
        "content_body": {
            "prompt": "Write a short essay (150-200 words) discussing the pros and cons of remote work.",
            "min_words": 150,
        },
    },
    # Songs
    {
        "track": "songs",
        "level": "A2",
        "title": "Sample Song: Count On Me",
        "content_body": {
            "artist": "Sample Artist",
            "lyrics": "If you ever find yourself stuck in the middle of the sea...",
            "difficulty_masks": {"level_1": 0.1, "level_2": 0.25, "level_3": 0.45},
        },
    },
    # Exams
    {
        "track": "exams",
        "level": "A1",
        "title": "A1 Comprehensive Grammar & Vocabulary Exam",
        "content_body": {
            "duration_minutes": 20,
            "questions": [
                {"q": "She ___ to school every day.", "options": ["go", "goes", "going"], "answer": "goes"}
            ],
        },
    },
]

SAMPLE_VOCABULARY = [
    {
        "word": "apple",
        "part_of_speech": "noun",
        "level": "A0",
        "theme": "food",
        "translation_hy": "խնձոր",
        "translation_ru": "яблоко",
        "examples": ["I eat an apple every morning."],
    },
    {
        "word": "run",
        "part_of_speech": "verb",
        "level": "A1",
        "theme": "daily life",
        "translation_hy": "վազել",
        "translation_ru": "бегать",
        "examples": ["They run in the park."],
    },
    {
        "word": "journey",
        "part_of_speech": "noun",
        "level": "A2",
        "theme": "travel",
        "translation_hy": "ճանապարհորդություն",
        "translation_ru": "путешествие",
        "examples": ["The journey took three hours."],
    },
    {
        "word": "achieve",
        "part_of_speech": "verb",
        "level": "B1",
        "theme": "work",
        "translation_hy": "հասնել (նպատակի)",
        "translation_ru": "достигать",
        "examples": ["You can achieve your goals with practice."],
    },
    {
        "word": "resilient",
        "part_of_speech": "adjective",
        "level": "B2",
        "theme": "emotions",
        "translation_hy": "տոկուն",
        "translation_ru": "устойчивый",
        "examples": ["She remained resilient despite the challenges."],
    },
]


async def seed() -> None:
    async with async_session() as session:
        existing_lessons = (await session.execute(select(Lesson.id).limit(1))).first()
        if not existing_lessons:
            for item in SAMPLE_LESSONS:
                session.add(Lesson(**item))

        existing_vocab = (await session.execute(select(VocabularyItem.id).limit(1))).first()
        if not existing_vocab:
            for item in SAMPLE_VOCABULARY:
                session.add(VocabularyItem(**item))

        await session.commit()
        print("Seed completed successfully.")


if __name__ == "__main__":
    asyncio.run(seed())
