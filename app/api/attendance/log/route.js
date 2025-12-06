import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import connectDB from "@/db/connectDB.mjs";
import Attendance from "@/models/attendance";
import User from "@/models/user";

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json(
        { error: "Unauthorized - Please login" },
        { status: 401 }
      );
    }

    // Only students can log attendance
    if (session.user.role !== 'student') {
      return NextResponse.json(
        { error: "Only students can log attendance" },
        { status: 403 }
      );
    }

    const { userId, verificationImage, confidence } = await request.json();

    if (!userId || userId !== session.user.id) {
      return NextResponse.json(
        { error: "Invalid user ID" },
        { status: 400 }
      );
    }

    await connectDB();

    // Verify user exists
    const user = await User.findById(userId);
    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    // Check if already logged today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const existingLog = await Attendance.findOne({
      userId: userId,
      date: {
        $gte: today,
        $lt: tomorrow,
      },
    });

    if (existingLog) {
      return NextResponse.json(
        { error: "Attendance already logged today" },
        { status: 400 }
      );
    }

    // Determine status based on time (example: late if after 9 AM)
    const currentHour = new Date().getHours();
    const status = currentHour > 9 ? 'late' : 'present';

    // Create attendance log
    const attendance = await Attendance.create({
      userId,
      date: new Date(),
      verificationImage,
      confidence,
      status,
    });

    return NextResponse.json({
      success: true,
      message: "Attendance logged successfully",
      data: attendance,
    });
  } catch (error) {
    console.error("Log attendance error:", error);
    
    // Handle duplicate key error
    if (error.code === 11000) {
      return NextResponse.json(
        { error: "Attendance already logged today" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Failed to log attendance" },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json(
        { error: "Unauthorized - Please login" },
        { status: 401 }
      );
    }

    await connectDB();

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId') || session.user.id;
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    // Build query
    const query = { userId };

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const logs = await Attendance.find(query)
      .sort({ date: -1 })
      .populate('userId', 'name email')
      .limit(100);

    return NextResponse.json({
      success: true,
      count: logs.length,
      data: logs,
    });
  } catch (error) {
    console.error("Get attendance error:", error);
    return NextResponse.json(
      { error: "Failed to retrieve attendance" },
      { status: 500 }
    );
  }
}
