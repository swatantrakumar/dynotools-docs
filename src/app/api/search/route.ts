import { NextResponse } from 'next/server';
import { source } from '@/lib/source';
import { getServerSession } from '@/lib/session';
import { createFromSource } from 'fumadocs-core/search/server';

const searchHandler = createFromSource(source);

export async function GET(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { error: 'Authentication required.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return searchHandler.GET(request);
}
