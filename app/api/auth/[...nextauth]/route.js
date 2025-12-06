import NextAuth from "next-auth";
import GitHubProvider from "next-auth/providers/github";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";

import connectDB from "@/db/connectDB.mjs";
import User from "@/models/user";

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Please enter email and password");
        }

        await connectDB();

        // Find user and include password field
        const user = await User.findOne({ email: credentials.email }).select('+password');

        if (!user || !user.password) {
          throw new Error("Invalid email or password");
        }

        // Check if password matches
        const isPasswordCorrect = await user.comparePassword(credentials.password);

        if (!isPasswordCorrect) {
          throw new Error("Invalid email or password");
        }

        return {
          id: user._id.toString(),
          email: user.email,
          name: user.name,
          image: user.image,
          role: user.role,
        };
      }
    }),
    GitHubProvider({
      clientId: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
    }),
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  session: { strategy: "jwt" },
  secret: process.env.NEXTAUTH_SECRET,

  callbacks: {
    async signIn({ user, account, profile }) {
      // Skip for credentials provider as it's already handled
      if (account?.provider === "credentials") {
        return true;
      }

      await connectDB();

      try {
        // Check if user exists or create new one for OAuth providers
        let dbUser = await User.findOne({ email: user.email });
        
        if (!dbUser) {
          dbUser = await User.create({
            email: user.email,
            name: user.name,
            image: user.image,
            provider: account.provider,
          });
        }

        return true;
      } catch (error) {
        console.error("Error during sign in:", error);
        return false;
      }
    },

    async jwt({ token, user, account }) {
      // Add role to token on sign in
      if (user) {
        token.role = user.role;
        token.id = user.id;
        console.log("JWT callback - user role:", user.role);
      }
      
      // For OAuth providers, fetch role from database if not present
      if (account && !token.role && token.email) {
        await connectDB();
        const dbUser = await User.findOne({ email: token.email });
        if (dbUser) {
          token.role = dbUser.role;
          token.id = dbUser._id.toString();
          console.log("JWT callback - fetched role from DB:", dbUser.role);
        }
      }
      
      console.log("JWT callback - final token role:", token.role);
      return token;
    },

    async session({ session, token }) {
      // Add role and id to session from token
      if (token) {
        session.user.role = token.role;
        session.user.id = token.id;
        console.log("Session callback - token role:", token.role);
      }
      
      // Fallback: fetch from database if not in token
      if (session?.user?.email && !session.user.role) {
        console.log("Fetching role from database for:", session.user.email);
        await connectDB();
        const dbUser = await User.findOne({ email: session.user.email });
        if (dbUser) {
          session.user.id = dbUser._id.toString();
          session.user.role = dbUser.role;
          console.log("Database role:", dbUser.role);
        }
      }
      console.log("Final session user role:", session.user.role);
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
