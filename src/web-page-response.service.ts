export class WebPageResponse {
  // A constructed Response has an empty url, so the final address after redirects is carried over
  static from(source: Response, body: BodyInit): Response {
    const { status, statusText, headers, url } = source;

    return Object.defineProperty(new Response(body, { status, statusText, headers }), "url", { value: url });
  }
}
