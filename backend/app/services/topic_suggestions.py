from app.schemas.auth import CefrLevel
from app.schemas.preferences import (
    SuggestionTrack,
    TopicSuggestionItem,
    TopicSuggestionsResponse,
)

DEFAULT_TOPICS = ["daily life", "travel", "technology", "education"]

# Level-calibrated task framing for Writing and Speaking
WRITING_TEMPLATES: dict[CefrLevel, tuple[str, str]] = {
    "A0": (
        "First Words: {topic_title}",
        "{greeting}Write 3–4 simple sentences using basic nouns and 'to be' / 'have' about {topic_lower}.",
    ),
    "A1": (
        "Everyday {topic_title}",
        "{greeting}Write 4–6 short sentences in Present Simple describing what you like or do related to {topic_lower}.",
    ),
    "A2": (
        "A Short Story About {topic_title}",
        "{greeting}Write a short email or 70–90 word paragraph sharing a recent experience or plan involving {topic_lower}.",
    ),
    "B1": (
        "Your Perspective on {topic_title}",
        "{greeting}Write a 120–150 word structured response explaining how {topic_lower} affects everyday life, with two concrete examples.",
    ),
    "B2": (
        "Critical Essay: The Future of {topic_title}",
        "{greeting}Write a 180–220 word argumentative essay weighing the key benefits and challenges of {topic_lower} in modern society.",
    ),
}

SPEAKING_TEMPLATES: dict[CefrLevel, tuple[str, str]] = {
    "A0": (
        "Say & Repeat: {topic_title}",
        "{greeting}Name 5 familiar words related to {topic_lower} and use each one in a short 'I like...' or 'This is...' phrase.",
    ),
    "A1": (
        "Quick Chat: {topic_title}",
        "{greeting}Introduce your favorite aspect of {topic_lower} in 30–45 seconds using simple everyday sentences.",
    ),
    "A2": (
        "Role-Play Conversation: {topic_title}",
        "{greeting}Describe a memorable moment or upcoming plan connected to {topic_lower}, answering who, where, and why.",
    ),
    "B1": (
        "Guided Discussion: {topic_title}",
        "{greeting}Speak for 1–2 minutes comparing past habits and current trends in {topic_lower}, giving personal reasons.",
    ),
    "B2": (
        "Debate & Analysis: {topic_title}",
        "{greeting}Present a well-structured 2-minute viewpoint on a current dilemma in {topic_lower}, addressing counterarguments.",
    ),
}

DOMAIN_ANGLES: dict[str, dict[SuggestionTrack, str]] = {
    "technology": {
        "writing": "AI tools, smartphones, and digital habits",
        "speaking": "how new technology is changing work and communication",
    },
    "travel": {
        "writing": "exploring new cities, cultures, and travel planning",
        "speaking": "memorable trips, dream destinations, and travel tips",
    },
    "business": {
        "writing": "workplace communication, startups, and leadership",
        "speaking": "career goals, teamwork, and professional negotiations",
    },
    "music": {
        "writing": "favorite songs, concerts, and how music shapes mood",
        "speaking": "musical genres, lyrics, and live performances",
    },
    "movies": {
        "writing": "memorable films, characters, and storytelling",
        "speaking": "recommending a movie or series and discussing its plot",
    },
    "sports": {
        "writing": "fitness routines, team sports, and major competitions",
        "speaking": "staying active, favorite athletes, and fair play",
    },
    "food": {
        "writing": "traditional dishes, cooking at home, and dining out",
        "speaking": "favorite recipes, street food, and healthy eating",
    },
    "science": {
        "writing": "scientific discoveries, space, and climate innovation",
        "speaking": "curiosity, experiments, and breakthroughs shaping the future",
    },
    "education": {
        "writing": "lifelong learning, online courses, and study habits",
        "speaking": "effective ways to learn languages and new skills",
    },
    "health": {
        "writing": "well-being, sleep, mindfulness, and balanced routines",
        "speaking": "healthy habits and managing stress in busy schedules",
    },
}


def build_topic_suggestions(
    *,
    track: SuggestionTrack,
    target_level: CefrLevel,
    interests: list[str],
    display_name: str | None = None,
) -> TopicSuggestionsResponse:
    """Generate level- and interest-tailored Writing or Speaking topic suggestions."""
    cleaned_interests = [item.strip() for item in interests if item and item.strip()]
    personalized = len(cleaned_interests) > 0
    source_topics = cleaned_interests if personalized else DEFAULT_TOPICS

    templates = WRITING_TEMPLATES if track == "writing" else SPEAKING_TEMPLATES
    title_tpl, prompt_tpl = templates[target_level]
    greeting = f"{display_name.strip()}, " if display_name and display_name.strip() else ""

    suggestions: list[TopicSuggestionItem] = []
    for idx, raw_topic in enumerate(source_topics[:6], start=1):
        key = raw_topic.lower()
        topic_title = raw_topic[:1].upper() + raw_topic[1:]
        domain_focus = DOMAIN_ANGLES.get(key, {}).get(track)
        topic_phrase = f"{raw_topic.lower()} ({domain_focus})" if domain_focus else raw_topic.lower()

        raw_prompt = prompt_tpl.format(
            greeting=greeting,
            topic_lower=topic_phrase,
        )
        # Ensure first character is capitalized when no display_name greeting is prepended
        formatted_prompt = raw_prompt[:1].upper() + raw_prompt[1:] if raw_prompt else raw_prompt

        suggestions.append(
            TopicSuggestionItem(
                id=f"{track}-{target_level.lower()}-{idx}-{key.replace(' ', '-')}",
                interest=raw_topic,
                level=target_level,
                title=title_tpl.format(topic_title=topic_title),
                prompt=formatted_prompt,
            )
        )

    return TopicSuggestionsResponse(
        track=track,
        effective_level=target_level,
        display_name=display_name,
        interests=cleaned_interests,
        personalized=personalized,
        suggestions=suggestions,
    )
