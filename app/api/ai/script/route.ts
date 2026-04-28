import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(request: Request) {
  try {
    const { topic } = await request.json();
    if (!topic) {
        return NextResponse.json({ error: 'Topic is required' }, { status: 400 });
    }
    
    // Check if key is configured
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'MY_GEMINI_API_KEY') {
        return NextResponse.json({ error: 'Gemini API key not configured' }, { status: 400 });
    }

    const prompt = `As an expert YouTube Shorts and TikTok content creator:
Generate a short video concept based on this topic: "${topic}"

Provide the response in the following JSON structure exactly:
{
  "hook": "A catchy 3-second hook script",
  "prompts": [
    "A highly detailed text-to-video prompt for scene 1 (make it descriptive for Kling AI, describing visuals and motion)",
    "A highly detailed text-to-video prompt for scene 2",
    "A highly detailed text-to-video prompt for scene 3"
  ],
  "caption": "A catchy social media caption with hashtags"
}

Respond ONLY with valid JSON. Do not include markdown formatting like \`\`\`json.`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
    });
    
    const text = response.text || "{}";
    let jsonMatch = text.match(/\{[\s\S]*\}/);
    let resultStr = jsonMatch ? jsonMatch[0] : text;

    return NextResponse.json(JSON.parse(resultStr));
  } catch (error: any) {
    console.error('Gemini API Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
