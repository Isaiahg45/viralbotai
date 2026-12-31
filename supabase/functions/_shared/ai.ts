import { HttpError } from "./auth.ts";

interface Message {
  role: "system" | "user";
  content: string;
}

/** Sends a prompt to OpenAI and returns the text of the reply. */
export async function askAI(messages: Message[], temperature: number): Promise<string> {
  const key = Deno.env.get("OPENAI_API_KEY");
  if (!key) throw new Error("OPENAI_API_KEY is not configured");

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature,
      max_tokens: 1200,
      response_format: { type: "json_object" },
      // Long input costs money, so cut anything past a sensible length.
      messages: messages.map((m) => ({ ...m, content: m.content.slice(0, 20000) })),
    }),
  });

  if (response.status === 429) throw new HttpError(429, "The AI is busy. Please try again later.");
  if (!response.ok) {
    console.error("OpenAI error:", response.status, await response.text());
    throw new HttpError(502, "The AI request failed. Please try again.");
  }

  const content = (await response.json()).choices?.[0]?.message?.content;
  if (!content) throw new HttpError(502, "The AI returned an empty answer.");
  return content;
}
