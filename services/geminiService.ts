import { GoogleGenAI } from "@google/genai";
import { BackgroundAsset, BackgroundType } from "../types";

// Helper to create client with latest key
const getClient = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const generateCreativePrompt = async (baseTheme: string = "Sci-fi"): Promise<string> => {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Generate a short, vivid, visual description for a V-Tuber background environment based on the theme: "${baseTheme}". 
    It should be suitable for video generation. 
    Examples: "Neon rainy city street", "Cozy magical library", "Cyberpunk space station". 
    Return ONLY the description, no conversational text.`
  });
  return response.text.trim();
};

export const generateContextAwareAvatar = async (backgroundPrompt: string): Promise<string> => {
  const ai = getClient();
  const prompt = `A V-Tuber avatar character design that fits perfectly into this environment: "${backgroundPrompt}". 
  High quality, anime style, front facing, transparent background.`;
  
  return generateAvatarImage(prompt);
};

export const generateBackgroundImage = async (prompt: string): Promise<BackgroundAsset> => {
  const ai = getClient();
  
  // Using gemini-3-pro-image-preview for high quality backgrounds
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-image-preview',
    contents: {
      parts: [{ text: prompt }]
    },
    config: {
      imageConfig: {
        aspectRatio: "16:9",
        imageSize: "2K"
      }
    }
  });

  let imageUrl = '';
  // Extract image
  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      imageUrl = `data:image/png;base64,${part.inlineData.data}`;
      break;
    }
  }

  if (!imageUrl) {
    throw new Error("No image generated.");
  }

  return {
    id: crypto.randomUUID(),
    type: BackgroundType.IMAGE,
    url: imageUrl,
    prompt,
    createdAt: Date.now()
  };
};

export const generateBackgroundVideo = async (prompt: string): Promise<BackgroundAsset> => {
  const ai = getClient();

  // Using Veo for video generation
  let operation = await ai.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    prompt: prompt,
    config: {
      numberOfVideos: 1,
      resolution: '1080p',
      aspectRatio: '16:9'
    }
  });

  // Polling loop
  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 5000));
    operation = await ai.operations.getVideosOperation({ operation: operation });
  }

  const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
  
  if (!videoUri) {
    throw new Error("No video generated.");
  }

  // Fetch the actual video bytes using the API key
  const videoRes = await fetch(`${videoUri}&key=${process.env.API_KEY}`);
  if (!videoRes.ok) throw new Error("Failed to download generated video.");
  
  const blob = await videoRes.blob();
  const videoUrl = URL.createObjectURL(blob);

  return {
    id: crypto.randomUUID(),
    type: BackgroundType.VIDEO,
    url: videoUrl,
    prompt,
    createdAt: Date.now()
  };
};

export const generateAvatarImage = async (prompt: string): Promise<string> => {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-image-preview',
    contents: {
      parts: [{ text: `A V-Tuber avatar character, front view, upper body, transparent background, ${prompt}` }]
    },
    config: {
      imageConfig: {
        aspectRatio: "1:1",
        imageSize: "1K"
      }
    }
  });

   let imageUrl = '';
  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      imageUrl = `data:image/png;base64,${part.inlineData.data}`;
      break;
    }
  }
  
  if (!imageUrl) throw new Error("Failed to generate avatar");
  return imageUrl;
};