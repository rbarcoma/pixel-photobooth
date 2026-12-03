import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {Heart,Star} from 'reicon-react';
import type {FeedbackRecord} from '../lib/types';
import {getFeedbackScroll} from '../lib/feedbackScroll';

function Note({item,onLike,style}:{item:FeedbackRecord;onLike:(id:string)=>void;style?:CSSProperties}){return <div className="review-note" style={style}><div className="note-stars" role="img" aria-label={`${item.rating} out of 5 stars`}>{[1,2,3,4,5].map(value=><Star key={value} size={17} weight={value<=item.rating?'Filled':'Outline'} className={value>item.rating?'star-empty':undefined} aria-hidden="true"/>)}</div><p title={item.message}>“{item.message}”</p><div className="note-bottom"><div className="note-avatar">{item.name.charAt(0).toUpperCase()}</div><strong>{item.name}</strong><button onClick={()=>onLike(item.id)} disabled={item.liked||item.moderationStatus==='pending'} title={item.moderationStatus==='pending'?'Awaiting moderation':item.liked?'Already liked':'Like this comment'}><Heart size={16}/> {item.likes}</button></div><span className="note-tape" aria-hidden="true"/></div>}

export function FeedbackNotes({reviews,onLike}:{reviews:FeedbackRecord[];onLike:(id:string)=>void}){
 const viewportRef=useRef<HTMLDivElement>(null);
 const trackRef=useRef<HTMLDivElement>(null);
 const [size,setSize]=useState({viewport:0,card:0,height:0});
 useEffect(()=>{
  const viewport=viewportRef.current,track=trackRef.current;
  if(!viewport||!track)return;
  const measure=()=>{
   const cards=Array.from(track.children) as HTMLElement[];
   const next={viewport:viewport.clientWidth,card:cards[0]?.offsetWidth??0,height:Math.max(0,...cards.map(card=>card.offsetHeight))};
   setSize(previous=>previous.viewport===next.viewport&&previous.card===next.card&&previous.height===next.height?previous:next);
  };
  measure();
  const observer=new ResizeObserver(measure);
  observer.observe(viewport);
  for(const card of Array.from(track.children))observer.observe(card);
  return()=>observer.disconnect();
 },[reviews.length]);
 const scroll=getFeedbackScroll(size.viewport,size.card,reviews.length);
 const style={height:size.height||undefined,'--notes-start':`${scroll.start}px`,'--notes-end':`${scroll.end}px`,'--notes-duration':`${scroll.duration}s`} as CSSProperties;
 return <>
  <div ref={viewportRef} className="marquee-view" role="region" aria-label="Community feedback">
   <div ref={trackRef} className={`marquee-track${size.card>0?' is-scrolling':''}`} style={style}>
    {reviews.map((item,index)=><Note key={item.id} item={item} onLike={onLike} style={{animationDelay:`${scroll.delay(index)}s`}}/>)}
   </div>
  </div>
  <p className="marquee-caption">HOVER OVER THE NOTES TO PAUSE THE SCROLL</p>
 </>;
}
