import { NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';

export async function middleware(request) {
  const { pathname } = request.nextUrl;

  // Protect dashboard route - require authentication
  if (pathname.startsWith('/dashboard')) {
    const token = await getToken({ 
      req: request, 
      secret: process.env.NEXTAUTH_SECRET 
    });

    console.log("Middleware - pathname:", pathname);
    console.log("Middleware - token:", token ? "exists" : "null");
    console.log("Middleware - token.role:", token?.role);

    // Not authenticated - redirect to login
    if (!token) {
      const url = new URL('/login', request.url);
      url.searchParams.set('callbackUrl', pathname);
      return NextResponse.redirect(url);
    }

    // Check if user is admin for dashboard route
    if (pathname === '/dashboard' || pathname.startsWith('/dashboard/')) {
      if (token.role !== 'admin') {
        console.log("Middleware - Access denied. User role:", token.role, "Required: admin");
        // Non-admin users trying to access admin dashboard - redirect to get-started
        const url = new URL('/get-started', request.url);
        return NextResponse.redirect(url);
      }
      console.log("Middleware - Access granted for admin");
    }
  }

  // Protect log-atd route - require student authentication
  if (pathname.startsWith('/log-atd')) {
    const token = await getToken({ 
      req: request, 
      secret: process.env.NEXTAUTH_SECRET 
    });

    console.log("Middleware - log-atd pathname:", pathname);
    console.log("Middleware - token:", token ? "exists" : "null");
    console.log("Middleware - token.role:", token?.role);

    // Not authenticated - redirect to login
    if (!token) {
      const url = new URL('/login', request.url);
      url.searchParams.set('callbackUrl', pathname);
      return NextResponse.redirect(url);
    }

    // Only students can access log-atd route
    if (token.role !== 'student') {
      console.log("Middleware - Access denied. User role:", token.role, "Required: student");
      const url = new URL('/dashboard', request.url);
      return NextResponse.redirect(url);
    }
    console.log("Middleware - Access granted for student");
  }

  // Protect admin API routes
  if (pathname.startsWith('/api/admin')) {
    const token = await getToken({ 
      req: request, 
      secret: process.env.NEXTAUTH_SECRET 
    });

    if (!token || token.role !== 'admin') {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required' },
        { status: 403 }
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/api/admin/:path*', '/log-atd/:path*']
};
