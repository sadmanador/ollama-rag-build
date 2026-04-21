import express from 'express';
import cors from 'cors';
import { OllamaEmbeddings } from '@langchain/ollama';
// @ts-ignore
import { MemoryVectorStore } from '@langchain/classic/vectorstores/memory';
import { Ollama } from '@langchain/ollama';
import { PromptTemplate } from '@langchain/core/prompts';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { RunnablePassthrough, RunnableSequence } from '@langchain/core/runnables';
import fs from 'fs-extra';
import path from 'path';

const app = express();
const port = 3001;

app.use(cors());
app.use(express.json());

const KNOWLEDGE_FILE = path.join(process.cwd(), 'knowledge', 'docs.txt');
const MODEL_NAME = 'qwen3.5:0.8b';
const EMBEDDING_MODEL = 'nomic-embed-text';

async function setupRAG() {
    if (!await fs.pathExists(KNOWLEDGE_FILE)) {
        throw new Error(`Knowledge file not found at ${KNOWLEDGE_FILE}`);
    }

    const text = await fs.readFile(KNOWLEDGE_FILE, 'utf-8');
    
    const embeddings = new OllamaEmbeddings({
        model: "nomic-embed-text",
        baseUrl: 'http://localhost:11434',
    });

    const vectorStore = await MemoryVectorStore.fromTexts(
        [text],
        [{ source: 'docs.txt' }],
        embeddings
    );

    const model = new Ollama({
        model: MODEL_NAME,
        baseUrl: 'http://localhost:11434',
        temperature: 0,
    });

    const template = `You are a Soccer expert bot. Use the following pieces of retrieved context to answer the question. 
If the question is NOT related to Soccer, or if you don't know the answer based on the context, strictly answer: "I dont know anyone except Soccer."
Do not attempt to answer questions about other sports like American Football, Basketball, or general topics.

Context: {context}

Question: {question}

Answer:`;

    const prompt = PromptTemplate.fromTemplate(template);

    const retriever = vectorStore.asRetriever();

    const chain = RunnableSequence.from([
        {
            context: retriever.pipe((docs: any[]) => docs.map((d: any) => d.pageContent).join('\n')),
            question: new RunnablePassthrough(),
        },
        prompt,
        model,
        new StringOutputParser(),
    ]);

    return chain;
}

let chain: any;

app.post('/api/chat', async (req, res) => {
    try {
        const { message } = req.body;
        if (!chain) {
            chain = await setupRAG();
        }

        const response = await chain.invoke(message);
        res.json({ response });
    } catch (error: any) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
});

app.listen(port, () => {
    console.log(`Soccer RAG Server running at http://localhost:${port}`);
});
