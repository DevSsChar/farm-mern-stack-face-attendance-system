import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import connectDB from "@/db/connectDB.mjs";
import Attendance from "@/models/attendance";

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

    // Get today's date (start and end of day)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Check if attendance logged today
    const todayLog = await Attendance.findOne({
      userId: session.user.id,
      date: {
        $gte: today,
        $lt: tomorrow,
      },
    });

    if (todayLog) {
      return NextResponse.json({
        logged: true,
        time: todayLog.createdAt.toLocaleTimeString(),
        data: todayLog,
      });
    }

    return NextResponse.json({
      logged: false,
    });
  } catch (error) {
    console.error("Check attendance error:", error);
    return NextResponse.json(
      { error: "Failed to check attendance" },
      { status: 500 }
    );
  }
}
