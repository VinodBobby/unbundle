import { zodToJsonSchema } from "zod-to-json-schema";
import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { DogProfileSchema, CreateDogProfileSchema } from "../schemas/dogProfile.js";
import { SessionSchema, CreateSessionSchema } from "../schemas/session.js";
import { AnalysisResultSchema, FeedbackSchema } from "../schemas/analysis.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dirname, "../../dist/json-schema");

mkdirSync(outDir, { recursive: true });

const schemas = {
  DogProfile: DogProfileSchema,
  CreateDogProfile: CreateDogProfileSchema,
  Session: SessionSchema,
  CreateSession: CreateSessionSchema,
  AnalysisResult: AnalysisResultSchema,
  Feedback: FeedbackSchema,
};

for (const [name, schema] of Object.entries(schemas)) {
  const jsonSchema = zodToJsonSchema(schema, name);
  writeFileSync(join(outDir, `${name}.json`), JSON.stringify(jsonSchema, null, 2) + "\n");
}

console.log(`Exported ${Object.keys(schemas).length} schemas to ${outDir}`);
