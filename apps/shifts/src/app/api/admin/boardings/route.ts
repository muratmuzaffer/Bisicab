import { NextResponse } from 'next/server';

/** Eski yol — /panel/admin altına taşındı */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const target = new URL(`/api/panel/admin/boardings${url.search}`, url.origin);
  return NextResponse.redirect(target, 308);
}
