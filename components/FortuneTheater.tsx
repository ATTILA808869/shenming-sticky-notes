import styles from "./WelcomeEntrance.module.css";

export type Moment = "gate" | "opening" | "jar" | "shake" | "drawn" | "read";

export function FortuneTheater({ moment }: { moment: Moment }) {
  const gate = moment === "gate" || moment === "opening";
  return <svg className={styles.theater} viewBox="0 0 500 340" aria-hidden="true">
    <defs>
      <linearGradient id="ft-gold"><stop stopColor="#946035"/><stop offset=".27" stopColor="#ffe9ab"/><stop offset=".62" stopColor="#d3a45b"/><stop offset="1" stopColor="#946035"/></linearGradient>
      <linearGradient id="ft-jade"><stop stopColor="#14483e"/><stop offset=".32" stopColor="#72a394"/><stop offset=".68" stopColor="#35776a"/><stop offset="1" stopColor="#153b34"/></linearGradient>
      <linearGradient id="ft-cinnabar"><stop stopColor="#622828"/><stop offset=".35" stopColor="#b5523e"/><stop offset="1" stopColor="#812d2c"/></linearGradient>
      <pattern id="ft-tiles" width="9" height="10" patternUnits="userSpaceOnUse"><path d="M1 10 5 0" stroke="#b9c8aa" opacity=".52" strokeWidth="2"/></pattern>
      <g id="ft-scroll">
        <path d="M-9 -45 Q-1 -50 9 -45 L9 39 Q0 44 -9 39Z" fill="#eed49a" stroke="#83552b"/>
        <path d="M-4 -44V39" stroke="#fff2cc" strokeWidth="3"/><ellipse cy="-45" rx="9" ry="4" fill="#dec18a" stroke="#996932"/>
        <ellipse cy="-45" rx="4" ry="1.7" fill="none" stroke="#885533"/>
        <path d="M-9 -14 9 -9 9 -3 -9 -8Z" fill="#ac3c33"/><path d="M2 -8Q14 -3 10 10" fill="none" stroke="#9d362f" strokeWidth="2"/>
      </g>
      <g id="ft-leaf"><rect x="114" y="101" width="136" height="166" fill="url(#ft-cinnabar)" stroke="#d5ac71" strokeWidth="3"/>
        <path d="M125 111H239V255H125Z" fill="none" stroke="#d3a064"/>
        {[0,1,2].map(row=>[0,1,2,3].map(col=><circle key={row+":"+col} cx={140+col*27} cy={126+row*50} r="3.3" fill="url(#ft-gold)"/>))}
        <circle cx="223" cy="186" r="10" fill="url(#ft-gold)"/><circle cx="223" cy="196" r="9" fill="none" stroke="#f4d495" strokeWidth="4"/>
      </g>
      <path id="ft-roof" d="M44 82 Q75 96 116 75 L223 42 Q246 36 250 22 Q254 36 277 42 L384 75 Q425 96 456 82 Q436 107 380 104 H120 Q64 107 44 82Z"/>
      <path id="ft-cloud" d="M0 18h54q16 0 16-9t-14-8q-9 2-7 9m7 8h36q17 0 18-9 0-9-11-9m-70 9h16"/>
      <linearGradient id="ft-mist" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop offset=".43" stopColor="white"/><stop offset=".95" stopColor="black"/></linearGradient>
      <mask id="ft-fade"><rect width="500" height="340" fill="url(#ft-mist)"/></mask>
    </defs>
    <g fill="none" stroke="#d7bb85" opacity=".75"><use href="#ft-cloud" transform="translate(6 120)"/><use href="#ft-cloud" transform="translate(485 66) scale(-.8 .8)"/><use href="#ft-cloud" transform="translate(351 229) scale(.9)"/></g>
    <g mask="url(#ft-fade)"><g stroke="#94b6a4" fill="#37695e"><path d="m0 236 63-51 21 12 46-54 45 54 25-18 54 49 48-72 25 16 45-57 67 74 61-35v136H0Z"/>
      <path d="m0 267 75-38 39 17 47-40 54 37 35-12 43 15 70-49 51 20 44-17 42 27v63H0Z" fill="#598275"/>
    </g>
    <path d="M0 277q76-18 135 2t125 1 131-7 109 0v53H0Z" fill="#a1b7a3" opacity=".6"/>
    <path d="M0 288q90-17 160 1t144 0 196-6" fill="none" stroke="#efdeb3" opacity=".8"/></g>
    <g className={moment==="shake"?styles.rattle:undefined}>
      <ellipse cx="250" cy="268" rx="90" ry="11" fill="#193e34" opacity=".45"/>
      <ellipse cx="250" cy="157" rx="63" ry="15" fill="#583b24" stroke="#e3c080" strokeWidth="5"/>
      {[-39,-21,19,39,-10,27,-30,6].map((x,i)=><g key={x} transform={`translate(${250+x} ${139+(i%3)*6}) rotate(${x*.52})`}>
        <g className={moment==="shake"?styles.shuffle:undefined} style={{animationDelay:(i%3)*-.08+"s"}}><use href="#ft-scroll"/></g></g>)}
      {moment!=="drawn" && <use href="#ft-scroll" transform="translate(250 123)"/>}
      <path d="M186 156Q250 182 314 156L303 248Q301 270 250 271Q199 269 197 248Z" fill="url(#ft-jade)" stroke="#b48a50" strokeWidth="3"/>
      <path d="M188 165Q249 189 312 165M195 237Q249 262 305 237" fill="none" stroke="url(#ft-gold)" strokeWidth="6"/>
      <path d="M234 202q-21-25-32-5 12-7 18 10-11-6-15 1 16 11 30 2m31-8q21-25 32-5-12-7-18 10 11-6 15 1-16 11-30 2" fill="none" stroke="#eed69c" strokeWidth="2"/>
      <path d="m250 181 21 26-21 26-21-26Z" fill="#85382f" stroke="#f0cf8f" strokeWidth="2"/><text x="250" y="216" textAnchor="middle" fill="#fff0ba" fontSize="26">福</text>
    </g>
    {moment==="drawn" && <g transform="translate(250 123)"><g className={styles.ascend}><use href="#ft-scroll"/></g></g>}
    {gate && <g className={moment==="opening"?styles.gateAway:undefined}>
      <path d="M79 268h342l21 12H58Zm-12 15h366l27 13H40Z" fill="#b4ba9e" stroke="#e7d3a7"/>
      <g className={moment==="opening"?styles.openLeft:undefined}><use href="#ft-leaf"/></g>
      <g className={moment==="opening"?styles.openRight:undefined}><use href="#ft-leaf" transform="translate(500) scale(-1 1)"/></g>
      {[98,386].map(x=><g key={x}><rect x={x} y="94" width="16" height="171" fill="url(#ft-cinnabar)"/><path d={`M${x-4} 107h24m-24 148h24`} stroke="#d7b77c" strokeWidth="6"/></g>)}
      <use href="#ft-roof" fill="#1b514c"/><use href="#ft-roof" fill="url(#ft-tiles)" stroke="#d6b578" strokeWidth="3"/>
      <path d="M64 89 218 44q22-7 32-22 10 15 32 22l154 45" fill="none" stroke="#e6cc91" strokeWidth="4"/>
      <rect x="207" y="71" width="86" height="31" rx="2" fill="#214b43" stroke="#f0cf8f" strokeWidth="3"/>
      <text x="250" y="94" textAnchor="middle" fontSize="22" fill="#ffe8ae">南天門</text>
    </g>}
  </svg>;
}
