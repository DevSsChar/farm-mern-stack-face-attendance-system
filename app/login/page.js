"use client"
import LoginComponent from "@/components/ui/login-1";
import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
     const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "authenticated") {
      if (session?.user?.role === 'admin') {
        router.push("/dashboard"); 
      }
      else if (session?.user?.role === 'student') {
        router.push("/get-started"); 
      }
       else {
        router.push("/get-started"); 
      }
    }
  }, [status, session, router]);

  if (status === "authenticated") return null; // prevent flicker

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center px-4 pt-20 pb-12">
      <LoginComponent />
    </div>
  );
}