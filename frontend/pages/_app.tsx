import type { AppProps } from "next/app";
import { Toaster } from "react-hot-toast";
import "../index.css";
import { UserSessionProvider } from "../lib/session";
import Head from "next/head";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <title>TH Archive</title>
      </Head>
      <UserSessionProvider>
        <Toaster position="bottom-right" />
        <Component {...pageProps} />
      </UserSessionProvider>
    </>
  );
}
