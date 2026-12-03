import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {Heart,Star} from 'reicon-react';
import type {FeedbackRecord} from '../lib/types';

function Note({item,onLike}:{item:FeedbackRecord;onLike:(id:string)=>void}){return <div className="review-note"><div className="note-stars" role="img" aria-label={`${item.rating} out of 5 stars`}>{[1,2,3,4,5].map(value=><Star key={value} size={17} weight={value<=item.rating?'Filled':'Outline'} className={value>item.rating?'star-empty':undefined} aria-hidden="true"/>)}</div><p title={item.message}>“{item.message}”</p><div className="note-bottom"><div className="note-avatar">{item.name.charAt(0).toUpperCase()}</div><strong>{item.name}</strong><button onClick={()=>onLike(item.id)} disabled={item.liked||item.moderationStatus==='pending'} title={item.moderationStatus==='pending'?'Awaiting moderation':item.liked?'Already liked':'Like this comment'}><Heart size={16}/> {item.likes}</button></div><span className="note-tape" aria-hidden="true"/></div>}

export function FeedbackNotes({reviews,onLike}:{reviews:FeedbackRecord[];onLike:(id:string)=>void}){
 const viewportRef=useRef<HTMLDivElement>(null);
 const trackRef=useRef<HTMLDivElement>(null);
 const [travel,setTravel]=useState(0);
 const [manual,setManual]=useState(false);
 useEffect(()=>{
  const viewport=viewportRef.current,track=trackRef.current;
  if(!viewport||!track)return;
  const measure=()=>setTravel(Math.max(0,track.scrollWidth-viewport.clientWidth));
  measure();
  const observer=new ResizeObserver(measure);
  observer.observe(viewport);observer.observe(track);
  return()=>observer.disconnect();
 },[]);
 const style={'--notes-travel':`${travel}px`,animationDuration:`${Math.max(12,travel/28)}s`} as CSSProperties;
 return <>
  <div ref={viewportRef} className="marquee-view" role="region" aria-label="Community feedback" tabIndex={0}
   onFocusCapture={()=>setManual(true)} onPointerDown={event=>{if(event.pointerType!=='mouse')setManual(true)}}>
   <div ref={trackRef} className={`marquee-track${travel>0&&!manual?' is-scrolling':''}`} style={style}>
    {reviews.map(item=><Note key={item.id} item={item} onLike={onLike}/>)}
   </div>
  </div>
  {travel>0&&<div className="marquee-controls"><p className="marquee-caption">{manual?'SCROLL OR SWIPE TO READ THE NOTES':'HOVER OVER THE NOTES TO PAUSE THE SCROLL'}</p>
   <button type="button" className="marquee-toggle" onClick={()=>{if(manual&&viewportRef.current)viewportRef.current.scrollLeft=0;setManual(value=>!value)}}>{manual?'Resume auto-scroll':'Pause auto-scroll'}</button>
  </div>}
 </>;
}
