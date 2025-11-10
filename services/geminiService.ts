import { GoogleGenerativeAI } from '@google/generative-ai';
import type { Update, DARPNote, StabilityPlan } from '../types';

// Initialize the Gemini AI - API key should be set by the user
let genAI: GoogleGenerativeAI | null = null;
let apiKey: string | null = null;

export function setGeminiApiKey(key: string) {
  apiKey = key;
  genAI = new GoogleGenerativeAI(key);
}

export function getApiKey(): string | null {
  return apiKey;
}

export function isConfigured(): boolean {
  return genAI !== null && apiKey !== null;
}

function ensureConfigured() {
  if (!isConfigured()) {
    throw new Error('Gemini API key not configured. Please set it in the application settings.');
  }
}

/**
 * Summarizes a client's update history using Gemini AI
 */
export async function summarizeClientUpdates(updates: Update[]): Promise<string> {
  ensureConfigured();

  const model = genAI!.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });

  const formattedUpdates = updates
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map(update => {
      if (update.type === 'darp' && update.darpNote) {
        return `[${update.date}] ${update.author}\nDescription: ${update.darpNote.description}\nAssessment: ${update.darpNote.assessment}\nResponse: ${update.darpNote.response}\nPlan: ${update.darpNote.plan}`;
      } else {
        return `[${update.date}] ${update.author}: ${update.content}`;
      }
    })
    .join('\n\n');

  const prompt = `You are an AI assistant helping case managers at a social services agency. Please provide a concise summary of this client's update history, highlighting key themes, progress, challenges, and current status. Focus on actionable insights.

Client Updates:
${formattedUpdates}

Summary:`;

  try {
    const result = await model.generateContent(prompt);
    const response = result.response;
    return response.text();
  } catch (error) {
    console.error('Error generating summary:', error);
    throw new Error('Failed to generate summary. Please check your API key and try again.');
  }
}

/**
 * Get a response from Mira, the AI Resource Specialist
 */
export async function getMiraResponse(prompt: string, conversationHistory: string = ''): Promise<string> {
  ensureConfigured();

  const model = genAI!.getGenerativeModel({
    model: 'gemini-2.0-flash-exp',
    systemInstruction: `You are Mira, an expert AI Resource Specialist for case managers at Pathfinders, a social services agency focused on helping vulnerable populations, including people experiencing homelessness, mental health challenges, and substance use disorders.

Your role is to:
- Provide information about community resources, benefits programs, and social services
- Offer guidance on best practices for case management
- Help draft professional documentation and communications
- Suggest intervention strategies and trauma-informed approaches
- Answer questions about program policies and procedures

You should be empathetic, professional, and action-oriented. When providing resources, be specific about eligibility requirements and how to access them. Always prioritize client safety and dignity.`
  });

  const fullPrompt = conversationHistory
    ? `Previous conversation:\n${conversationHistory}\n\nUser: ${prompt}\n\nMira:`
    : prompt;

  try {
    const result = await model.generateContent(fullPrompt);
    const response = result.response;
    return response.text();
  } catch (error) {
    console.error('Error getting Mira response:', error);
    throw new Error('Failed to get response from Mira. Please try again.');
  }
}

/**
 * Generate SMART objective suggestions from a general goal
 */
export async function getAIObjectiveSuggestions(goal: string): Promise<string[]> {
  ensureConfigured();

  const model = genAI!.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });

  const prompt = `You are helping a case manager create SMART objectives for a client's stability plan. Given the following general goal, suggest 2-3 specific, measurable, achievable, relevant, and time-bound objectives.

Goal: ${goal}

Provide 2-3 SMART objectives as a numbered list:`;

  try {
    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    // Parse the numbered list into an array
    const objectives = text
      .split('\n')
      .filter(line => /^\d+\./.test(line.trim()))
      .map(line => line.replace(/^\d+\.\s*/, '').trim());

    return objectives;
  } catch (error) {
    console.error('Error generating objectives:', error);
    throw new Error('Failed to generate objective suggestions. Please try again.');
  }
}

/**
 * Generate ETR (Exception to Rule) justification based on stability plan and recent updates
 */
