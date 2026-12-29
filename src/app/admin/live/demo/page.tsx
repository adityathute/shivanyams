import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LiveTerminal from "../LiveTerminal";

export const metadata: Metadata = { title: "Local Traffic Simulation", robots: { index: false, follow: false } };
export default function Page(){
 if(process.env.NODE_ENV!=="development")notFound();
 return <LiveTerminal demo/>;
}
