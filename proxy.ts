import { type NextRequest, NextResponse } from "next/server";
import { projects } from "@/lib/data";

const caseIds = new Set(projects.map((p) => p.id));

// notFound() in the page runs after the prerendered shell is sent as a 200,
// so unknown ids go to an unmatched path here to get a real 404
export function proxy(request: NextRequest) {
  const id = request.nextUrl.pathname.split("/")[2];
  if (caseIds.has(id)) return NextResponse.next();
  return NextResponse.rewrite(new URL("/no-such-case", request.url));
}

export const config = { matcher: "/case/:id" };
