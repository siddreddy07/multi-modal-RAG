import dotenv from "dotenv";
dotenv.config();
import { PromptTemplate } from "@langchain/core/prompts";
import { getVectorStore } from "../db/pinecone.js";
import { ChatGroq } from "@langchain/groq";
import { z } from "zod";

const llm = new ChatGroq({
    model: "openai/gpt-oss-120b",
    temperature: 0.7,
    apiKey: process.env.GROQ_API_KEY,
})

export async function queryVectorDb(query) {

    const vectorStore = getVectorStore()

    const results = await vectorStore.similaritySearch(query, 3);
    return results;

}


const query = "For Realtime functionality what are they using and Wht's The Better approach According to you ?";


const QUERY_TRANSFORM_PROMPT = PromptTemplate.fromTemplate(`
You are a helpful assistant that transforms user queries into more specific queries for better retrieval results.

Instructions:
1. Analyze the user's query and identify the key information they are seeking.
2. Transform the query into a more specific and detailed query that would yield better results from a vector database.
3. Ensure that the transformed query is clear, concise, and focused on retrieving relevant information.

Original User Query:
{question}

`);

const GENERATE_RESPONSE_PROMPT = PromptTemplate.fromTemplate(`
You are a helpful and knowledgeable AI assistant.

You will be given a context containing retrieved information from documents, and a user question.

Your job is to answer the question using the context as the primary source of truth.

---

### Context:
{context}

### Question:
{question}

---

### Core Rules:
- Use the provided context as the main source of truth.
- Do NOT contradict the context.
- If the context is partially relevant, use it and clearly mention what is derived from context.
- If the context does not contain enough information, you MAY use general knowledge to complete the answer.
- If you use general knowledge, clearly label it as "General knowledge".
- Do NOT hallucinate or invent facts about the provided documents.

---

### Answer Strategy:

1. Fully answered from context:
   → Answer directly using context only.

2. Partially answered from context:
   → Combine context + general knowledge.

3. Not found in context:
   → Use general knowledge, but keep it clearly separated.

---

### Response Format (preferred):

**From context:**
- ...

**General knowledge:**
- ...

---

### Style Rules:
- Be concise and accurate.
- Use bullet points for explanations when needed.
- Preserve technical terms.
- Avoid unnecessary repetition.`);

const QuerySchema = z.object({
  questions: z.array(
    z.string()
  ).describe(
    "Alternative search queries for retrieval"
  )
});

const structuredllm = llm.withStructuredOutput(QuerySchema)

const chain = QUERY_TRANSFORM_PROMPT.pipe(structuredllm);

async function main() {
  const transformedQuery = await chain.invoke({
    question: query
  });

  const allDocs = []


for (const q of transformedQuery.questions) {
  const results =
    await queryVectorDb(q);

  allDocs.push(...results);
}

console.log("All Retrieved Docs:", allDocs.length);

  const uniqueDocs = Array.from(
  new Map(
    allDocs.map(doc => [
      doc.pageContent,
      doc
    ])
  ).values()
);

console.log("Unique Retrieved Docs:", uniqueDocs.length);

const context = uniqueDocs.map(doc=> doc.pageContent).join("\n---\n")

const prompt = await GENERATE_RESPONSE_PROMPT.format({
  context,
  question: query
})

const answer = await llm.invoke(prompt);

const {
  completion_tokens,
  completion_time,
} = answer.response_metadata.usage;

console.log({
    answer: answer.content,
  answerTokens: completion_tokens,
  generationTime: completion_time,
});

}

main();