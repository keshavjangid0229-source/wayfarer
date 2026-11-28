export async function readJson(request: Request, limit: number): Promise<
  { data: unknown; error?: never } | { error: Response; data?: never }
> {
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return { error: Response.json({ error: "Cross-site requests are not allowed." }, { status: 403 }) };
  }
  if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
    return { error: Response.json({ error: "Send an application/json request." }, { status: 415 }) };
  }
  const tooLarge = () => ({ error: Response.json({ error: "Request body is too large." }, { status: 413 }) });
  if (Number(request.headers.get("content-length")) > limit) return tooLarge();
  const reader = request.body?.getReader();
  if (!reader) return { data: null };
  const decoder = new TextDecoder();
  let size = 0;
  let json = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        void reader.cancel().catch(() => {});
        return tooLarge();
      }
      json += decoder.decode(value, { stream: true });
    }
    return { data: JSON.parse(json + decoder.decode()) };
  } catch {
    return { data: null };
  } finally {
    reader.releaseLock();
  }
}
