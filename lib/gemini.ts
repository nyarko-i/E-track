import { GoogleGenerativeAI } from "@google/generative-ai"

// Initialises the Gemini client using the API key from environment variables.
// All AI features in E-Track route through this single instance.
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

// Returns the Gemini 1.5 Flash model — fast, capable, and within the free tier limits.
export function getGeminiModel() {
  return genAI.getGenerativeModel({ model: "gemini-2.5-flash" })
}

// Sends a prompt to Gemini and returns the text response.
// Throws an error if the API call fails so the caller can handle it gracefully.
export async function generateText(prompt: string): Promise<string> {
  try {
    const model = getGeminiModel()
    const result = await model.generateContent(prompt)
    const response = result.response
    return response.text()
  } catch (error) {
    console.error("Gemini API error:", error)
    throw new Error("AI generation failed. Please try again.")
  }
}

// Sends a prompt to Gemini and parses the response as JSON.
// The prompt must explicitly instruct the model to return valid JSON only.
export async function generateJSON<T>(prompt: string): Promise<T> {
  try {
    const model = getGeminiModel()
    const result = await model.generateContent(prompt)
    const text = result.response.text()

    // Strip markdown code fences if the model wraps the response in them.
    const clean = text
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim()

    return JSON.parse(clean) as T
  } catch (error) {
    console.error("Gemini JSON generation error:", error)
    throw new Error("AI response could not be parsed. Please try again.")
  }
}