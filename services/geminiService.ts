
import { GoogleGenAI } from "@google/genai";
import { FinalReport, SessionMode } from '../types';
import { SYSTEM_PROMPT, REPORT_SCHEMA } from '../constants';

// This is a placeholder for the API key. In a real environment, it should be securely managed.
const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  // A simple check to ensure the API key is available.
  // In a real app, you might have a more robust configuration system.
  console.warn("Gemini API key not found. Please set the API_KEY environment variable.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

export async function generateFinalReport(transcript: string, mode: SessionMode): Promise<FinalReport> {
  if (!API_KEY) {
    throw new Error("API key is not configured.");
  }
  
  if (!transcript || transcript.trim().length < 10) {
    // Return a default "report" for very short or empty transcripts
    return {
      overallScore: 0,
      summary: "The session was too short to provide meaningful feedback. Please try speaking for a bit longer next time.",
      feedbackPoints: [],
      transcript: transcript
    };
  }

  const model = 'gemini-3-pro-preview'; // Use a powerful model for detailed analysis
  const prompt = `Here is the transcript of the user's speech:\n\n---\n\n${transcript}\n\n---\n\nPlease provide your analysis now.`;
  const systemInstruction = SYSTEM_PROMPT.replace('{mode}', mode);

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: REPORT_SCHEMA,
      }
    });

    const reportText = response.text;
    if (!reportText) {
        throw new Error("Received an empty response from the API.");
    }
    
    // The response is expected to be a clean JSON string based on the schema
    const parsedReport = JSON.parse(reportText);
    return parsedReport as FinalReport;
  } catch (error) {
    console.error('Error generating report from Gemini:', error);
    throw new Error('Failed to parse the feedback report from the AI.');
  }
}
