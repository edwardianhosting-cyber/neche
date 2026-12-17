import { useMemo, useState } from 'react';
import { PackageCheck, MapPin, Clock3, Search, Bike, CheckCircle2 } from 'lucide-react';
import type { Order } from '../../../../types/admin';
import { useAuth } from '../../../../lib/AuthContext';
type Props={orders:Order[];changeStatus:(id:string,status:string)=>void;flash:(m:string)=>void;};
export function ReadyOrdersPage({orders,changeStatus,flash}:Props){
 const {user}=useAuth();
 const [query,setQuery]=useState('');
 const [tab,setTab]=useState<'Available'|'Active'>('Available');
  const ready=useMemo(()=>orders.filter(o=>o.fulfilment==='Delivery'&&(tab==='Available'?o.status==='Ready':o.status==='Out for delivery'&&String(o.rider_id||'')===String(user?.id||''))&&(o.id+o.customer+o.outlet+o.items).toLowerCase().includes(query.toLowerCase())),[orders,query,tab,user?.id]);
  const claim=(o:Order)=>{changeStatus(o.id,'Out for delivery');flash(`Order ${o.tracking_code||o.id} marked out for delivery.`);};
  return <div className="page-content dispatch-ready-page">
  <div className="page-actions"><div><span className="eyebrow">DISPATCH · AVAILABLE JOBS</span><h2>Ready for pickup</h2><p>Claim a ready order. Once claimed, it moves out for delivery.</p></div><span className="live-pill"><span>●</span> {orders.filter(o=>o.status==='Ready').length} available</span></div>
  <div className="rider-tabs dispatch-ready-tabs"><button className={tab==='Available'?'active':''} onClick={()=>setTab('Available')}>Available delivery jobs</button><button className={tab==='Active'?'active':''} onClick={()=>setTab('Active')}>Out for delivery (mine)</button></div>
  <div className="searchbox menu-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find an order, customer or outlet..."/></div>
  <div className="dispatch-ready-list">{ready.map(o=><article className="panel dispatch-ready-card" key={o.id}>
   <div className="dispatch-ready-top"><span className="rider-status assigned">{o.status==='Ready'?'READY FOR PICKUP':o.status.toUpperCase()}</span><b>{o.tracking_code||o.id}</b></div>
   <h3>{o.customer}</h3><p>{o.items}</p>{o.notes&&<p><b>Notes:</b> {o.notes}</p>}<div className="dispatch-ready-meta"><span><MapPin size={14}/>{o.address||'University of Ibadan'}</span><span><Clock3 size={14}/>{o.time}</span><span>{o.outlet} · {o.item_count||0} items</span><strong>₦{o.total.toLocaleString('en-NG')}</strong></div>
   {o.status==='Ready'?<button className="primary-btn" onClick={()=>claim(o)}><Bike size={16}/> Claim delivery</button>:null}
  </article>)}
  {ready.length===0&&<div className="panel dispatch-no-ready"><CheckCircle2 size={25}/><b>No orders in this list right now</b><span>Ready jobs appear here after the chef marks an order ready. Claimed jobs move out for delivery.</span></div>}</div>
  </div>;
}
