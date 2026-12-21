/**
 * Gemini AI Service for generating mnemonics
 * Uses Google's Gemini API to create helpful memory aids
 */

export type MnemonicStyle = 'STANDARD' | 'DARIJA' | 'POETRY' | 'RAP' | 'STORY' | 'MEME' | 'TROLL';

export interface MnemonicRequest {
    question: string;
    correctAnswer: string;
    style: MnemonicStyle;
}

export interface MnemonicResponse {
    mnemonic: string;
    explanation: string;
    visualPrompt: string;
}

const STYLE_PROMPTS: Record<MnemonicStyle, string> = {
    STANDARD: 'Create a clear, medical-focused mnemonic that is easy to remember.',
    DARIJA: 'Create a mnemonic using Moroccan Darija (Arabic dialect) mixed with French medical terms. Make it fun and culturally relevant.',
    POETRY: 'Create a poetic mnemonic with rhyme and rhythm that makes the medical concept memorable.',
    RAP: 'Create a rap-style mnemonic with flow, rhyme, and attitude. Make it catchy and fun.',
    STORY: 'Create a short, vivid story that incorporates the medical concept in a memorable narrative.',
    MEME: 'Create an internet meme-style explanation with humor and pop culture references.',
    TROLL: 'Create a humorous, slightly absurd but memorable mnemonic that uses exaggeration and comedy.',
};

/**
 * Generate a mnemonic using Gemini AI
 */
export async function generateMnemonic(request: MnemonicRequest): Promise<MnemonicResponse> {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        throw new Error('GEMINI_API_KEY not configured');
    }

    const stylePrompt = STYLE_PROMPTS[request.style];

    const prompt = `You are a medical education expert helping students remember complex medical information.

Question: ${request.question}
Correct Answer: ${request.correctAnswer}

Task: ${stylePrompt}

Provide your response in the following JSON format:
{
  "mnemonic": "A memorable phrase, acronym, or rhyme",
  "explanation": "2-3 sentences explaining how the mnemonic works",
  "visualPrompt": "A description for generating an image that would help visualize this concept (max 50 words)"
}

Make it engaging, accurate, and memorable!`;

    try {
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{
                        parts: [{ text: prompt }]
                    }],
                    generationConfig: {
                        temperature: 0.9,
                        topK: 40,
                        topP: 0.95,
                        maxOutputTokens: 1024,
                    },
                }),
            }
        );

        if (!response.ok) {
            throw new Error(`Gemini API error: ${response.statusText}`);
        }

        const data = await response.json();
        const text = data.candidates[0]?.content?.parts[0]?.text || '';

        // Try to parse JSON from the response
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            return {
                mnemonic: parsed.mnemonic || 'No mnemonic generated',
                explanation: parsed.explanation || '',
                visualPrompt: parsed.visualPrompt || '',
            };
        }

        // Fallback if JSON parsing fails
        return {
            mnemonic: text.substring(0, 200),
            explanation: 'AI-generated memory aid',
            visualPrompt: 'Medical concept illustration',
        };
    } catch (error) {
        console.error('Mnemonic generation error:', error);
        throw error;
    }
}
