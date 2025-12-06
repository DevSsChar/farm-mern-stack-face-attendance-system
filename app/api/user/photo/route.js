import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import connectDB from "@/db/connectDB.mjs";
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

    const { photoData, irisImages } = await request.json();

    if (!photoData) {
      return NextResponse.json(
        { error: "Photo data is required" },
        { status: 400 }
      );
    }

    await connectDB();

    // Update user with registered photo
    const user = await User.findById(session.user.id);
    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    user.registeredPhoto = photoData;
    user.irisImages = irisImages || [];
    user.biometricRegistered = true;
    await user.save();

    return NextResponse.json({
      success: true,
      message: "Photo registered successfully",
    });
  } catch (error) {
    console.error("Save photo error:", error);
    return NextResponse.json(
      { error: "Failed to save photo" },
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

    const user = await User.findById(session.user.id);
    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    if (!user.registeredPhoto) {
      return NextResponse.json(
        { error: "No registered photo found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      photo: user.registeredPhoto,
      biometricRegistered: user.biometricRegistered,
    });
  } catch (error) {
    console.error("Get photo error:", error);
    return NextResponse.json(
      { error: "Failed to retrieve photo" },
      { status: 500 }
    );
  }
}
