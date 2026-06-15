import express from "express";
import path from "path";
import dotenv from "dotenv";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import mongoose from 'mongoose';
dotenv.config();

const cardSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
  },
  { strict: false, timestamps: true }
);

const Card = mongoose.models.Card || mongoose.model('Card', cardSchema);

// Lazily initialize standard Gemini client to avoid crashes if the key isn't set yet during startup
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  // MongoDB Database Connection
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error("MONGO_URI environment variable is required");
  }

mongoose.connect(mongoUri)
  .then(() => {
      console.log('MongoDB Connected Successfully! 🎉');
  })
  .catch((error) => {
      console.log('MongoDB Connection Error:', error);
  });
  const PORT = 3000;

  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // API Route - Generate Custom Birthday Wishes using Gemini 3.5 Flash
  app.post("/api/generate-wish", async (req, res) => {
    try {
      const { name, gender, vibe, relationship, customDetails } = req.body;

      if (!name) {
        return res.status(400).json({ error: "Name is required" });
      }

      const client = getGeminiClient();

      const prompt = `
        You are a warm, imaginative, custom greeting card writer. Generate a highly personalized happy birthday wish.
        
        Details provided:
        - Name of recipient: ${name}
        - Gender classification: ${gender || "unspecified"} (Use pronouns, nicknames or styling appropriate for this gender where requested. If female, make it magical, cute/sweet, elegant, or beautiful. If male, make it cool, warm, brotherly, gentlemanly, or funny, depending on the vibe.)
        - Vibe/Tone: ${vibe || "thoughtcul"} (e.g., highly energetic, emotional, poetic, hilarious, warm, deep, savage/roasted)
        - Relationship: ${relationship || "friend"} (e.g., best friend, classmate, colleague, sibling, childhood bud)
        - Special custom details: ${customDetails || "none"}

        Please write:
        1. An adorable, short title (e.g., "Wishing the Queen of Sunshine a Magical Day!" or "Cheers to the Coolest Legend Alive!")
        2. The primary birthday paragraph (about 3-4 sentences), highly custom and specifically capturing the specified relationship and vibe.
        3. A cute original 4-line birthday poem tailored to them.
        4. A short playful "P.S." with a little birthday challenge or cute joke.

        Format output exactly as JSON structure:
        {
          "title": "...",
          "paragraph": "...",
          "poem": "line 1\\nline 2\\nline 3\\nline 4",
          "ps": "..."
        }
      `;

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });

      const responseText = response.text;
      if (!responseText) {
        throw new Error("Empty response from AI model.");
      }

      const parsedResponse = JSON.parse(responseText.trim());
      res.json(parsedResponse);
    } catch (error: any) {
      console.error("Error in /api/generate-wish:", error);
      res.status(500).json({
        error: "Failed to generate wish due to an internal error.",
        message: error.message || String(error),
      });
    }
  });

  // Persistent server-side JSON storage for direct, clean short URLs
  const CARDS_FILE_PATH = path.join(process.cwd(), "cards.json");
  let cardsDatabase: Record<string, any> = {};

  try {
    if (fs.existsSync(CARDS_FILE_PATH)) {
      cardsDatabase = JSON.parse(fs.readFileSync(CARDS_FILE_PATH, "utf8"));
      console.log(`Loaded ${Object.keys(cardsDatabase).length} saved cards from local storage.`);
    }
  } catch (err) {
    console.error("Failed to load cards database:", err);
  }

  const saveCardsDatabase = () => {
    try {
      fs.writeFileSync(CARDS_FILE_PATH, JSON.stringify(cardsDatabase, null, 2), "utf8");
    } catch (err) {
      console.error("Failed to write cards database:", err);
    }
  };

 // API Route - Save card configuration to MongoDB and return a clean, short 6-character URL ID
app.post("/api/save-card", async (req, res) => {
    try {
        const cardConfig = req.body;
        
        // Basic validation
        if (!cardConfig || !cardConfig.name) {
            return res.status(400).json({ error: "Birthday card config is invalid." });
        }

        // Generate 6-character short ID
        const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        let shortId = "";
        for (let i = 0; i < 6; i++) {
            shortId += chars.charAt(Math.floor(Math.random() * chars.length));
        }

        // MongoDB mein save karne ki logic (Non-blocking I/O)
        const newCard = new Card({
            id: shortId,
            ...cardConfig
        });
        
        await newCard.save();

        res.json({ id: shortId });
    } catch (err: any) {
        console.error("Error in /api/save-card:", err);
        res.status(500).json({ error: "Failed to save card surprise to database." });
    }
});

  // API Route - Retrieve full card configuration by its unique ID from MongoDB
app.get("/api/get-card/:id", async (req, res) => {
    try {
        const { id } = req.params;
        
        // MongoDB se card fetch karein (Non-blocking async query)
        const card = await Card.findOne({ id: id });
        
        if (!card) {
            return res.status(404).json({ error: "Birthday surprise card not found." });
        }
        
        res.json(card);
    } catch (err) {
        console.error("Error in /api/get-card:", err);
        res.status(500).json({ error: "Failed to retrieve saved card from database." });
    }
});

  // Serve static assets & Vite middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
