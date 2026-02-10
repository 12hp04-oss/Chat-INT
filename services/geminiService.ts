import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { Message, Role, Persona, GenerationMode } from "../types";
import { getSystemInstruction } from "../constants";

let aiClient: GoogleGenAI | null = null;

const getClient = () => {
  if (!aiClient) {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      console.error("CRITICAL: Gemini API Key is missing.");
      throw new Error("API Key chưa được cấu hình.");
    }
    aiClient = new GoogleGenAI({ apiKey: apiKey || "" });
  }
  return aiClient;
};

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// --- TEXT CHAT (FAST & DEEP) ---
export const streamChatResponse = async (
  currentHistory: Message[],
  newMessageContent: string,
  newAttachments: { base64: string; mimeType: string }[] | undefined,
  persona: Persona,
  userName: string,
  mode: GenerationMode,
  onChunk: (text: string) => void,
  abortSignal?: AbortSignal
): Promise<string> => {
  const client = getClient();
  
  // Model Selection
  let modelName = 'gemini-3-flash-preview'; // Default FAST
  let config: any = {
    systemInstruction: getSystemInstruction(persona, userName),
    temperature: 0.6, // Lower temperature for more precise/intelligent answers in fast mode
    // Enable Google Search Grounding by default for text chat
    tools: [{ googleSearch: {} }], 
  };

  if (mode === GenerationMode.DEEP) {
    modelName = 'gemini-3-pro-preview';
    // Enable Thinking for Deep Mode - MAX INTELLIGENCE
    // Setting thinkingBudget to max (32,768) allows the model to think extremely deeply before answering.
    config.thinkingConfig = { thinkingBudget: 32768 }; 
  }

  // Prepare History
  const historyForInitialization = currentHistory.slice(0, -1);
  const validHistory = historyForInitialization
    .filter(m => (m.content && m.content.trim() !== '') || (m.attachments && m.attachments.length > 0))
    .map(msg => {
      const parts: any[] = [];
      if (msg.attachments && msg.attachments.length > 0) {
        msg.attachments.forEach(att => {
          if (att.base64 && att.type === 'image') {
             const base64Data = att.base64.split(',')[1] || att.base64;
             parts.push({ inlineData: { mimeType: att.mimeType, data: base64Data } });
          }
        });
      }
      if (msg.content) parts.push({ text: msg.content });
      return { role: msg.role === Role.USER ? 'user' : 'model', parts: parts };
    });

  const optimizedHistory = validHistory.slice(-10);

  // Prepare Current Message
  const currentMessageParts: any[] = [];
  if (newAttachments && newAttachments.length > 0) {
    newAttachments.forEach(att => {
      const base64Data = att.base64.split(',')[1] || att.base64;
      currentMessageParts.push({ inlineData: { mimeType: att.mimeType, data: base64Data } });
    });
  }
  if (newMessageContent) currentMessageParts.push({ text: newMessageContent });

  try {
    const chat = client.chats.create({
      model: modelName,
      config: config,
      history: optimizedHistory
    });

    const resultStream = await chat.sendMessageStream({ message: currentMessageParts });
    let fullText = "";

    for await (const chunk of resultStream) {
      // Check if user clicked Stop
      if (abortSignal?.aborted) {
        break;
      }
      const c = chunk as GenerateContentResponse;
      const text = c.text;
      if (text) {
        fullText += text;
        onChunk(text);
      }
    }
    return fullText;

  } catch (error: any) {
    if (abortSignal?.aborted) {
       return ""; // Silent return on abort
    }
    console.error("Gemini Chat Error:", error);
    // Nice error message mapping
    if (error.message?.includes('429')) throw new Error("Hệ thống đang bận (Rate Limit). Vui lòng thử lại sau vài giây.");
    if (error.message?.includes('503')) throw new Error("Máy chủ quá tải. Vui lòng thử lại.");
    throw error;
  }
};

// --- IMAGE GENERATION ---
export const generateImage = async (prompt: string): Promise<{ url: string, base64: string }> => {
  const client = getClient();
  try {
    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts: [{ text: prompt }] },
      config: {
        imageConfig: { aspectRatio: "1:1" }
      },
    });

    let foundImage = false;
    let imageUrl = "";

    // Iterate through all parts to find the image
    const parts = response.candidates?.[0]?.content?.parts || [];
    for (const part of parts) {
      if (part.inlineData && part.inlineData.data) {
        const base64EncodeString = part.inlineData.data;
        imageUrl = `data:image/png;base64,${base64EncodeString}`;
        foundImage = true;
        break;
      }
    }

    if (!foundImage) {
      throw new Error("AI không trả về dữ liệu hình ảnh. Có thể do chính sách an toàn.");
    }

    return { url: imageUrl, base64: imageUrl };
  } catch (error: any) {
    console.error("Image Gen Error:", error);
    throw new Error(`Lỗi tạo ảnh: ${error.message || "Không xác định"}`);
  }
};

// --- VIDEO GENERATION (VEO) ---
export const generateVideo = async (prompt: string): Promise<string> => {
  const client = getClient();
  try {
    // 1. Start Operation
    let operation = await client.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt,
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: '16:9'
      }
    });

    // 2. Poll for completion
    const maxRetries = 60; // 60 * 3s = 180 seconds max wait
    let retries = 0;

    while (!operation.done && retries < maxRetries) {
      await delay(3000); // Wait 3s
      operation = await client.operations.getVideosOperation({ operation: operation });
      retries++;
    }

    if (!operation.done) {
      throw new Error("Quá thời gian chờ tạo video (Timeout).");
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) throw new Error("Không tìm thấy đường dẫn video trong phản hồi.");

    // 3. Fetch Video Data
    const videoUrlWithKey = `${downloadLink}&key=${process.env.API_KEY}`;
    
    const videoRes = await fetch(videoUrlWithKey);
    if (!videoRes.ok) {
       throw new Error(`Không thể tải video: ${videoRes.statusText}`);
    }
    const blob = await videoRes.blob();
    return URL.createObjectURL(blob);

  } catch (error: any) {
    console.error("Video Gen Error:", error);
    throw new Error(`Lỗi tạo video: ${error.message || "Kiểm tra lại quyền truy cập Veo"}`);
  }
};

export const generateTitle = async (firstMessage: string): Promise<string> => {
  try {
    const client = getClient();
    const response = await client.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Generate a very short, concise title (max 5 words) for a chat that starts with: "${firstMessage}". Return ONLY the title text.`,
    });
    return response.text?.trim() || "New Chat";
  } catch (e) {
    return "New Chat";
  }
}