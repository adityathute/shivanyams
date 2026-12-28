import Link from "next/link";
import { ClipboardIcon, StocksIcon, WalletIcon, TrendingUpIcon, AnalyticsIcon, EyeIcon } from "shivanya-ui";
import "./command-revenue.css";

const cards = [
  { title:"Daily earnings", icon:ClipboardIcon, main:"Today", money:true, details:[["Yesterday","₹ —"],["Last 7 days","₹ —"]] },
  { title:"Monthly earnings", icon:StocksIcon, main:"This month", money:true, details:[["Last month","₹ —"],["All time","₹ —"]] },
  { title:"Payments", icon:WalletIcon, main:"Current balance", money:true, details:[["Last payment","₹ —"],["Total payments","₹ —"]] },
  { title:"Revenue efficiency", icon:TrendingUpIcon, main:"Page RPM", money:true, details:[["Ad RPM","₹ —"],["CPC","₹ —"]] },
  { title:"Ad performance", icon:AnalyticsIcon, main:"Ad clicks", money:false, details:[["Page CTR","— %"],["Ad CTR","— %"]] },
  { title:"Ad traffic", icon:EyeIcon, main:"Ad impressions", money:false, details:[["Page views","—"],["Coverage","— %"]] },
] as const;

export function CommandRevenue({loading=false}:{loading?:boolean}={}) {
  return <section className={"command-center-card command-revenue"+(loading?" admin-post-skeleton command-skeleton":"")} aria-labelledby="command-revenue-title" aria-busy={loading}>
    <div className="command-center-heading command-revenue-heading">
      <h2 id="command-revenue-title"><WalletIcon size={17}/>Revenue Overview</h2>
      <small>Google AdSense</small>
    </div>
    <div className="command-revenue-grid">
      {cards.map(({title,icon:Icon,main,money,details},index)=><section className="command-revenue-tile" key={title} data-financial={index<3}>
        <h3><Icon size={14}/><span>{title}</span></h3>
        <div className="command-revenue-main"><strong>{loading?<span className="admin-post-placeholder" style={{width:"46%",height:"1em"}}/>:money?"₹ —":"—"}</strong><small>{main}</small></div>
        <dl>{details.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{loading?<span className="admin-post-placeholder" style={{width:24,height:"1em"}}/>:value}</dd></div>)}</dl>
      </section>)}
    </div>
    <div className="command-revenue-foot">
      <small>AdSense · Not connected · Earnings estimated; payments finalized · Ad metrics: this month</small>
      {loading?<span className="command-skeleton-traffic-link">AdSense readiness →</span>:<Link href="/admin/seo/adsense-readiness" prefetch={false}>AdSense readiness →</Link>}
    </div>
  </section>;
}
