"use client";
import Link from "next/link";
import { ArrowLeftIcon } from "shivanya-ui";
import { SeoCorrectionQueue } from "../../../../components/admin/SeoCorrectionQueue";
import "../../../../styles/legacy/app/admin/admin.css";

export default function Page(){
  return <main className="admin-page"><div className="admin-shell seo-dashboard-layout">
    <header className="admin-topbar">
      <div><span className="admin-eyebrow">SHIVANYAMS SEO MANAGEMENT</span><h1>My SEO Corrections</h1><p>Track your SEO-only submissions and review their status.</p></div>
      <div className="admin-top-actions seo-review-header-actions"><Link className="admin-secondary-button" href="/staff/seo"><ArrowLeftIcon size={16}/><span>Back to SEO</span></Link><Link className="admin-secondary-button" href="/staff">Manage Site</Link></div>
    </header>
    <SeoCorrectionQueue admin={false}/>
  </div></main>;
}
