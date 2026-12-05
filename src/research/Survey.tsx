import { useEffect, useRef, useState } from 'react';
import { QUESTIONS, SURVEY_VERSION, type Language, type Question } from './schema';
import { COPY } from './copy';
import './survey.css';

type Answer={value:string|string[];other?:string};
type Draft={id:string;answers:Record<string,Answer>;email:string};
const KEY='kolaba.research.v1';
function initialLanguage():Language {
  const query=new URLSearchParams(location.search).get('lang');
  if(query==='en'||query==='uk'||query==='ru') return query;
  try {const saved=localStorage.getItem('ugc.language');if(saved==='en'||saved==='uk'||saved==='ru')return saved;}catch{}
  for(const raw of navigator.languages??[navigator.language]){const l=raw.toLowerCase().split('-')[0];if(l==='en'||l==='uk'||l==='ru')return l;}
  return 'en';
}
function draft():Draft {
  try {const d=JSON.parse(sessionStorage.getItem(KEY)||'null');if(d&&typeof d.id==='string'&&d.answers&&typeof d.email==='string')return d;}catch{}
  return {id:crypto.randomUUID(),answers:{},email:''};
}
function filled(_q:Question,a?:Answer){
  if(!a)return false;
  const values=Array.isArray(a.value)?a.value:[a.value.trim()];
  return values.some(Boolean)&&(!values.includes('other')||!!a.other?.trim());
}
export function Survey(){
  const [language,setLanguage]=useState<Language>(initialLanguage);
  const [data,setData]=useState<Draft>(draft);
  const [errors,setErrors]=useState<string[]>([]);
  const [status,setStatus]=useState<'idle'|'busy'|'error'|'done'>('idle');
  const [draftSaved,setDraftSaved]=useState(false);
  const form=useRef<HTMLFormElement>(null);
  const success=useRef<HTMLHeadingElement>(null);
  const busyRef=useRef(false);
  const t=COPY[language];
  const count=QUESTIONS.filter(q=>filled(q,data.answers[q.id])).length;
  useEffect(()=>{
    document.documentElement.lang=language; document.title=t.title;
    document.querySelector('meta[name="description"]')?.setAttribute('content',t.intro);
    try{localStorage.setItem('ugc.language',language);}catch{}
    const url=new URL(location.href);if(url.searchParams.has('lang')){url.searchParams.set('lang',language);history.replaceState(null,'',url);}
  },[language,t]);
  useEffect(()=>{
    if(status==='done')return;
    const timer=setTimeout(()=>{try{sessionStorage.setItem(KEY,JSON.stringify(data));setDraftSaved(true);}catch{setDraftSaved(false);}},300);
    return ()=>clearTimeout(timer);
  },[data,status]);
  useEffect(()=>{if(status==='done'){success.current?.focus();window.scrollTo(0,0);}},[status]);
  const setAnswer=(q:Question,value:string)=>{
    setData(d=>{
      const a=d.answers[q.id];let next:string|string[]=value;
      if(q.kind==='multi'){
        const old=Array.isArray(a?.value)?a.value:[];
        next=old.includes(value)?old.filter(v=>v!==value):value===q.exclusive?[value]:[...old.filter(v=>v!==q.exclusive),value];
      }
      return {...d,answers:{...d.answers,[q.id]:{value:next,other:a?.other??''}}};
    });
    setErrors(e=>e.filter(id=>id!==q.id));
  };
  const submit=async(e:React.FormEvent)=>{
    e.preventDefault();if(busyRef.current)return;
    const invalid=QUESTIONS.filter(q=>(q.required||!!data.answers[q.id])&&!filled(q,data.answers[q.id])&&(q.required||(Array.isArray(data.answers[q.id]?.value)?(data.answers[q.id].value as string[]).length:!!data.answers[q.id]?.value))).map(q=>q.id);
    if(data.email.trim()&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim()))invalid.push('email');
    setErrors(invalid);
    if(invalid.length){setStatus('idle');requestAnimationFrame(()=>{const target=document.getElementById(invalid[0]);target?.scrollIntoView({block:'center',behavior:'smooth'});target?.focus();});return;}
    busyRef.current=true;setStatus('busy');
    const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),20000);
    try{
      const answers=Object.fromEntries(QUESTIONS.filter(q=>filled(q,data.answers[q.id])).map(q=>[q.id,data.answers[q.id]]));
      const res=await fetch(import.meta.env.VITE_SURVEY_API||'https://api.kolaba.app/v1/survey',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',signal:controller.signal,
        body:JSON.stringify({id:data.id,version:SURVEY_VERSION,language,answers,email:data.email.trim()||null,website:(new FormData(form.current!).get('website')||'')})});
      if(!res.ok)throw Error('save_failed');
      const result=await res.json();if(result.status!=='saved')throw Error('save_failed');
      try{sessionStorage.removeItem(KEY);}catch{}setStatus('done');setData({id:crypto.randomUUID(),answers:{},email:''});
    }catch{setStatus('error');}finally{clearTimeout(timeout);busyRef.current=false;}
  };
  return <div className="research-page" id="top">
    <a className="research-skip" href="#survey">{t.title}</a>
    <header className="research-header"><a className="research-logo" href="/" aria-label="KOLABA">kolaba<span>.</span></a>
      <nav className="research-languages" aria-label="Language">{(['en','uk','ru'] as const).map(l=><button type="button" key={l} lang={l} aria-pressed={l===language} onClick={()=>setLanguage(l)}>{({en:'EN',uk:'УКР',ru:'РУ'})[l]}</button>)}</nav>
    </header>
    {status==='done'?<main className="research-success" id="survey"><div className="research-success-mark" aria-hidden="true">✓</div><h1 ref={success} tabIndex={-1}>{t.thanks}</h1><p>{t.done}</p></main>:
    <main id="survey" className="research-main">
      <section className="research-intro"><p className="research-kicker">{t.kicker}</p><p className="research-eyebrow">{t.title}</p><h1>{t.lead}</h1><p className="research-lead">{t.intro}</p><p className="research-privacy">{t.privacy}</p><div className="research-intro-meta"><span>18 {t.questions}</span><span>EN / УКР / РУ</span></div></section>
      <div className="research-sticky"><span>{t.answered} <b>{count} / 18</b></span><progress aria-label={t.progress} max={18} value={count}/><a href="#top">{t.back}</a></div>
      <form ref={form} onSubmit={submit} noValidate aria-busy={status==='busy'}>
        <fieldset disabled={status==='busy'} className="research-form-fields">
          {t.sections.map((section,i)=><section className="research-section" key={i} aria-labelledby={`section-${i}`}><div className="research-section-heading"><span>0{i+1}</span><h2 id={`section-${i}`}>{section}</h2></div>
            {QUESTIONS.filter(q=>q.section===i).map(q=>{
              const a=data.answers[q.id];const values=Array.isArray(a?.value)?a.value:[a?.value];const error=errors.includes(q.id);
              return <fieldset key={q.id} id={q.id} tabIndex={-1} className={`research-question ${error?'has-error':''}`} aria-describedby={`${q.id}-hint${error?` ${q.id}-error`:''}`}>
                <legend><span className="research-question-number">{q.id.slice(1).padStart(2,'0')}</span>{q.label[language]}{q.required?<span className="research-required" aria-label={t.required}> *</span>:null}</legend>
                <p id={`${q.id}-hint`} className="research-hint">{!q.required?`${t.optional} · `:''}{q.kind==='multi'?t.multi:q.kind==='single'?t.single:t.text}</p>
                {q.id==='q16'&&<p className="research-hint">{t.costs}</p>}
                {q.options?<div className="research-options">{[...q.options,...(q.other?[{id:'other',label:{en:t.other,uk:t.other,ru:t.other}}]:[])].map(o=><label key={o.id} className={values.includes(o.id)?'is-selected':''}><input type={q.kind==='multi'?'checkbox':'radio'} name={q.id} value={o.id} checked={values.includes(o.id)} onChange={()=>setAnswer(q,o.id)} aria-invalid={error||undefined}/><span>{o.label[language]}</span></label>)}
                  {values.includes('other')&&<div className="research-other"><label htmlFor={`${q.id}-other`}>{t.otherLabel}</label><input id={`${q.id}-other`} maxLength={500} value={a?.other||''} onChange={e=>setData(d=>({...d,answers:{...d.answers,[q.id]:{...d.answers[q.id],other:e.target.value}}}))} aria-invalid={error||undefined}/></div>}
                </div>:<><label className="sr-only" htmlFor={`${q.id}-text`}>{q.label[language]}</label>{q.kind==='paragraph'?<textarea id={`${q.id}-text`} maxLength={2000} rows={4} value={typeof a?.value==='string'?a.value:''} onChange={e=>setAnswer(q,e.target.value)} aria-invalid={error||undefined}/>:<input id={`${q.id}-text`} maxLength={2000} value={typeof a?.value==='string'?a.value:''} onChange={e=>setAnswer(q,e.target.value)} aria-invalid={error||undefined}/>}</>}
                {error&&<p className="research-error" id={`${q.id}-error`}>{t.fieldError}</p>}
              </fieldset>;
            })}
          </section>)}
          <section className="research-email" id="email" tabIndex={-1}><span className="research-tag">{t.optional}</span><h2><label htmlFor="contact-email">{t.email}</label></h2><p id="email-hint">{t.emailHint}</p><input id="contact-email" type="email" inputMode="email" autoComplete="email" maxLength={254} placeholder="you@example.com" value={data.email} onChange={e=>{setData(d=>({...d,email:e.target.value}));setErrors(a=>a.filter(id=>id!=='email'));}} aria-describedby="email-hint" aria-invalid={errors.includes('email')||undefined}/>{errors.includes('email')&&<p className="research-error">{t.emailError}</p>}</section>
          <div className="research-honey" aria-hidden="true"><label htmlFor="website">Website</label><input name="website" id="website" tabIndex={-1} autoComplete="off"/></div>
          <p className="research-consent">{t.consent}</p>
        </fieldset>
        <div className="research-status" role="status" aria-live="polite">{status==='error'?t.error:errors.length?t.validation:status==='busy'?t.sending:''}</div>
        <button className="research-submit" type="submit" disabled={status==='busy'}>{status==='busy'?<><span className="research-spinner" aria-hidden="true"/>{t.sending}</>:t.submit}</button>
        {draftSaved&&<p className="research-draft">{t.saved}</p>}
      </form>
    </main>}
    <footer className="research-footer"><span className="research-logo">kolaba<span>.</span></span><p>{t.footer}</p><span>© {new Date().getFullYear()}</span></footer>
  </div>;
}
export function ComingSoon(){return <div className="research-page coming-page"><header className="research-header"><span className="research-logo">kolaba<span>.</span></span></header><main><p className="research-kicker">KOLABA</p><h1>Coming<br/><span>soon.</span></h1></main><footer className="research-footer"><span>© {new Date().getFullYear()} KOLABA</span></footer></div>;}
