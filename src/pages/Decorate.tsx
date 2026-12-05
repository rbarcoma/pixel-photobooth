import {useCallback,useEffect,useRef,useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {ArrowLeft,ArrowRight,Check,CheckCircle,Download,UserCircle,Instagram,MessageCircle,Share,Trash2,X} from 'reicon-react';
import {Download as ExportDownload,Heart as ExportHeart,Printer as ExportPrinter,Share2 as ExportShare,RotateCcw,SlidersHorizontal,Sticker,Type,Palette,Image,type LucideIcon} from 'lucide-react';
import {assets} from '../generated/assets';
import StickerPicker from '../components/StickerPicker';
import StickerCanvas from '../components/StickerCanvas';
import {Modal,Notice} from '../components/Shell';
import {useBooth} from '../context/BoothContext';
import {canvasPng,downloadBlob,makeFileName,renderComposition} from '../lib/compositor';
import {makeSessionGif} from '../lib/gif';
import ExportConfirmation, {type ExportResult} from '../components/ExportConfirmation';
import {isActionCancelled,requiresShareConfirmation,shareImage} from '../lib/exportFeedback';
import {showPrintPreview} from '../lib/printPreview';
import {galleryApi} from '../lib/api';
import {DEFAULT_CAPTION,filters,frameColors,getLayoutInfo,type GalleryRecord,type StickerOverlay} from '../lib/types';

type Tool='filters'|'stickers'|'text'|'colors'|'memes';
const tools:{id:Tool;label:string;icon:LucideIcon}[]=[{id:'filters',label:'Filters',icon:SlidersHorizontal},{id:'stickers',label:'Stickers',icon:Sticker},{id:'text',label:'Text',icon:Type},{id:'colors',label:'Frame color',icon:Palette},{id:'memes',label:'Memes',icon:Image}];
const swatchNames=['Blush pink','Vanilla cream','Soft lilac','Mint','Sky blue','Warm white','Midnight','Snow','Peach','Sea glass'];
export default function Decorate(){
 const navigate=useNavigate();const {draft,update,restartSession}=useBooth();const canvasRef=useRef<HTMLCanvasElement>(null);
 const [tool,setTool]=useState<Tool>('filters');const [selected,setSelected]=useState<string|null>(null);
 const [busy,setBusy]=useState('');const [notice,setNotice]=useState('');
 const [noticeType,setNoticeType]=useState<'info'|'error'>('info');
 const [result,setResult]=useState<ExportResult|null>(null);
 const [shareFile,setShareFile]=useState<File|null>(null);const [shareError,setShareError]=useState('');
 const [manualShare,setManualShare]=useState(false);
 const [saveOpen,setSaveOpen]=useState(false);const [galleryTitle,setGalleryTitle]=useState('my little moments');
 const [saved,setSaved]=useState<GalleryRecord|null>(null);const [shareOpen,setShareOpen]=useState(false);
 const [memeCategory,setMemeCategory]=useState<'all'|'animal'|'animation'|'people'>('all');const [memeSlot,setMemeSlot]=useState(0);
 const total=getLayoutInfo(draft.layout).count;const ready=draft.shots.length===total&&draft.shots.every(Boolean);
 useEffect(()=>{if(!ready)navigate('/booth',{replace:true});},[ready,navigate]);
 useEffect(()=>{let valid=true;const temporary=document.createElement('canvas');
  void renderComposition(temporary,draft).then(()=>{
   if(!valid||!canvasRef.current)return;
   const target=canvasRef.current;target.width=temporary.width;target.height=temporary.height;
   target.getContext('2d')?.drawImage(temporary,0,0);
  }).catch(()=>setNotice('Some images could not be displayed.'));
  return()=>{valid=false};
 },[draft]);
 const getFinalCanvas=useCallback(async()=>{const c=document.createElement('canvas');await document.fonts.ready;await renderComposition(c,draft);return c;},[draft]);
 useEffect(()=>{
  if(!shareOpen)return;
  let active=true;setShareFile(null);setShareError('');setManualShare(false);
  void getFinalCanvas().then(canvasPng).then(blob=>{
   if(active)setShareFile(new File([blob],makeFileName(),{type:'image/png'}));
  }).catch(()=>{if(active)setShareError('Your photo could not be prepared. Close this window and try again.');});
  return()=>{active=false;};
 },[shareOpen,getFinalCanvas]);
 const finish=(result:ExportResult)=>{setShareOpen(false);setSaveOpen(false);setResult(result);};
 const retakeSession=()=>{if(busy)return;restartSession();navigate('/booth');};
 const perform=async(label:string,fn:()=>Promise<void>)=>{
  if(busy)return;
  setBusy(label);setNotice('');setNoticeType('info');
  try{await fn();}catch(error){if(!isActionCancelled(error)){setNoticeType('error');setNotice(error instanceof Error?error.message:'Something went wrong. Please try again.');}}
  finally{setBusy('');}
 };
 const downloadPng=()=>void perform('PNG',async()=>{
  const blob=await canvasPng(await getFinalCanvas());downloadBlob(blob,makeFileName());finish({kind:'png',preview:blob});
 });
 const downloadGif=()=>void perform('GIF',async()=>{
  const blob=await makeSessionGif(draft);downloadBlob(blob,`pixel-booth-moments-${new Date().toISOString().slice(0,10)}.gif`);finish({kind:'gif',preview:blob});
 });
 const printStrip=()=>{
  const tab=window.open('','_blank');if(!tab){setNoticeType('error');setNotice('Please allow pop-ups so we can open the print preview.');return;}
  tab.document.write('<!doctype html><title>Preparing your print</title><p>Preparing your photo...</p>');tab.document.close();
  void perform('print',async()=>{try{
   const url=(await getFinalCanvas()).toDataURL('image/png');
   if(tab.closed)return;
   showPrintPreview(tab,url,()=>{finish({kind:'print',preview:url});window.focus();});
  }catch(error){tab.close();throw error;}});
 };
 const shareNative=()=>{
  if(!shareFile)return;
  setShareError('');setManualShare(false);
  void perform('share',async()=>{
   const outcome=await shareImage(navigator,shareFile);
   if(outcome==='cancelled')return;
   if(outcome==='unsupported'){setShareError('This browser cannot share image files directly. Download your picture below and attach it to your post.');return;}
   if(requiresShareConfirmation(navigator.platform)){setManualShare(true);return;}
   finish({kind:'share',preview:shareFile});
  });
 };
 const saveGallery=()=>void perform('gallery upload',async()=>{
  const c=await getFinalCanvas();const preview=c.toDataURL('image/png');
  const item=await galleryApi.save({title:galleryTitle,kind:draft.kind,layout:draft.layout,dataUrl:preview});
  setSaved(item);finish({kind:'gallery',preview});
 });
 const addSticker=(src:string)=>{const id=crypto.randomUUID();update(current=>({...current,stickers:[...current.stickers,{id,src,x:.5,y:.45,size:.19,rotation:0}]}));setSelected(id);};
 const selectedSticker=draft.stickers.find(item=>item.id===selected);
 const changeSticker=(id:string,change:Partial<Pick<StickerOverlay,'x'|'y'|'size'|'rotation'>>)=>update(current=>({...current,stickers:current.stickers.map(item=>item.id===id?{...item,...change}:item)}));
 const updateSticker=(field:'size'|'rotation',value:number)=>update(current=>({...current,stickers:current.stickers.map(item=>item.id===selected?{...item,[field]:value}:item)}));
 const removeSelected=()=>{update(current=>({...current,stickers:current.stickers.filter(item=>item.id!==selected)}));setSelected(null);};
 const changeMeme=(src:string)=>update(current=>({...current,memeImages:current.memeImages.map((old,i)=>i===memeSlot?src:old)}));
 const publicShareUrl=saved?`${window.location.origin}/gallery?photo=${encodeURIComponent(saved.id)}`:'';
 const socialLink=(platform:'facebook'|'messenger'|'instagram')=>{
  setManualShare(true);
  if(platform==='facebook'&&saved&&location.hostname!=='localhost'&&location.hostname!=='127.0.0.1')window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(publicShareUrl)}`,'_blank','noopener,noreferrer');
  else if(platform==='messenger')window.open('https://www.messenger.com/','_blank','noopener,noreferrer');
  else if(platform==='instagram')window.open('https://www.instagram.com/','_blank','noopener,noreferrer');
  else window.open('https://www.facebook.com/','_blank','noopener,noreferrer');
  if(!saved||location.hostname==='localhost'||location.hostname==='127.0.0.1')setNotice('For social sharing, download the PNG and attach it to your post. Localhost gallery links cannot be viewed by others.');
 };
 if(!ready)return null;
 return <section className="decorate-page"><div className="container"><div className="studio-topline"><Link to="/booth" onClick={event=>{event.preventDefault();retakeSession();}} aria-disabled={!!busy}><ArrowLeft size={17}/> Retake session</Link><div><span className="step-badge done"><Check size={12} aria-hidden="true"/> CAPTURE</span><span className="step-line"/><span className="step-badge current">02 DECORATE</span><span className="step-line"/><span className="step-badge">03 SAVE</span></div></div><div className="studio-title"><span className="eyebrow">MAKE IT YOURS</span><h1>Your photo, your magic </h1><p>Choose a tool, add some sparkle, and drag stickers directly on your photo.</p></div><div className="edit-workspace"><div className="editor-preview-area"><div className="editor-preview-head"><span><span className="record-dot"/> LIVE PREVIEW</span><span>{getLayoutInfo(draft.layout).label.toUpperCase()} · {draft.kind.toUpperCase()}</span></div><div className="canvas-stage"><StickerCanvas canvasRef={canvasRef} draft={draft} selectedId={selected} onSelect={setSelected} onChange={changeSticker} onDelete={removeSelected}/></div><p className="preview-tip">Tip: Select a sticker to move, edit, rotate, resize or delete it.</p><div className="editor-export"><button onClick={downloadPng} disabled={!!busy} className="btn btn-primary"><ExportDownload size={17}/> Download</button><button onClick={downloadGif} disabled={!!busy} className="btn btn-outline"><ExportDownload size={17}/> GIF</button><button onClick={printStrip} disabled={!!busy} className="btn btn-outline"><ExportPrinter size={17}/> Print</button><button onClick={()=>{setNotice('');setShareOpen(true);}} disabled={!!busy} className="btn btn-outline"><ExportShare size={17}/> Share</button><button onClick={()=>{setNotice('');setSaveOpen(true);}} disabled={!!busy} className="btn btn-dark"><ExportHeart size={17}/> {saved?'Save another':'Share to gallery'}</button></div><div className="editor-session-actions"><button type="button" className="btn btn-outline" disabled={!!busy} onClick={retakeSession}><RotateCcw size={17}/> Retake session</button></div>{busy&&<p className="muted center">Preparing {busy}...</p>}{notice&&<Notice onClose={()=>setNotice('')} type={noticeType}>{notice}{saved&&noticeType!=='error'&&<> <Link to="/gallery" className="notice-link">View gallery <ArrowRight size={14} aria-hidden="true"/></Link></>}</Notice>}</div><aside className="editor-tools"><div className="editor-tabs">{tools.filter(item=>item.id!=='memes'||draft.kind==='meme').map(item=><button title={item.label} key={item.id} className={tool===item.id?'active':''} onClick={()=>setTool(item.id)}><item.icon size={18}/><span>{item.label}</span></button>)}</div><div className="editor-tool-panel">{tool==='filters'&&<><h3 className="editor-panel-title">Photo filters</h3><p className="panel-caption">Find your favorite look.</p><div className="filter-grid">{filters.map(filter=><button key={filter.id} className={'filter-option '+(draft.filter===filter.id?'selected':'')} onClick={()=>update(current=>({...current,filter:filter.id}))}><div className={'filter-sample filter-sample-'+filter.id}><img src={draft.shots[0]!} alt=""/></div><strong>{filter.label}</strong><small>{filter.description}</small></button>)}</div></>}{tool==='stickers'&&<StickerPicker onAdd={addSticker} selectedSrc={selectedSticker?.src}/>}{tool==='text'&&<><h3 className="editor-panel-title">Your words, your way</h3><p className="panel-caption">Customize the caption below your photos. Leave it blank to hide it.</p><label className="form-label" htmlFor="new-text">Add custom text</label><textarea className="field caption-field" id="new-text" rows={2} maxLength={80} value={draft.caption??DEFAULT_CAPTION} onChange={event=>{const caption=event.target.value;update(current=>({...current,caption,showCaption:true}));}} placeholder="say something cute..."/><div className="editor-line"/><label className="toggle-label"><input type="checkbox" checked={draft.showCaption??true} onChange={event=>update(current=>({...current,showCaption:event.target.checked}))}/> <span>Show caption on frame</span></label><div className="editor-line"/><label className="toggle-label"><input type="checkbox" checked={draft.showDate} onChange={event=>update(current=>({...current,showDate:event.target.checked}))}/> <span>Show capture date on frame</span></label></>}{tool==='colors'&&<><h3 className="editor-panel-title">Choose a frame color</h3><p className="panel-caption">Soft pastel or something bold? You decide.</p><div className="color-swatches">{frameColors.map((color,i)=><button aria-label={swatchNames[i]} title={swatchNames[i]} className={draft.frameColor===color?'selected':''} key={color} style={{backgroundColor:color}} onClick={()=>update(current=>({...current,frameColor:color}))}>{draft.frameColor===color&&<Check size={17} color={i===6?'white':'#514359'}/>}</button>)}</div><label className="form-label color-label">Or pick any color <input type="color" aria-label="Custom frame color" value={draft.frameColor} onChange={event=>update(current=>({...current,frameColor:event.target.value}))}/></label></>}{tool==='memes'&&draft.kind==='meme'&&<><h3>Choose your memes</h3><p className="panel-caption">Each row has your photo on the left and a meme on the right.</p><label className="form-label">Change meme in row</label><div className="meme-row-select">{draft.memeImages.map((image,i)=><button key={i} onClick={()=>setMemeSlot(i)} className={memeSlot===i?'selected':''}><img src={image} alt={`Meme ${i+1}`}/><span>{i+1}</span></button>)}</div><div className="meme-categories">{(['all','animal','animation','people'] as const).map(item=><button className={memeCategory===item?'active':''} key={item} onClick={()=>setMemeCategory(item)}>{item}</button>)}</div><div className="meme-library">{assets.memes.filter(item=>memeCategory==='all'||item.category===memeCategory).map(item=><button title={item.name} key={item.id} className={draft.memeImages[memeSlot]===item.src?'selected':''} onClick={()=>changeMeme(item.src)}><img src={item.src} alt={item.name} loading="lazy"/></button>)}</div></>}{selectedSticker&&<div className="selection-settings"><div className="editor-line"/><h3>Selected sticker </h3>{selectedSticker&&<><label className="range-label">Sticker size <span>{Math.round(selectedSticker.size*100)}%</span></label><input type="range" min={.05} max={.48} step={.01} value={selectedSticker.size} onChange={event=>updateSticker('size',Number(event.target.value))}/><label className="range-label">Rotate <span>{selectedSticker.rotation}°</span></label><input type="range" min={-180} max={180} value={selectedSticker.rotation} onChange={event=>updateSticker('rotation',Number(event.target.value))}/></>}<div className="selected-actions"><button onClick={removeSelected} className="btn btn-danger btn-small"><Trash2 size={15}/> Remove</button><button className="btn btn-ghost btn-small" onClick={()=>setSelected(null)}><X size={15}/> Deselect</button></div></div>}</div><div className="editor-panel-footer"><CheckCircle size={16}/> {total} photos ready · You're doing amazing!</div></aside></div></div>{saveOpen&&<Modal title="Save to the gallery?" description="Your finished photo will be uploaded to this Pixel Booth server and visible in the shared gallery. Only save it if everyone pictured is comfortable with that." onClose={()=>{if(!busy)setSaveOpen(false);}}><p className="submission-policy">Before sharing publicly, read our <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy policy</a> and <a href="/terms" target="_blank" rel="noopener noreferrer">Terms of use</a>.</p><label className="form-label" htmlFor="gallery-title">Give your memory a name</label><input className="field" id="gallery-title" value={galleryTitle} maxLength={70} onChange={event=>setGalleryTitle(event.target.value)}/>{notice&&<p className="export-error" role="alert">{notice}</p>}<div className="modal-actions"><button className="btn btn-outline" disabled={!!busy} onClick={()=>setSaveOpen(false)}>Cancel</button><button disabled={!!busy} className="btn btn-primary" onClick={saveGallery}><Check size={17}/> {busy?'Saving...':'Submit & save'}</button></div></Modal>}{shareOpen&&<Modal title="Share the happy vibes" description="Use your device's share sheet to send the photo directly, or download it and attach it to your social post. Instagram and Messenger do not allow automatic browser image posting." onClose={()=>{if(!busy)setShareOpen(false);}}><button className="btn btn-primary btn-wide" disabled={!shareFile||!!busy} onClick={shareNative}><Share size={16}/> {!shareFile&&!shareError?'Preparing photo...':busy==='share'?'Sharing...':'Share photo via device'}</button>{(shareError||notice)&&<p className="export-error" role="alert">{shareError||notice}</p>}<div className="share-platforms"><button disabled={!!busy} onClick={()=>socialLink('facebook')}><UserCircle size={23}/> Facebook</button><button disabled={!!busy} onClick={()=>socialLink('messenger')}><MessageCircle size={23}/> Messenger</button><button disabled={!!busy} onClick={()=>socialLink('instagram')}><Instagram size={23}/> Instagram</button></div>{saved&&<div className="share-url"><label className="form-label">Your gallery link (requires public deployment)</label><div><input className="field" readOnly value={publicShareUrl}/><button className="btn btn-primary btn-small" onClick={()=>void navigator.clipboard.writeText(publicShareUrl)}>Copy</button></div></div>}{manualShare&&shareFile&&<div className="share-confirm-manual"><p>Finished sharing? Confirm below once your photo has been sent or posted. If you canceled, close this window.</p><button className="btn btn-primary btn-wide" disabled={!!busy} onClick={()=>finish({kind:'share',preview:shareFile})}><Check size={16}/> Confirm shared</button></div>}<button className="btn btn-outline btn-wide" disabled={!!busy} onClick={downloadPng}><Download size={16}/> Download the picture</button></Modal>}{result&&<ExportConfirmation result={result} onClose={()=>setResult(null)} onRestart={retakeSession}/>}</section>;
}
