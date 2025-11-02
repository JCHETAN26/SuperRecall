import { NextRequest, NextResponse } from 'next/server';
import { supermemoryApi } from '@/lib/supermemory';

export async function POST(request: NextRequest) {
  try {
    const { query = '', userId = 'demo-user', topK = 3 } = await request.json();

    // Allow empty queries for "get all" functionality
    const searchQuery = query || '*'; // Use wildcard for empty queries
    
    const result = await supermemoryApi.recallMemory(searchQuery, userId, topK);

    return NextResponse.json({
      success: true,
      data: result,
      query,
    });
  } catch (error) {
    console.error('Memory recall error:', error);
    return NextResponse.json(
      { error: 'Failed to recall memories' },
      { status: 500 }
    );
  }
}