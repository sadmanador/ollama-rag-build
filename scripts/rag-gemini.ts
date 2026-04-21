import * as dotenv from "dotenv";
import * as fs from "fs-extra";
import { ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { MemoryVectorStore } from "langchain/vectorstores/memory";
import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { RunnablePassthrough, RunnableSequence } from "@langchain/core/runnables";
import chalk from "chalk";

// Load environment variables
dotenv.config();

async function main() {
    console.log(chalk.blue("🚀 Starting Gemini RAG script..."));

    // 1. Check API Key
    const apiKey = process.env.GOOGLE_API_KEY;
    if (!apiKey) {
        console.error(chalk.red("Error: GOOGLE_API_KEY not found in .env file."));
        process.exit(1);
    }

    // 2. Load Documents
    console.log(chalk.yellow("Loading documents..."));
    const dataPath = "sample_data.txt";
    if (!await fs.pathExists(dataPath)) {
        console.error(chalk.red(`Error: ${dataPath} not found.`));
        process.exit(1);
    }
    const text = await fs.readFile(dataPath, "utf-8");

    // 3. Split Documents
    console.log(chalk.yellow("Splitting documents..."));
    const textSplitter = new RecursiveCharacterTextSplitter({
        chunkSize: 500,
        chunkOverlap: 50,
    });
    const docs = await textSplitter.createDocuments([text]);

    // 4. Create Embeddings and Vector Store
    console.log(chalk.yellow("Creating embeddings and vector store (Memory)..."));
    const embeddings = new GoogleGenerativeAIEmbeddings({
        apiKey: apiKey,
        modelName: "embedding-001",
    });
    const vectorStore = await MemoryVectorStore.fromDocuments(docs, embeddings);
    const retriever = vectorStore.asRetriever();

    // 5. Initialize Gemini LLM
    console.log(chalk.yellow("Initializing Gemini LLM..."));
    const llm = new ChatGoogleGenerativeAI({
        modelName: "gemini-1.5-flash",
        apiKey: apiKey,
    });

    // 6. Create RAG Chain
    const prompt = ChatPromptTemplate.fromTemplate(`
Answer the question based only on the following context:
{context}

Question: {question}

Answer:`);

    const chain = RunnableSequence.from([
        {
            context: retriever.pipe((docs) => docs.map((doc) => doc.pageContent).join("\n\n")),
            question: new RunnablePassthrough(),
        },
        prompt,
        llm,
        new StringOutputParser(),
    ]);

    // 7. Ask a Question
    const query = "What is RAG and why is it useful?";
    console.log(chalk.cyan(`\nQuestion: ${query}`));

    try {
        const response = await chain.invoke(query);
        console.log(chalk.green(`\nAnswer:\n${response}`));
    } catch (error) {
        console.error(chalk.red("Error invoking chain:"), error);
    }
}

main().catch(err => {
    console.error(chalk.red("Fatal error:"), err);
});
