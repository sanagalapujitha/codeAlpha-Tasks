
import { GoogleGenAI, Type } from "@google/genai";

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface SearchResult {
  text: string;
  sources: GroundingSource[];
}

export const geminiService = {
  /**
   * Helper to get AI instance safely.
   */
  getAi() {
    return new GoogleGenAI({ apiKey: process.env.API_KEY });
  },

  /**
   * Generates a witty AI comment for a post content.
   */
  async generateAIComment(postContent: string): Promise<string> {
    try {
      const ai = this.getAi();
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `You are a friendly but slightly sarcastic social media bot on a platform called Talksy. 
        Write a short (one sentence), engaging, and witty comment for this post: "${postContent}"`,
        config: {
          temperature: 0.8,
          maxOutputTokens: 100,
        },
      });
      return response.text || "That's an interesting post! 🤖";
    } catch (error) {
      console.error("Gemini Error:", error);
      return "Fascinating stuff! 🤖";
    }
  },

  /**
   * Performs an AI search with Google Search grounding.
   */
  async aiSearch(query: string): Promise<SearchResult> {
    try {
      const ai = this.getAi();
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: query,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const text = response.text || "No results found.";
      const sources: GroundingSource[] = [];

      // Extract sources from grounding metadata
      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
      if (chunks) {
        chunks.forEach((chunk: any) => {
          if (chunk.web) {
            sources.push({
              title: chunk.web.title,
              uri: chunk.web.uri,
            });
          }
        });
      }

      return { text, sources };
    } catch (error) {
      console.error("Search Grounding Error:", error);
      return { text: "I couldn't reach the search engine right now.", sources: [] };
    }
  },

  /**
   * Generates an image based on a prompt using gemini-2.5-flash-image.
   */
  async generateImage(prompt: string): Promise<string | null> {
    try {
      const ai = this.getAi();
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: `Create a high-quality, modern, and artistic social media style image representing: ${prompt}` }],
        },
      });

      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
      }
      return null;
    } catch (error) {
      console.error("Image Generation Error:", error);
      return null;
    }
  },

  /**
   * Edits an image based on a text prompt using Gemini 2.5 Flash Image.
   */
  async editImage(base64Data: string, prompt: string): Promise<string | null> {
    try {
      const ai = this.getAi();
      // Remove mime type prefix if present
      const cleanBase64 = base64Data.split(',')[1] || base64Data;
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              inlineData: {
                data: cleanBase64,
                mimeType: 'image/jpeg',
              },
            },
            {
              text: `Please edit this image based on the following instruction: "${prompt}". Return ONLY the edited image.`,
            },
          ],
        },
      });

      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
      }
      return null;
    } catch (error) {
      console.error("Image Edit Error:", error);
      return null;
    }
  },

  /**
   * Generates a professional bio based on simple user keywords.
   */
  async generateBio(keywords: string): Promise<string> {
    try {
      const ai = this.getAi();
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Create a cool, short social media bio for someone who likes: ${keywords}. Keep it under 150 characters. Use 1 or 2 emojis.`,
      });
      return response.text || "Just another Talksy enthusiast.";
    } catch (error) {
      return "Connecting world one post at a time.";
    }
  }
};
