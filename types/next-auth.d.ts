import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      kosName?: string | null;
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
    kosName?: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    kosName?: string | null;
  }
}
