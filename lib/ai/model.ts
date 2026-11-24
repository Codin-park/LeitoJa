import { google } from "@ai-sdk/google";

// Trocar de provedor/modelo = mudar só este arquivo (ou GEMINI_MODEL no .env).
export const MODEL_ID = process.env.GEMINI_MODEL ?? "gemini-3.5-flash";
export const model = google(MODEL_ID);

// Raciocínio interno do modelo: "low" é o mais rápido aceito pelos modelos 3.x flash.
export const THINKING = (process.env.GEMINI_THINKING ?? "low") as "minimal" | "low" | "medium" | "high";
