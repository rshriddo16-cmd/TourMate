
import { GoogleGenAI, Type } from "@google/genai";
import { TripItinerary } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const ITINERARY_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    destination: { type: Type.STRING },
    duration: { type: Type.STRING },
    numberOfNights: { type: Type.NUMBER },
    totalEstimatedBudget: { type: Type.NUMBER },
    currency: { type: Type.STRING },
    itinerary: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          day: { type: Type.NUMBER },
          activities: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                time: { type: Type.STRING },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                location: { type: Type.STRING },
                estimatedCost: { type: Type.NUMBER },
                category: { type: Type.STRING, enum: ['food', 'transport', 'sightseeing', 'rest'] },
                imageUrl: { type: Type.STRING, description: "Descriptive visual prompt for this specific activity." }
              },
              required: ['time', 'title', 'description', 'estimatedCost', 'category', 'imageUrl']
            }
          }
        },
        required: ['day', 'activities']
      }
    },
    recommendations: {
      type: Type.OBJECT,
      properties: {
        hotels: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              rating: { type: Type.NUMBER },
              pricePerNight: { type: Type.NUMBER },
              imageUrl: { type: Type.STRING }
            },
            required: ['name', 'rating', 'pricePerNight', 'imageUrl']
          }
        },
        restaurants: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              averagePricePerPerson: { type: Type.NUMBER },
              imageUrl: { type: Type.STRING }
            },
            required: ['name', 'averagePricePerPerson', 'imageUrl']
          }
        },
        travelTips: { type: Type.ARRAY, items: { type: Type.STRING } }
      },
      required: ['hotels', 'restaurants', 'travelTips']
    }
  },
  required: ['destination', 'duration', 'numberOfNights', 'totalEstimatedBudget', 'currency', 'itinerary', 'recommendations']
};

export async function generateTripPlan(prompt: string): Promise<TripItinerary> {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      systemInstruction: `You are Tourmate AI. Create a travel plan for Bangladesh. 
      For 'imageUrl' fields, provide a short, highly descriptive visual prompt for AI image generation. 
      Prices MUST be in BDT.`,
      responseMimeType: "application/json",
      responseSchema: ITINERARY_SCHEMA,
    }
  });

  const itinerary: TripItinerary = JSON.parse(response.text || "{}");
  
  // Generate the main cover image immediately
  try {
    itinerary.coverImageUrl = await generateTripVisual(`Cinematic wide shot of ${itinerary.destination}, Bangladesh. Professional travel photography, 4k.`);
  } catch (e) {
    itinerary.coverImageUrl = "https://images.unsplash.com/photo-1590001158193-72274483e58b?auto=format&fit=crop&q=80&w=1200";
  }

  return itinerary;
}

export async function generateTripVisual(prompt: string, aspectRatio: "16:9" | "1:1" | "3:4" = "16:9"): Promise<string> {
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [{ text: prompt }],
    },
    config: {
      imageConfig: { aspectRatio }
    }
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("No image data returned");
}

export async function updateTripPlan(currentItinerary: TripItinerary, updateRequest: string): Promise<TripItinerary> {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `CURRENT: ${JSON.stringify(currentItinerary)}\nREQUEST: ${updateRequest}`,
    config: {
      systemInstruction: `Update the itinerary. Keep JSON structure.`,
      responseMimeType: "application/json",
      responseSchema: ITINERARY_SCHEMA,
    }
  });

  const updated: TripItinerary = JSON.parse(response.text || "{}");
  updated.coverImageUrl = currentItinerary.coverImageUrl;
  return updated;
}
