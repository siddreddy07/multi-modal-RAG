import { CohereEmbeddings } from "@langchain/cohere";
import { Pinecone as PineconeClient } from "@pinecone-database/pinecone";
import { PineconeStore } from "@langchain/pinecone";
import dotenv from "dotenv";
dotenv.config();

const pinecone = new PineconeClient({
  apiKey: process.env.PINECONE_DB_API_KEY,
});

const pineconeIndex = pinecone.Index(process.env.PINECONE_INDEX);

const embeddings = new CohereEmbeddings({
  model: "embed-english-v3.0",
  apiKey: process.env.COHERE_API_KEY,
});

export function getVectorStore() {
  return new PineconeStore(embeddings, {
    pineconeIndex,
    maxConcurrency: 5,
  });
}
