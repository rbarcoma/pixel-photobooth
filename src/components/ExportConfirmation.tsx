import {useEffect,useId,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {Check,Download,Heart,Printer,Refresh,Share,X} from 'reicon-react';

export interface ExportResult {
 kind:'png'|'gif'|'print'|'share'|'gallery';
 preview:Blob|string;
}
const messages={
 png:{label:'PNG PHOTO',title:'A little memory to keep',text:'Your PNG download has started. Look in your downloads for your finished photo.',icon:Download},
 gif:{label:'ANIMATED GIF',title:'Your moments, on repeat',text:'Your GIF download has started. Look in your downloads to relive those little moments.',icon:Download},
 print:{label:'PRINT CONFIRMED',title:'Made for the memory wall',text:'Your print is confirmed. A little moment, ready for a place of its own.',icon:Printer},
 share:{label:'SHARING COMPLETE',title:'Good moments travel',text:'Your sharing action is complete. Thanks for passing the happy vibes along.',icon:Share},
 gallery:{label:'SHARED TO GALLERY',title:'Your moment belongs here',text:'Your creation has been saved to the shared gallery. A new memory for everyone to enjoy.',icon:Heart},
};

export default function ExportConfirmation({result,onClose,onRestart}:{result:ExportResult;onClose:()=>void;onRestart:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);const titleId=useId();const descriptionId=useId();
 const [preview,setPreview]=useState(typeof result.preview==='string'?result.preview:'');
 const message=messages[result.kind];const Icon=message.icon;
 const downloaded=result.kind==='png'||result.kind==='gif';
 useEffect(()=>{
  const element=dialog.current!;element.showModal();
  element.querySelector<HTMLButtonElement>('[data-confirmation-primary]')?.focus({preventScroll:true});
  return()=>element.close();
 },[]);
 useEffect(()=>{
  if(typeof result.preview==='string'){setPreview(result.preview);return;}
  const url=URL.createObjectURL(result.preview);setPreview(url);
  return()=>URL.revokeObjectURL(url);
 },[result.preview]);
 return <dialog ref={dialog} className="export-confirmation" aria-labelledby={titleId} aria-describedby={descriptionId} onCancel={onClose} onClick={event=>{if(event.target===event.currentTarget)onClose();}}>
  <div className="export-confirmation-content">
   <button type="button" className="export-confirmation-close" aria-label="Close confirmation" onClick={onClose}><X size={18}/></button>
   <div className="export-confirmation-check" aria-hidden="true"><Check size={28}/></div>
   <span className="export-confirmation-label">{message.label}</span>
   <h2 id={titleId}>{message.title}</h2>
   <p id={descriptionId}>{message.text}</p>
   <div className="export-confirmation-memory">
    {preview&&<img src={preview} alt="Your finished Pixel Booth memory"/>}
    <span><Icon size={15} aria-hidden="true"/> MADE WITH PIXBOOTH</span>
   </div>
   <div className="export-confirmation-actions">
    {downloaded&&<button type="button" className="btn btn-primary" data-confirmation-primary onClick={onRestart}><Refresh size={17} aria-hidden="true"/> Start new session</button>}
    {result.kind==='gallery'&&<Link to="/gallery" className="btn btn-primary" onClick={onClose}>View gallery</Link>}
    <button type="button" className={'btn '+(downloaded||result.kind==='gallery'?'btn-outline':'btn-primary')} data-confirmation-primary={downloaded?undefined:true} onClick={onClose}>Keep decorating</button>
   </div>
   <small>A little moment, forever yours.</small>
  </div>
 </dialog>;
}
