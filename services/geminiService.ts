
import { GoogleGenAI, Type, Chat } from "@google/genai";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
    throw new Error("API_KEY environment variable not set.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

export const generateColoringPageIdeas = async (theme: string): Promise<string[]> => {
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Based on the theme '${theme}', list 5 unique and simple subjects for a child's coloring book pages. Respond with only a JSON array of strings. For example, for 'space dinosaurs', respond with: ["A T-Rex in a spaceship", "A Brontosaurus wearing an astronaut helmet", "Pterodactyls flying past Saturn", "A Stegosaurus planting a flag on the moon", "A baby raptor hatching from an egg on Mars"]`,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.STRING,
                    },
                },
            },
        });
        const jsonText = response.text.trim();
        const ideas = JSON.parse(jsonText);
        return Array.isArray(ideas) && ideas.every(item => typeof item === 'string') ? ideas : [];
    } catch (error) {
        console.error("Error generating coloring page ideas:", error);
        // Fallback ideas
        return [
            `${theme} 1`,
            `${theme} 2`,
            `${theme} 3`,
            `${theme} 4`,
            `${theme} 5`,
        ];
    }
};


export const generateImage = async (prompt: string): Promise<string> => {
    const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: prompt,
        config: {
          numberOfImages: 1,
          outputMimeType: 'image/png',
          aspectRatio: '1:1',
        },
    });

    if (response.generatedImages && response.generatedImages.length > 0) {
        return response.generatedImages[0].image.imageBytes;
    }
    throw new Error("Image generation failed.");
};


export const createChat = (): Chat => {
    return ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
          systemInstruction: 'You are a friendly and helpful assistant for a children\'s application. Keep your answers concise and cheerful.',
        },
      });
}
