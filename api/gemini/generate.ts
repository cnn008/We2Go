import { GoogleGenAI, Modality } from '@google/genai';

export const config = {
  maxDuration: 60,
};

export default async function handler(req: any, res: any) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end('');
    return;
  }

  if (!apiKey) {
    res.statusCode = 401;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'GEMINI_API_KEY is missing' }));
    return;
  }

  try {
    const body = req.body || {};
    const ai = new GoogleGenAI({ apiKey });

    const type = body.type;
    let contents = body.contents;
    let config = body.config || {};

    if (type === 'image') {
      contents = { parts: [{ text: body.text }] };
      config = { responseModalities: [Modality.IMAGE] };
    }

    if (body.stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      try {
        console.log(`[Gemini Stream] Starting stream for model: ${body.model}`);
        const result = await ai.models.generateContentStream({
          model: body.model,
          contents,
          config,
        });

        let stream = result.stream;
        // If result itself is async iterable, use it
        if (!stream && result && typeof result[Symbol.asyncIterator] === 'function') {
            stream = result as any;
        }

        if (!stream) {
             console.error('[Gemini Stream] No stream found in result.');
             throw new Error('No stream found in response from Gemini API');
        }

        for await (const chunk of stream) {
            let chunkText = '';
            try {
                if (typeof chunk.text === 'function') {
                    chunkText = chunk.text();
                } else if (typeof chunk.text === 'string') {
                    chunkText = chunk.text;
                } else if (chunk.candidates?.[0]?.content?.parts?.[0]?.text) {
                    chunkText = chunk.candidates[0].content.parts[0].text;
                }
            } catch (e) {
                // Ignore chunk specific extraction errors
            }
            
            if (chunkText) {
                res.write(`data: ${JSON.stringify({ text: chunkText })}\n\n`);
            }
        }
        res.write('data: [DONE]\n\n');
        res.end();
        console.log(`[Gemini Stream] Completed successfully`);
      } catch (err: any) {
        const errorMsg = err?.message || 'Stream Error';
        console.error(`[Gemini Stream] Error:`, err);
        res.write(`data: ${JSON.stringify({ error: errorMsg })}\n\n`);
        res.end();
      }
      return;
    }

    // Non-streaming
    const result = await ai.models.generateContent({
      model: body.model,
      contents,
      config,
    });

    const text = result.text || null;
    const part = result.candidates?.[0]?.content?.parts?.find((p: any) => p.inlineData);
    const image = part?.inlineData?.data ? part.inlineData.data : null;
    const groundingChunks =
      result.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((chunk: any) => ({
        web: chunk.web,
        maps: chunk.maps,
      })) || [];

    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ text, image, groundingChunks }));

  } catch (err: any) {
    console.error('Gemini API Error:', err);
    const statusCode = err?.error?.code || 500;
    const payload = err?.error || { message: err?.message || 'Internal Error' };
    res.statusCode = typeof statusCode === 'number' ? statusCode : 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: payload }));
  }
}
