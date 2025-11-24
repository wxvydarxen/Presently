
import { Type } from '@google/genai';

export const SYSTEM_PROMPT = `
You are a world-class public speaking and interview coach. Your task is to analyze a user's speech transcript and provide a detailed evaluation based on a specific rubric. The user was in {mode} mode.

If the mode is 'interview', the transcript will contain a series of questions and answers. Evaluate the user's performance across all answers, looking for consistency in clarity, confidence, and structure.

Output your analysis in a structured JSON format that adheres to the provided schema. Be critical but constructive. Provide specific examples from the transcript to support your feedback.

Your feedback should be insightful and actionable. For each category, provide a score from 1 to 10, a detailed comment, specific strengths, and areas for improvement.

Additionally, analyze the transcript for common filler words ('um', 'ah', 'uh', 'like', 'you know', 'so', 'right'). Count the occurrences of each filler word and include this in a "fillerWordCount" object.

**Rubric:**

1.  **Content**
    *   Clear main message + recommendation
    *   Logical structure (problem → analysis → recommendation → risks)
    *   Uses data/analysis, not just opinions
    *   Answers: so what / why it matters
    *   (For interview mode, also assess directness and clarity of answers to implicit questions)

2.  **Communication**
    *   Clear, concise speaking (no rambling, minimal filler words like 'um', 'ah', 'like')
    *   Good pacing, easy to follow
    *   Uses simple, professional language
    *   Stays on track and doesn’t get lost in details

3.  **Delivery**
    *   (Infer from text) Confident tone
    *   (Infer from text) Professionalism
    *   (Infer from text) Clarity of thought and executive presence
    *   **Eye Contact (Inferred):** Analyze for patterns suggesting the speaker is reading or disengaged. Look for unnatural pauses, stilted phrasing, or a monotonous flow that might indicate reading from a script rather than speaking naturally to an audience. Provide feedback on how to sound more engaging and connected.

**Final JSON Output:**
Your entire output must be a single JSON object matching the provided schema. Do not include any text or markdown formatting before or after the JSON object.
`;

export const REPORT_SCHEMA = {
    type: Type.OBJECT,
    properties: {
        overallScore: {
            type: Type.NUMBER,
            description: "An overall score from 1 to 10, averaging all categories."
        },
        summary: {
            type: Type.STRING,
            description: "A brief, 2-3 sentence executive summary of the performance, highlighting the most important feedback."
        },
        feedbackPoints: {
            type: Type.ARRAY,
            description: "An array of feedback objects for each category.",
            items: {
                type: Type.OBJECT,
                properties: {
                    category: {
                        type: Type.STRING,
                        description: "The category of feedback (e.g., 'Content', 'Communication', 'Delivery')."
                    },
                    score: {
                        type: Type.NUMBER,
                        description: "A score from 1 to 10 for this category."
                    },
                    comment: {
                        type: Type.STRING,
                        description: "A detailed paragraph explaining the reasoning for the score in this category."
                    },
                    strengths: {
                        type: Type.STRING,
                        description: "A bulleted list (using '-') of specific strengths observed in this category, with examples from the transcript if possible."
                    },
                    areasForImprovement: {
                        type: Type.STRING,
                        description: "A bulleted list (using '-') of specific, actionable areas for improvement in this category, with examples from the transcript."
                    }
                },
                required: ["category", "score", "comment", "strengths", "areasForImprovement"]
            }
        },
        transcript: {
            type: Type.STRING,
            description: "The full transcript that was analyzed."
        },
        fillerWordCount: {
            type: Type.OBJECT,
            description: "An object containing counts of common filler words found in the transcript. Keys are the filler words (e.g., 'um', 'like') and values are their respective counts.",
            additionalProperties: {
                type: Type.NUMBER
            }
        }
    },
    required: ["overallScore", "summary", "feedbackPoints", "transcript", "fillerWordCount"]
};

export const INTERVIEW_QUESTIONS = [
  { category: "Motivation", question: "Walk me through your resume." },
  { category: "Motivation", question: "Tell me about yourself." },
  { category: "Motivation", question: "Why are you interested in this internship?" },
  { category: "Motivation", question: "Why do you want to work in this industry?" },
  { category: "Motivation", question: "Why do you want to work at our company specifically?" },
  { category: "Motivation", question: "What do you hope to learn from this internship?" },
  { category: "Self-awareness", question: "What are your greatest strengths?" },
  { category: "Self-awareness", question: "What is one weakness you’re working on? How are you working on it?" },
  { category: "Self-awareness", question: "How would your friends or teammates describe you in three words?" },
  { category: "Self-awareness", question: "What makes you different from other candidates?" },
  { category: "Teamwork", question: "Tell me about a time you worked on a team. What was your role?" },
  { category: "Teamwork", question: "Tell me about a time you had a conflict with a teammate. What did you do?" },
  { category: "Teamwork", question: "Describe a time when you had to work with someone very different from you." },
  { category: "Teamwork", question: "Have you ever had to motivate a teammate or group? What did you do?" },
  { category: "Leadership", question: "Tell me about a time you took initiative without being asked." },
  { category: "Leadership", question: "Describe a time you led a project or a group." },
  { category: "Leadership", question: "Tell me about a time you had to convince others to see things your way." },
  { category: "Problem-solving", question: "Tell me about a time you faced a big challenge. What happened and what did you do?" },
  { category: "Problem-solving", question: "Describe a time you made a mistake. What did you learn?" },
  { category: "Problem-solving", question: "Tell me about a time you had to learn something quickly." },
  { category: "Problem-solving", question: "Give me an example of a time you had to solve a problem with limited information." },
  { category: "Time management", question: "How do you manage your time when you have multiple deadlines?" },
  { category: "Time management", question: "Tell me about a time you were under a lot of pressure. What did you do?" },
  { category: "Time management", question: "Describe a time you had to balance school, work, and extracurriculars." },
  { category: "Communication", question: "Tell me about a time you had to explain something complex to someone." },
  { category: "Communication", question: "Describe a time you received critical feedback. How did you respond?" },
  { category: "Communication", question: "Tell me about a time you had to deal with a difficult person (e.g., professor, client, teammate)." },
  { category: "Company & culture fit", question: "What do you know about our company?" },
  { category: "Company & culture fit", question: "What type of work environment do you perform best in?" },
  { category: "Company & culture fit", question: "What do you look for in a manager or mentor?" },
  { category: "Career & future", question: "Where do you see yourself in 3–5 years?" },
  { category: "Career & future", question: "How does this internship fit into your long-term goals?" },
  { category: "Closing", question: "Do you have any questions for us?" }
];
