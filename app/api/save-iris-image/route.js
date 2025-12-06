import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get('image');

    if (!file) {
      return NextResponse.json({ error: 'No image provided' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Create iris-captures folder if it doesn't exist
    const uploadsDir = join(process.cwd(), 'public', 'iris-captures');
    try {
      await mkdir(uploadsDir, { recursive: true });
    } catch (error) {
      // Directory might already exist
    }

    // Generate filename
    const filename = `iris-capture-${Date.now()}.png`;
    const filepath = join(uploadsDir, filename);

    // Save the file
    await writeFile(filepath, buffer);

    return NextResponse.json({ 
      success: true, 
      filename,
      path: `/iris-captures/${filename}` 
    });
  } catch (error) {
    console.error('Error saving iris image:', error);
    return NextResponse.json({ error: 'Failed to save image' }, { status: 500 });
  }
}
