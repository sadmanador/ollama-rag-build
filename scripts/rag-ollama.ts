import * as fs from "fs-extra";
import { Ollama, OllamaEmbeddings } from "@langchain/ollama";
// @ts-ignore
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { RunnablePassthrough, RunnableSequence } from "@langchain/core/runnables";
import chalk from "chalk";

async function main() {
    console.log(chalk.blue("🚀 Starting Ollama (Phi) RAG script..."));

    // 1. Load Documents
    console.log(chalk.yellow("Loading documents..."));
    const dataPath = "sample_data.txt";
    if (!await fs.pathExists(dataPath)) {
        console.error(chalk.red(`Error: ${dataPath} not found.`));
        process.exit(1);
    }
    const text = await fs.readFile(dataPath, "utf-8");

    // 2. Split Documents
    console.log(chalk.yellow("Splitting documents..."));
    const textSplitter = new RecursiveCharacterTextSplitter({
        chunkSize: 500,
        chunkOverlap: 50,
    });
    const docs = await textSplitter.createDocuments([text]);

    // 3. Create Embeddings and Vector Store
    // Using 'phi' for embeddings as well for simplicity, though 'nomic-embed-text' is better if available.
    console.log(chalk.yellow("Creating embeddings and vector store (Memory + Ollama)..."));
    const embeddings = new OllamaEmbeddings({
        model: "nomic-embed-text",
    });
    
    let vectorStore;
    try {
        vectorStore = await MemoryVectorStore.fromDocuments(docs, embeddings);
    } catch (error) {
        console.error(chalk.red("Error creating embeddings. Ensure Ollama is running and 'phi' model is pulled."));
        console.error(error);
        process.exit(1);
    }
    const retriever = vectorStore.asRetriever();

    // 4. Initialize Ollama LLM (Phi)
    console.log(chalk.yellow("Initializing Ollama LLM (Phi)..."));
    const llm = new Ollama({
        model: "phi",
    });

    // 5. Create RAG Chain
    const prompt = ChatPromptTemplate.fromTemplate(`
Answer the question based only on the following context:
{context}

Question: {question}

Answer:`);

    const chain = RunnableSequence.from([
        {
            context: retriever.pipe((docs: any[]) => docs.map((doc: any) => doc.pageContent).join("\n\n")),
            question: new RunnablePassthrough(),
        },
        prompt,
        llm,
        new StringOutputParser(),
    ]);

    // 6. Ask a Question
    const query = "What is the 'phi' model?";
    console.log(chalk.cyan(`\nQuestion: ${query}`));

    try {
        const response = await chain.invoke(query);
        console.log(chalk.green(`\nAnswer:\n${response}`));
    } catch (error) {
        console.error(chalk.red("Error invoking chain:"), error);
        console.log(chalk.gray("Note: Ensure Ollama is running (`ollama serve`)."));
    }
}

main().catch(err => {
    console.error(chalk.red("Fatal error:"), err);
});
