import type { AppProps } from "next/app";
import { Toaster } from "react-hot-toast";
import "../index.css";
import { UserSessionProvider } from "../lib/session";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <UserSessionProvider>
      <Toaster position="bottom-right" />
      <Component {...pageProps} />
    </UserSessionProvider>
  );
}
