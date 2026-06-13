import { CheerioWebBaseLoader } from "@langchain/community/document_loaders/web/cheerio";
import { Document } from "@langchain/core/documents";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import path from "path";
import { getVectorStore } from "../db/pinecone.js";
import { isValidForEmbedding } from "../utils/isValidEmbedding.js";
import { processImage } from "../services/imageToText.service.js";

function isURL(input) {
  try {
    new URL(input);
    return true;
  } catch {
    return false;
  }
}

export async function processDocument(input) {
  try {
    let docs;

    if (isURL(input)) {
      const loader = new CheerioWebBaseLoader(input);
      docs = await loader.load();
      docs.forEach(doc => { doc.metadata.source = input; });
    } else {
      const ext = path.extname(input).toLowerCase();

      switch (ext) {
        case ".pdf": {
          const { PDFLoader } = await import("@langchain/community/document_loaders/fs/pdf");
          const loader = new PDFLoader(input);
          docs = await loader.load();
          break;
        }
        case ".png":
        case ".jpg":
        case ".jpeg":
        case ".webp":
          docs = await processImage(input);
          console.log('Docs when Image',docs)
          break;
        default:
          throw new Error(`Unsupported input: ${input}. Provide a URL or .pdf/.png/.jpg file.`);
      }

      docs.forEach(doc => { doc.metadata.source = input; });
    }

    if (!docs.length) {
      console.log("No documents found");
      return null;
    }

    docs = docs.filter(doc => isValidForEmbedding(doc.pageContent));

    if (!docs.length) {
      console.log("No valid documents found for embedding");
      return null;
    }

    const textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize: 2000,
      chunkOverlap: 400,
    });

    const allSplits = await textSplitter.splitDocuments(docs);

    const vectorStore = getVectorStore();
    await vectorStore.addDocuments(allSplits);

    console.log(`Embedded ${allSplits.length} chunks into Pinecone`);

    return allSplits;
  } catch (error) {
    console.error(`Failed to process document: ${error.message}`);
    throw error;
  }
}

// Change this to your target file or URL
// Examples: "data/report.pdf", "data/diagram.png", "https://example.com/docs"
await processDocument("data/filename.pdf")

