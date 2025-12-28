
import { GoogleGenAI } from "@google/genai";
import { GeminiModel, Message } from "../types";
import { WEBHOOK_URL } from "../constants";

// The API key must be obtained exclusively from the environment variable process.env.API_KEY.
// Initialize GoogleGenAI client instance using the process.env.API_KEY string directly.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const streamMessage = async (
  chatId: string,
  model: GeminiModel,
  userMessage: string,
  currentHistory: Message[],
  onChunk: (text: string) => void
): Promise<string> => {
  
  try {
    // Preparing the payload for the Webhook
    // n8n/make webhooks usually expect a JSON body
    const payload = {
        message: userMessage,
        sessionId: chatId,
        history: currentHistory.map(m => ({
            role: m.role,
            content: m.content
        }))
    };

    const response = await fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        throw new Error(`Webhook Error: ${response.statusText}`);
    }

    // Attempt to parse JSON response. 
    // We expect { "output": "text" } or { "text": "text" } or just the text directly depending on your workflow.
    const responseData = await response.json();
    
    // Logic to extract the actual text from the webhook response
    // Adjust 'output', 'text', 'message' based on exactly what your n8n node returns
    let finalResponse = "";
    
    if (typeof responseData === 'string') {
        finalResponse = responseData;
    } else if (responseData.output) {
        finalResponse = responseData.output;
    } else if (responseData.text) {
        finalResponse = responseData.text;
    } else if (responseData.message) {
        finalResponse = responseData.message;
    } else if (Array.isArray(responseData) && responseData.length > 0) {
        // Handle n8n array return style
        finalResponse = responseData[0].output || responseData[0].text || JSON.stringify(responseData[0]);
    } else {
        finalResponse = JSON.stringify(responseData);
    }

    // Since webhooks typically return the full response at once (unless using specific streaming headers),
    // we call onChunk once with the full text.
    onChunk(finalResponse);

    return finalResponse;

  } catch (error) {
    console.error("Error calling webhook:", error);
    const errorMessage = "Desculpe, tive um problema ao processar sua solicitação no servidor.";
    onChunk(errorMessage);
    return errorMessage;
  }
};

export const generateTitle = async (firstMessage: string): Promise<string> => {
    // Use gemini-3-flash-preview for basic text tasks like title generation.
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: `Analyze the following message and generate a short, concise title (max 4-5 words) that summarizes the topic. The title MUST be in the same language as the message. Message: "${firstMessage}". Return ONLY the title text.`,
        });
        // Accessing .text property directly as per guidelines.
        return response.text?.trim() || "Nova conversa";
    } catch (e) {
        console.error("Error generating title:", e);
        return "Nova conversa";
    }
}
