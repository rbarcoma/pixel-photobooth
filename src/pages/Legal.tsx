import {useState} from 'react';
import {Link} from 'react-router-dom';
import {Cookie,FileText,ShieldCheck} from 'reicon-react';
import {PageBanner} from '../components/Shell';
import site from '../config/publicSite.json';
import {policyContent,policyUpdatedLabel,type PolicyPage,type PolicySection} from '../content/legal';
import {resetStorageAcknowledgement} from '../lib/storageNotice';

const pageInfo={
 privacy:{icon:ShieldCheck,eyebrow:'YOUR PHOTOS, YOUR CHOICE',title:'Privacy policy',desc:'What stays on your device, what becomes public, and how to stay in control.',summary:'Your camera and editing stay in your browser. Sharing to the public gallery is always a separate choice.'},
 terms:{icon:FileText,eyebrow:'THE HOUSE RULES',title:'Terms of use',desc:'A few clear rules for making, keeping and sharing your moments.',summary:'Make something you love. Respect the people pictured, use artwork responsibly, and choose carefully before publishing.'},
 cookies:{icon:Cookie,eyebrow:'SMALL STORAGE, CLEAR PURPOSE',title:'Cookie policy',desc:'The essential cookie and browser storage that help the booth work.',summary:'Essential storage for ownership, feedback and this notice. No optional analytics or advertising cookies.'},
};
function LegalArticle({sections}:{sections:PolicySection[]}){
 return <div className="legal-article">{sections.map((section,index)=><section id={section.id} key={section.id}><h2>{index+1}. {section.title}</h2>{section.paragraphs?.map(paragraph=><p key={paragraph}>{paragraph}</p>)}{section.bullets&&<ul>{section.bullets.map(bullet=><li key={bullet}>{bullet}</li>)}</ul>}</section>)}</div>;
}
export default function Legal({page}:{page:PolicyPage}){
 const [noticeReset,setNoticeReset]=useState(false);const config=pageInfo[page];const sections=policyContent[page];
 return <>
  <PageBanner eyebrow={config.eyebrow} title={config.title} description={config.desc}/>
  <div className="container legal-layout">
   <aside className="legal-aside">
    <div className="legal-aside-icon"><config.icon size={32} aria-hidden="true"/></div>
    <strong>The important stuff</strong><p>Clear choices for your photos and your privacy.</p>
    <span>LAST UPDATED<br/><b><time dateTime={site.policyUpdatedAt}>{policyUpdatedLabel}</time></b></span>
    <nav aria-label="Policies"><Link aria-current={page==='privacy'?'page':undefined} className={page==='privacy'?'active':''} to="/privacy">Privacy policy</Link><Link aria-current={page==='terms'?'page':undefined} className={page==='terms'?'active':''} to="/terms">Terms of use</Link><Link aria-current={page==='cookies'?'page':undefined} className={page==='cookies'?'active':''} to="/cookies">Cookie policy</Link></nav>
    <a className="legal-contact-shortcut" href="#contact">Questions or removal requests</a>
   </aside>
   <div className="legal-main">
    <div className="legal-summary"><span className="eyebrow">AT A GLANCE</span><p>{config.summary}</p>{page==='privacy'&&<Link to="/cookies">See the storage we use</Link>}{page==='terms'&&<Link to="/privacy">Read about your privacy</Link>}{page==='cookies'&&<Link to="/privacy">Read the full privacy policy</Link>}</div>
    <details className="legal-outline"><summary>On this page</summary><nav aria-label={`${config.title} sections`}>{sections.map(section=><a key={section.id} href={`#${section.id}`}>{section.title}</a>)}<a href="#contact">Contact and requests</a></nav></details>
    {page==='cookies'&&<div className="legal-storage-table"><table><caption>Current browser storage</caption><thead><tr><th scope="col">Name & type</th><th scope="col">Purpose</th><th scope="col">Duration</th></tr></thead><tbody><tr><th scope="row"><code>pixel-booth-session</code><small>First-party cookie</small></th><td>Browser ownership, gallery deletion, feedback interactions and abuse prevention</td><td>Up to 365 days</td></tr><tr><th scope="row"><code>pixel-booth-cookie-choice</code><small>Local storage</small></th><td>Remember that you acknowledged the storage notice</td><td>Until reset or cleared</td></tr></tbody></table></div>}
    <LegalArticle sections={sections}/>
    {page==='cookies'&&<div className="legal-storage-controls"><h2>Review the storage notice</h2><p>This resets only the acknowledgement. Your photo ownership cookie and public submissions are kept.</p><button type="button" className="btn btn-outline" onClick={()=>{resetStorageAcknowledgement();setNoticeReset(true);}}>Show storage notice again</button>{noticeReset&&<p role="status">The storage notice is available again. Choose “Got it” to acknowledge it.</p>}</div>}
    <section className="legal-contact" id="contact" aria-labelledby="legal-contact-title"><span className="eyebrow">WE’RE HERE TO HELP</span><h2 id="legal-contact-title">Contact & removal requests</h2><p>For privacy questions, support or a photo/feedback removal request, contact {site.operatorName||site.serviceName}{site.country?` (${site.country})`:''}.</p>{site.privacyEmail&&<a className="legal-email" href={`mailto:${site.privacyEmail}`}>{site.privacyEmail}</a>}{site.instagramUrl&&<p>Alternative contact: <a href={site.instagramUrl} target="_blank" rel="noopener noreferrer">@rnzxx1 on Instagram</a></p>}<p>Include the photo link or feedback reference, approximate submission date and what you would like us to do. You can ask about a photo of yourself even if you did not upload it. Please keep personal details out of the public feedback wall.</p>{site.country.toLowerCase()==='philippines'&&<p>You can also contact the <a href="https://privacy.gov.ph/filing-a-complaint/" target="_blank" rel="noopener noreferrer">National Privacy Commission</a> about a privacy concern.</p>}</section>
    <div className="legal-last">These pages work together: <Link to="/privacy">Privacy policy</Link> · <Link to="/terms">Terms of use</Link> · <Link to="/cookies">Cookie policy</Link></div>
   </div>
  </div>
 </>;
}
