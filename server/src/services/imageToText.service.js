import { pipeline, RawImage } from "@xenova/transformers";
import dotenv from "dotenv"
dotenv.config()
import path from "path";
import { Document } from "@langchain/core/documents";
import fs from "fs";


function getMimeType(ext) {
  switch (ext.toLowerCase()) {
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".webp":
      return "image/webp";
    case ".gif":
      return "image/gif";
    default:
      throw new Error("Unsupported image type: " + ext);
  }
}

export async function processImage(imagePath) {

const imageBuffer = fs.readFileSync(imagePath);

  const ext = path.extname(imagePath);
  const mimeType = getMimeType(ext);

  const buffer = fs.readFileSync(imagePath);
  const base64 = buffer.toString("base64");

  console.log('Image Processing in Progress ...')

  const response = await fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "Multimodal-RAG"
      },
      body: JSON.stringify({
        model: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `You are an expert system architecture analyst.
Your task:
- Analyze images (especially diagrams, system designs, workflows)
- Convert them into clear, structured explanations
- Be detailed and technically accurate

Rules:
- Do NOT give short captions
- Explain components and relationships
- Describe flow step-by-step
- Use 5–10 sentences if needed
- Make it suitable for embedding in a RAG system`
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:${mimeType};base64,${base64}`
                }
              }
            ]
          }
        ]
      })
    }
  );


    const result = await response.json();

    console.log('Result :',result.choices[0].message.content)


  return [
    new Document({
        pageContent:result.choices[0].message.content,
        metadata:{source:imagePath}
    })
  ];
}

