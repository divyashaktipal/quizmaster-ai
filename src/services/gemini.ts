import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function getQuizExplanation(question: string, context: string) {
  const model = ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Question: ${question}\nContext: ${context}\n\nProvide a detailed explanation for this question.`,
  });
  const response = await model;
  return response.text;
}

export async function chatWithAI(message: string, questionContext: string, history: { role: 'user' | 'model', parts: { text: string }[] }[]) {
  const chat = ai.chats.create({
    model: "gemini-3-flash-preview",
    config: {
      systemInstruction: `You are a helpful quiz assistant. The user is currently answering a quiz question: "${questionContext}". Help them understand the concepts without directly giving away the answer unless they ask for it.`,
    },
  });

  // Reconstruct history if needed, but for simplicity we'll just send the message with context
  const response = await chat.sendMessage({ message });
  return response.text;
}
