// Local runs only: load .env.local (if present) into process.env before anything reads it.
// Variables already set in the shell win. On Vercel the platform provides the variables instead.
import fs from "node:fs";
import path from "node:path";

const file = path.join(__dirname, "..", ".env.local");
if (fs.existsSync(file)) process.loadEnvFile(file);
