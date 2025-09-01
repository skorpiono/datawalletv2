/**
 * Call the OpenAI embeddings API to compute a vector representation for
 * the given text.  The model can be overridden via the MODEL_EMBED
 * environment variable.  The API key must be provided via
 * OPENAI_API_KEY.
 */
export async function embed(text: string, env: any): Promise<number[]> {
  const apiKey = env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY not set');
  }
  const model = env.MODEL_EMBED || 'text-embedding-3-small';
  const res = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      input: text,
      model,
    }),
  });
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(`Embedding request failed: ${msg}`);
  }
  const data = await res.json();
  const vector: number[] = data.data[0].embedding;
  return vector;
}