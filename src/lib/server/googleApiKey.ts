/** Server-only Gemini / Google AI Studio key (never expose to the client). */
export function getGoogleServerApiKey(): string | undefined {
  const primary = process.env.GOOGLE_API_KEY?.trim();
  if (primary) return primary;
  const sdkAlias = process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim();
  return sdkAlias || undefined;
}