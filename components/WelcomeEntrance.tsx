"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, ScrollText } from "lucide-react";
import { flushSync } from "react-dom";
import { brand } from "@/lib/brand-config";
import { welcomeFortunes } from "@/lib/welcome-fortunes";
import { welcomeSessionKey as key } from "@/lib/welcome-entry";
import { FortuneTheater, type Moment } from "./FortuneTheater";
import styles from "./WelcomeEntrance.module.css";

const labels = {gate:"推開天門",opening:"天門開啟",jar:"搖動籤筒",shake:"正在搖籤",drawn:"展開卷軸",read:"前往主頁"};
const headings = {gate:"天門迎客",opening:"天門迎客",jar:"雲臺求籤",shake:"雲臺求籤",drawn:"福卷已至",read:"迎客福籤"};

export function WelcomeEntrance() {
  const ref=useRef<HTMLDialogElement>(null), enter=useRef<HTMLButtonElement>(null);
  const [moment,setMoment]=useState<Moment>("gate"), [index,setIndex]=useState(0);
  const [ready,setReady]=useState(false);
  const fortune=welcomeFortunes[index];
  useLayoutEffect(()=>{
    const dialog=ref.current;
    setReady(true);
    try {
      if(!dialog || typeof dialog.showModal!=="function" || location.hash || dialog.open)return;
      try {
        const replay=process.env.NODE_ENV==="development"&&new URLSearchParams(location.search).get("welcome")==="preview";
        const saved=replay?null:sessionStorage.getItem(key);
        if(saved==="entered")return;
        if(saved!==null && /^\d+$/.test(saved) && Number(saved)<welcomeFortunes.length){
          setIndex(Number(saved));setMoment("drawn");
        }
      } catch { /* The draw also works without storage. */ }
      dialog.showModal();
    } finally {
      document.documentElement.removeAttribute("data-welcome-first");
    }
    return ()=>{if(dialog?.open)dialog.close()};
  },[]);
  useEffect(()=>{
    if(moment==="read"){enter.current?.focus({preventScroll:true});return}
    if(moment!=="opening"&&moment!=="shake")return;
    const id=window.setTimeout(()=>setMoment(moment==="opening"?"jar":"drawn"),
      moment==="shake"?2000:window.matchMedia("(prefers-reduced-motion: reduce)").matches?0:920);
    return ()=>clearTimeout(id);
  },[moment]);
  function next(){
    if(moment==="gate")setMoment("opening");
    if(moment==="jar"){
      const i=Math.floor(Math.random()*welcomeFortunes.length);
      setIndex(i);setMoment("shake");
      try{sessionStorage.setItem(key,String(i))}catch{}
    }
    if(moment==="drawn")setMoment("read");
    if(moment==="read"){
      try{sessionStorage.setItem(key,"entered")}catch{}
      ref.current?.close();
    }
  }
  function skip(){
    try{sessionStorage.setItem(key,"entered")}catch{}
    ref.current?.close();
  }
  const busy=moment==="opening"||moment==="shake";
  function startAgain(){
    if(!ref.current || ref.current.open)return;
    try{sessionStorage.removeItem(key)}catch{}
    flushSync(()=>setMoment("gate"));
    ref.current.showModal();
  }
  return <><button type="button" disabled={!ready} className="brand-action brand-action-green" aria-haspopup="dialog" onClick={startAgain}><ScrollText size={17} aria-hidden="true"/>求籤</button>
  <dialog ref={ref} data-welcome-gate="" className={styles.entrance} aria-label="天庭迎客福籤" onCancel={e=>e.preventDefault()}>
    {moment!=="read"&&<button type="button" className={styles.skip} onClick={skip}>直接進站<ArrowRight size={15} aria-hidden="true"/></button>}
    {moment!=="read"?<div className={styles.stage}><div className={styles.composition}>
      <header className={styles.wordmark}><img src={brand.logo} width="35" height="35" alt=""/>{brand.name}</header>
      <div className={styles.kicker}>天 庭 福 籤</div>
      <h2 className={styles.title}>{headings[moment]}</h2>
      <label htmlFor="fortune-action" aria-hidden="true" data-busy={busy} className={styles.sceneButton}><FortuneTheater moment={moment}/></label>
      <p className={styles.status} role="status">{moment==="gate"?"一重天門，一份好緣。":moment==="drawn"?"一卷好意，贈與有緣人。":moment==="shake"?"群卷相和，靜候佳音。":"心中默念一個心願。"}</p>
      <button id="fortune-action" type="button" className={styles.action} aria-label={labels[moment]} aria-disabled={busy} onClick={next}>{labels[moment]}{!busy&&<ArrowRight size={18}/>}</button>
    </div></div>:<div className={styles.paperStage}><article className={styles.slip}>
      <header className={styles.wordmark}><img src={brand.logo} width="35" height="35" alt=""/>神明便利貼・迎客福籤</header>
      <h2 className={styles.scrollTitle}>{fortune.title}</h2>
      <div className={styles.poetry}><strong className={styles.seal}>{fortune.rank}</strong><div className={styles.verse}>{fortune.lines.map(line=><span key={line}>{line}</span>)}</div></div>
      <p className={styles.caption}>{fortune.collection}</p>
      <section className={styles.reading}><h3>解籤</h3><p>{fortune.reading}</p></section>
      {fortune.wish&&<section className={styles.reading}><h3>便利貼祝福</h3><p>{fortune.wish}</p></section>}
      {fortune.url&&<a className={styles.source} href={fortune.url} target="_blank" rel="noopener noreferrer">{fortune.source}・籤詩出處</a>}
      <button ref={enter} type="button" className={styles.enter} onClick={next}>前往主頁 <ArrowRight size={17}/></button>
    </article></div>}
  </dialog></>;
}
