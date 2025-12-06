"use client"
import LogAttendance from "@/components/LogAttendance";
import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function LogAttendancePage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") {
      toast.error("Please login to access attendance logging");
      router.push("/login");
    } else if (status === "authenticated" && session?.user?.role !== 'student') {
      toast.error("Only students can log attendance");
      setTimeout(() => router.push("/dashboard"), 1500);
    }
  }, [status, session, router]);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-gray-900 via-black to-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-cyan-500 mx-auto mb-4"></div>
          <p className="text-white text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  if (status === "unauthenticated" || session?.user?.role !== 'student') {
    return null;
  }

  return (
    <>
      <ToastContainer position="top-right" theme="dark" />
      <LogAttendance />
    </>
  );
}