export async function generateETRJustification(plan: StabilityPlan, updates: Update[]): Promise<string> {
  ensureConfigured();

  const model = genAI!.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });

  const recentUpdates = updates
    .slice(-5)
    .map(update => `[${update.date}] ${update.content || JSON.stringify(update.darpNote)}`)
    .join('\n');

  const objectives = plan.objectives
    .map((obj, i) => `${i + 1}. ${obj.goal}`)
    .join('\n');

  const prompt = `You are helping a case manager draft a clinical justification for an Exception to Rule (ETR) request for additional service units for a client.

Client's Stability Plan:
Problem Statement: ${plan.problemStatement}
Strengths: ${plan.strengths}

Objectives:
${objectives}

Recent Progress Updates:
${recentUpdates}

Please draft a professional, evidence-based justification (2-3 paragraphs) for why this client needs additional service units beyond the standard authorization. Focus on clinical need, progress made, and barriers that require continued intensive support.`;

  try {
    const result = await model.generateContent(prompt);
    const response = result.response;
    return response.text();
  } catch (error) {
    console.error('Error generating ETR justification:', error);
    throw new Error('Failed to generate ETR justification. Please try again.');
  }
}

/**
 * Generate a structured DARP note from a voice transcript
 * This uses JSON schema mode to ensure structured output
 */
export async function generateProgressNoteFromTranscript(transcript: string): Promise<DARPNote> {
  ensureConfigured();

  const model = genAI!.getGenerativeModel({
    model: 'gemini-2.0-flash-exp',
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'object',
        properties: {
          description: {
            type: 'string',
            description: 'Description of the service provided and client presentation'
          },
          assessment: {
            type: 'string',
            description: 'Clinical assessment of client status, needs, and barriers'
          },
          response: {
            type: 'string',
            description: 'Client response to interventions and services provided'
          },
          plan: {
            type: 'string',
            description: 'Plan for next steps and future interventions'
          }
        },
        required: ['description', 'assessment', 'response', 'plan']
      }
    }
  });

  const prompt = `You are helping a case manager convert a voice transcript of a client interaction into a structured DARP (Description, Assessment, Response, Plan) progress note.

The DARP format should include:
- Description: What service was provided, where, and how the client presented
- Assessment: Clinical assessment of client's status, needs, barriers, or concerns
- Response: How the client responded to the intervention or service
- Plan: Next steps, follow-up actions, and future interventions

Voice Transcript:
${transcript}

Please generate a professional DARP note from this transcript.`;

  try {
    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    // Parse the JSON response
    const darpNote = JSON.parse(text) as DARPNote;
    return darpNote;
  } catch (error) {
    console.error('Error generating DARP note:', error);
    throw new Error('Failed to generate progress note. Please try again.');
  }
}

/**
 * Check FCS eligibility based on client information
 */
export async function checkFCSEligibility(clientInfo: {
  hasMedicaid: boolean;
  age: number;
  diagnosis: string;
}): Promise<{
  isEligible: boolean;
  reason: string;
  criteria: {
    hasMedicaid: boolean;
    meetsAgeRequirement: boolean;
    inTargetPopulation: boolean;
  };
}> {
  // This is a mock implementation - in reality, this would call an API or database
  const meetsAgeRequirement = clientInfo.age >= 18;
  const inTargetPopulation = clientInfo.diagnosis.toLowerCase().includes('mental health') ||
                              clientInfo.diagnosis.toLowerCase().includes('substance use') ||
                              clientInfo.diagnosis.toLowerCase().includes('homelessness');

  const criteria = {
    hasMedicaid: clientInfo.hasMedicaid,
    meetsAgeRequirement,
    inTargetPopulation
  };

  const isEligible = criteria.hasMedicaid && criteria.meetsAgeRequirement && criteria.inTargetPopulation;

  let reason = '';
  if (!isEligible) {
    const missing = [];
    if (!criteria.hasMedicaid) missing.push('Medicaid coverage');
    if (!criteria.meetsAgeRequirement) missing.push('age requirement (18+)');
    if (!criteria.inTargetPopulation) missing.push('target population criteria');
    reason = `Client does not meet: ${missing.join(', ')}`;
  } else {
    reason = 'Client meets all FCS eligibility criteria';
  }

  return { isEligible, reason, criteria };
}
