import { RequestError } from '../pricing/estimate.ts';

const bodyLimit = 16_384;

export async function readJson(request: Request): Promise<unknown> {
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new RequestError('Send an application/json body.', 415);
  }
  if (!request.body) throw new RequestError('Send a JSON body.', 400);

  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0;
  let json = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > bodyLimit) {
        await reader.cancel();
        throw new RequestError('Request body is too large.', 413);
      }
      json += decoder.decode(value, { stream: true });
    }
    return JSON.parse(json + decoder.decode()) as unknown;
  } catch (error) {
    if (error instanceof RequestError) throw error;
    throw new RequestError('Malformed JSON body.', 400);
  } finally {
    reader.releaseLock();
  }
}

export function errorResponse(error: unknown) {
  if (error instanceof RequestError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  return Response.json({ error: 'The request could not be completed. Please try again.' }, { status: 500 });
}
