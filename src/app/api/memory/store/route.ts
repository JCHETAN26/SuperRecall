import { NextRequest, NextResponse } from 'next/server';
import { supermemoryApi } from '@/lib/supermemory';

export async function POST(request: NextRequest) {
  try {
    const { memory, subject, userId = 'demo-user' } = await request.json();

    if (!memory || !subject) {
      return NextResponse.json(
        { error: 'Memory content and subject are required' },
        { status: 400 }
      );
    }

    const result = await supermemoryApi.ingestMemory(memory, userId, {
      subject,
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      data: result,
      message: `Memory stored in ${subject}!`,
    });
  } catch (error) {
    console.error('Memory storage error:', error);
    return NextResponse.json(
      { error: 'Failed to store memory' },
      { status: 500 }
    );
  }
}