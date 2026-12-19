
// UPSC MATE - Gemini AI Backend
// UPSC MATE - ஜெமினி AI பின்புற சேவையகம்

const express = require("express");
const cors = require("cors");
const { GoogleGenAI } = require("@google/genai");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

// Home Route / முகப்புப் பக்கம்
app.get("/", (req, res) => {
    res.json({
        message: "UPSC MATE Backend is running!",
        tamil: "UPSC MATE Backend இயங்குகிறது!"
    });
});

// AI Current Affairs Route
// AI நடப்பு நிகழ்வுகள் வழித்தடம்
app.post("/api/current-affairs", async (req, res) => {
    try {
        const { title, description } = req.body;

        if (!title || !description) {
            return res.status(400).json({
                error: "News title and description are required."
            });
        }

        const prompt = `
You are a UPSC Civil Services exam study assistant.

Analyse the following news using only the information supplied.

News Title: ${title}

News Description: ${description}

 
Give the answer in BOTH Tamil and English.

For every section, show Tamil first and English next.

1. தமிழ் விளக்கம் / English Explanation:
Explain the news in simple Tamil, then provide the same explanation in simple English.

2. பின்னணி / Background:
Give background in Tamil and English.

3. Prelims முக்கிய குறிப்புகள் / Prelims Key Points:
Give factual points in Tamil and English.

4. Mains GS தொடர்பு / Mains GS Relevance:
Explain the relevant GS paper and connection in both languages.

5. நினைவில் வைக்க வேண்டியவை / Revision Points:
Give 3 short revision points in Tamil and English.

Important:
- Do not invent facts, dates or statistics.
- Mention if the supplied RSS description is insufficient.
- Do not reproduce the original article.
- Keep the answer useful for UPSC students.


Important:
- Do not invent facts, dates or statistics.
- Clearly mention when the RSS description is insufficient.
- Do not reproduce the original article.
- Keep the answer useful for UPSC students.
`;

        const response = await ai.interactions.create({
            model: "gemini-3.8-flash",
            input: prompt
        });

        res.json({
            success: true,
            result: response.output_text
        });

    } catch (error) {
        console.error("Gemini API Error:", error.message);

        res.status(500).json({
            success: false,
            error: "AI response could not be generated. Please try again."
        });
    }
});
// Translate Current Affairs News
// நடப்பு நிகழ்வுகளை தமிழில் மொழிபெயர்த்தல்

app.post("/api/translate-news", async (req, res) => {
    try {
        const { title, description, language } = req.body;

        if (!title || !description || !language) {
            return res.status(400).json({
                success: false,
                error: "News details are required."
            });
        }

        const targetLanguage =
            language === "ta" ? "Tamil" : "English";

        const prompt = `
You are a UPSC Current Affairs news translator.

Translate the following news into ${targetLanguage}.

Title: ${title}

Description: ${description}

Instructions:
- Translate the title and description clearly.
- Use simple language suitable for UPSC students.
- Preserve names, places and factual meaning.
- Do not add extra facts.
- Do not create new information.
- Return ONLY valid JSON in this format:

{
  "title": "Translated title",
  "description": "Translated description"
}
`;

        const response = await ai.interactions.create({
            model: "gemini-3.8-flash",
            input: prompt
        });

        const result = JSON.parse(response.output_text);

        res.json({
            success: true,
            title: result.title,
            description: result.description
        });

    } catch (error) {
        console.error("News Translation Error:", error.message);

        res.status(500).json({
            success: false,
            error: "News translation failed."
        });
    }
});
// Batch News Translation
// ஒரே நேரத்தில் பல செய்திகளை மொழிபெயர்த்தல்

app.post("/api/translate-news-batch", async (req, res) => {
    try {
        const { articles, language } = req.body;

        if (!Array.isArray(articles) || articles.length === 0) {
            return res.status(400).json({
                success: false,
                error: "Articles are required."
            });
        }

        if (articles.length > 15) {
            return res.status(400).json({
                success: false,
                error: "Maximum 15 articles allowed."
            });
        }

        if (language !== "ta" && language !== "en") {
            return res.status(400).json({
                success: false,
                error: "Invalid language."
            });
        }

       const validArticles = articles.filter(
    item =>
        item.id &&
        typeof item.title === "string" &&
        typeof item.description === "string"
);

if (validArticles.length === 0) {
    return res.status(400).json({
        success: false,
        error: "No valid articles to translate."
    });
}

        const prompt = `
Translate these UPSC news articles into ${language === "ta" ? "simple Tamil" : "simple English"}.

Return ONLY a valid JSON array.
For each article preserve its id.

Format:
[
  {
    "id": "article-id",
    "title": "translated title",
    "description": "translated description"
  }
]

Articles:
${JSON.stringify(validArticles)}

Rules:
- Do not add facts.
- Preserve names, dates and numbers.
- Use simple language for UPSC students.
- Do not include markdown.
`;

        const response = await ai.interactions.create({
            model: "gemini-3.8-flash",
            input: prompt
        });

        let output = response.output_text.trim();

// Remove Markdown code fences if Gemini adds them
output = output
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "");

const result = JSON.parse(output);

if (!Array.isArray(result)) {
    throw new Error("Invalid translation response format");
}

        res.json({
            success: true,
            translations: result
        });

    } catch (error) {
        console.error("Batch Translation Error:", error.message);

        res.status(500).json({
            success: false,
            error: "Batch translation failed."
        });
    }
});
// Start Server / சேவையகத்தைத் தொடங்கு
// Local AI Tamil Translation
// உள்ளூர் AI தமிழ் மொழிபெயர்ப்பு

app.post("/api/translate-news-local", async (req, res) => {
    try {
        const { title, description, language } = req.body;

        if (!title || !description || !language) {
            return res.status(400).json({
                success: false,
                error: "News details are required."
            });
        }

        if (language === "en") {
            return res.json({
                success: true,
                title,
                description
            });
        }

        if (language !== "ta") {
            return res.status(400).json({
                success: false,
                error: "Invalid language."
            });
        }

       const translateText = async (text) => {
    const controller = new AbortController();

    const timeout = setTimeout(() => {
        controller.abort();
    }, 300000);

    try {
        const response = await fetch(
            "http://127.0.0.1:5000/translate",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ text }),
                signal: controller.signal
            }
        );

        if (!response.ok) {
            throw new Error(
                "Translation service failed: " + response.status
            );
        }

        const data = await response.json();

        return data.translation;

    } finally {
        clearTimeout(timeout);
    }
};

       const translatedTitle = await translateText(title);

const translatedDescription = await translateText(description);

        res.json({
            success: true,
            title: translatedTitle,
            description: translatedDescription
        });

    } catch (error) {
        console.error("Local Translation Error:", error.message);

        res.status(500).json({
            success: false,
            error: "Tamil translation failed."
        });
    }
    });
app.listen(PORT, "0.0.0.0", () => {
    console.log(`UPSC MATE Server running at http://0.0.0.0:${PORT}`);
});
