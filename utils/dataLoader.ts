import fs from 'fs';
import path from 'path';

/**
 * Loads a JSON dataset (e.g. golden_qa.json, injection_prompts.json)
 * from the data/ directory.
 */
export function loadJsonData<T>(fileName: string): T {
  const filePath = path.resolve(__dirname, '..', 'data', fileName);
  const raw = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(raw) as T;
}
