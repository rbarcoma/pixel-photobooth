import {Link} from 'react-router-dom';
import {ArrowRight,ArrowUpRight,Camera,Download,Pointer,Palette,Sticker,Upload} from 'reicon-react';
import {SectionTitle} from '../components/Shell';
import {LayoutPreview} from '../components/LayoutPreview';
import {assets} from '../generated/assets';
import HeroPhotoStrips from '../components/HeroPhotoStrips';

const steps=[{icon:Pointer,title:'Pick your vibe',text:'Choose a classic strip or make faces next to funny memes.'},{icon:Camera,title:'Strike a pose',text:'Smile for the camera, or upload your favorite snapshots.'},{icon:Palette,title:'Make it yours',text:'Add pixel stickers, a fun filter, cute words and frame colors.'},{icon:Download,title:'Keep the magic',text:'Download, print, share or add it to the gallery.'}];
export default function Landing(){return <>
 <section className="hero">
  <div className="container hero-grid">
   <div className="hero-copy">
    <h1>Create Your Own Pixel-Inspired Photo Strips with <span>PIXBOOTH</span>.</h1>
    <p>A pixel-inspired digital photobooth that brings creativity and nostalgia together. Capture photos, explore unique layouts, and personalize your photo strips with custom frames and adorable stickers.</p>
    <div className="hero-buttons">
     <Link to="/layouts" className="btn btn-primary btn-large" style={{ fontFamily: 'var(--pixel)' }}><Camera size={19} /> Start Taking Photos <ArrowRight size={18}/></Link>
     <Link to="/how-it-works" className="btn btn-outline btn-large" style={{ fontFamily: 'var(--pixel)' }}>How It Works <ArrowUpRight size={18}/></Link>
    </div>
    <div className="hero-trust"><span>Free to use. No sign-up required. Made for every moment.</span></div>
   </div>
   <HeroPhotoStrips/>
  </div>
 </section>
 <section className="section-section steps-section container" id="how"><SectionTitle eyebrow="SO SIMPLE, SO CUTE" title="Your booth, your rules" description="Four little steps to a whole lot of happiness."/><div className="step-grid">{steps.map((step,i)=><div key={step.title} className="step-card"><div className="step-icon"><step.icon size={24}/></div><span className="step-number">0{i+1} / 04</span><h3>{step.title}</h3><p>{step.text}</p></div>)}</div></section>
 <section className="section-section layout-section"><div className="container"><SectionTitle eyebrow="CHOOSE YOUR ADVENTURE" title="Pick a photobooth layout" description="Cute, chaotic, or a little bit of both — there's a booth for every mood."/><div className="category-grid"><Link to="/layouts/plain" className="category-card pink-category"><span className="category-bubble">THE CLASSIC</span><div className="category-text"><h3>Plain booth </h3><p>Timeless photo strips and grids, just the way you like them.</p><span className="category-link">Explore layouts <ArrowRight size={18}/></span></div><div className="category-illustration"><LayoutPreview layout="plain-3" kind="plain" color="#fff9ef"/></div></Link><Link to="/layouts/meme" className="category-card lilac-category"><span className="category-bubble">FOR THE GIGGLES</span><div className="category-text"><h3>Meme booth </h3><p>Your best faces paired with the internet's silliest reactions.</p><span className="category-link">Explore layouts <ArrowRight size={18}/></span></div><div className="category-illustration"><LayoutPreview layout="meme-2x2" kind="meme" color="#fffaf6"/></div></Link><div className="category-card soon-category"><span className="category-bubble">UNDER CONSTRUCTION</span><div className="category-text"><h3>More magic soon </h3><p>New ways to create your memories are on the way.</p><span className="soon-message">COMING SOON</span></div></div></div></div></section>
 <section className="section-section features-section container"><div className="features-art"><div className="feature-preview"><div className="feature-preview-top">MY LITTLE MOMENTS </div><div className="feature-photo"><img src={assets.memes[3].src} alt="Funny cat meme example"/></div><div className="feature-preview-bottom">KEEP SMILING</div></div></div><div className="features-copy"><span className="eyebrow">ADD YOUR OWN SPARKLE</span><h2>Every photo deserves a little <em>extra.</em></h2><p>A pinch of pixels, your favorite people and all the creative freedom you need.</p><div className="feature-list"><div><span><Sticker size={21}/></span><div><strong>Adorable pixel stickers</strong><p>Pick from your uploaded sticker collection.</p></div></div><div><span><Palette size={21}/></span><div><strong>Filters, frames & custom text</strong><p>Go retro, black & white, dreamy or totally you.</p></div></div><div><span><Upload size={21}/></span><div><strong>Camera or upload</strong><p>No camera? Your favorite photos work too.</p></div></div></div><Link to="/layouts" className="btn btn-primary">Let's get creative <ArrowRight size={17}/></Link></div></section>
 <section className="cta-section"><div className="container cta-content"><div className="eyebrow">YOUR NEXT FAVORITE MEMORY STARTS HERE</div><h2>Ready, set, <em>say cheese!</em></h2><p>Grab your bestie, your pet, or just your fabulous self.</p><Link to="/layouts" className="btn btn-dark btn-large"><Camera size={18}/> Open my photobooth <ArrowRight size={18}/></Link></div></section>
 </>}
