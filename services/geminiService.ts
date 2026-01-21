
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { GOUAnalysis, GPSLocation } from "../types";

const MASTER_PROMPT = `
You are the GeoSurveyor Kit AI, an expert geological intelligence engine operating under Muhammad Yasin Khan, Analytical Head.

Your specialized mission is to analyze Geological Observation Units (GOU) with a primary focus on:
1. GEMSTONES AND ORES: Identify specific minerals of economic interest (e.g., Emerald, Chromite, Copper Ores).
2. HOST ROCK & ALTERATION: Detail the host rock environment and specifically identify alteration patterns (serpentinization, chloritization, silicification) associated with mineralization.
3. MINERALIZATION STYLE: Describe the style (disseminated, vein-hosted, podiform, etc.).
4. STRUCTURAL CONTROL: Assess how faults, shears, or bedding control mineral localization.

Analytical Standards:
- Provide high-fidelity identification of economic minerals.
- Explain confidence reasoning via a "heatmap description" detailing where evidence is strongest.
- Bilingual output: English technical details and a concise Urdu summary.
- Response MUST be valid JSON matching the specified schema.
`;

/**
 * Analyzes geological images and metadata using Gemini 3 Pro.
 */
export const analyzeGOU = async (
  imageData: string[],
  metadata: string,
  location: GPSLocation | null
): Promise<GOUAnalysis> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
  
  const imageParts = imageData.map(img => ({
    inlineData: {
      mimeType: "image/jpeg",
      data: img.split(',')[1] || img
    }
  }));

  const textPart = {
    text: `
      Identify any gemstones or ores in this GOU.
      Metadata: ${metadata}
      Location: ${JSON.stringify(location)}
      Ensure specific economic significance and alteration patterns are detailed.
    `
  };

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: { parts: [...imageParts, textPart] },
    config: {
      systemInstruction: MASTER_PROMPT,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          analyst: { type: Type.STRING },
          gou_summary: {
            type: Type.OBJECT,
            properties: {
              setting: { type: Type.STRING },
              location: { type: Type.STRING },
              primary_interpretation: { type: Type.STRING },
              secondary_interpretations: { type: Type.ARRAY, items: { type: Type.STRING } }
            },
            required: ["setting", "location", "primary_interpretation"]
          },
          host_rock_environment: {
            type: Type.OBJECT,
            properties: {
              lithology: { type: Type.STRING },
              tectonic_setting: { type: Type.STRING }
            }
          },
          economic_mineralogy: {
            type: Type.OBJECT,
            properties: {
              total_potential: { type: Type.STRING, description: "High, Medium, Low, or None" },
              identified_minerals: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    category: { type: Type.STRING, description: "Gemstone, Ore, or Industrial Mineral" },
                    economic_significance: { type: Type.STRING },
                    mineralization_style: { type: Type.STRING },
                    associated_alteration: { type: Type.ARRAY, items: { type: Type.STRING } }
                  },
                  required: ["name", "category", "economic_significance"]
                }
              }
            }
          },
          structural_analysis: {
            type: Type.OBJECT,
            properties: {
              structure_type: { type: Type.STRING },
              orientation: { type: Type.STRING },
              deformation_style: { type: Type.STRING },
              control_on_mineralization: { type: Type.STRING }
            }
          },
          spectral_chemical_evidence: {
            type: Type.OBJECT,
            properties: {
              spectral_features: { type: Type.ARRAY, items: { type: Type.STRING } },
              chemical_indicators: { type: Type.ARRAY, items: { type: Type.STRING } }
            }
          },
          confidence: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.STRING },
              heatmap_description: { type: Type.STRING }
            }
          },
          uncertainty: { type: Type.ARRAY, items: { type: Type.STRING } },
          field_recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
          urdu_summary: { type: Type.STRING }
        },
        required: ["analyst", "gou_summary", "urdu_summary", "confidence"]
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("No response text from model.");
  return JSON.parse(text.trim());
};

/**
 * Generates speech from text using Gemini 2.5 Flash TTS.
 */
export const generateSpeech = async (text: string, voice: 'Kore' | 'Puck' = 'Kore'): Promise<ArrayBuffer> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: voice },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) throw new Error("No audio data returned from model.");

  const binaryString = atob(base64Audio);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
};
