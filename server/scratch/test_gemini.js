const { GoogleGenAI } = require('@google/genai');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function run() {
  const models = ['gemini-3.5-flash', 'gemini-3.5-pro', 'gemini-2.5-flash'];
  for (const m of models) {
    try {
      const response = await ai.models.generateContent({
        model: m,
        contents: 'Hello',
      });
      console.log(`Success (${m}):`, response.text);
    } catch (err) {
      console.error(`Error (${m}):`, err.message || err);
    }
  }
}

run();
