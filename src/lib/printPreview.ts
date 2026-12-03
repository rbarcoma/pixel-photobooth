/** afterprint also fires on Cancel. Only the visitor can confirm a completed print. */
export function showPrintPreview(tab:Window,imageUrl:string,onConfirmed:()=>void){
 tab.document.open();
 tab.document.write(`<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1"/><title>Print your Pixel Booth memory</title><style>
 @font-face{font-family:Arcade;src:url('/fonts/arcadeclassic.ttf')}
 *{box-sizing:border-box}body{margin:0;padding:28px;background:#fffaf5;color:#51465b;font:15px/1.6 system-ui,sans-serif;text-align:center}h1,button{font-family:Arcade,monospace;font-weight:400}h1{font-size:26px}p{max-width:560px;margin:12px auto 22px}img{display:block;max-width:100%;max-height:65vh;object-fit:contain;margin:24px auto}nav{display:flex;justify-content:center;gap:12px;flex-wrap:wrap}button{padding:14px 20px;border:2px solid #bd7e99;box-shadow:3px 3px #e9aac1;background:#ffb6cb;color:#51465b;cursor:pointer}button:focus-visible{outline:3px solid #936283;outline-offset:4px}[hidden]{display:none!important}
 @page{size:auto;margin:8mm}@media print{body{padding:0;background:white}header,nav{display:none}img{margin:0;max-height:94vh;max-width:100%}}
 </style></head><body><header><h1>A memory worth printing</h1><p>Choose Print to open your printer settings. After printing, select Confirm printed. If you cancel, simply close this preview.</p></header><img alt="Your ready-to-print photo layout"/><nav><button id="print">Print</button><button id="confirm" hidden>Confirm printed</button><button id="close">Close preview</button></nav></body></html>`);
 tab.document.close();
 const print=tab.document.getElementById('print')!;
 const confirm=tab.document.getElementById('confirm')!;
 let confirmed=false;
 tab.addEventListener('afterprint',()=>{if(!tab.closed)confirm.hidden=false;});
 const openPrint=()=>{if(!tab.closed){tab.focus();tab.print();}};
 print.addEventListener('click',openPrint);
 confirm.addEventListener('click',()=>{if(confirmed||confirm.hidden)return;confirmed=true;onConfirmed();tab.close();});
 tab.document.getElementById('close')!.addEventListener('click',()=>tab.close());
 const image=tab.document.querySelector('img')!;
 image.onload=openPrint;
 image.src=imageUrl;
}
