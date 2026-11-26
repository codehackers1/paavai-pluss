import { headers } from "next/headers";

export interface RequestMeta {
  ip: string | null;
  userAgent: string | null;
}

function extract(headersLike: Headers): RequestMeta {
  const forwarded = headersLike.get("x-forwarded-for");
  const ip = forwarded
    ? forwarded.split(",")[0].trim()
    : (headersLike.get("x-real-ip") ?? null);
  return { ip, userAgent: headersLike.get("user-agent") };
}

/** Request metadata for server components and server actions. */
export async function getRequestMeta(): Promise<RequestMeta> {
  const headerList = await headers();
  return extract(headerList);
}

/** Request metadata for route handlers. */
export function getRequestMetaFrom(request: Request): RequestMeta {
  return extract(request.headers);
}
