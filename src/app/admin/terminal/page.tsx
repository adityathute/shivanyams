import type { Metadata } from "next";
import LiveTerminal from "../live/LiveTerminal";

export const metadata: Metadata = { title: "Live Traffic Terminal", robots: { index: false, follow: false } };
export default function Page(){ return <LiveTerminal/>; }
