// Lightweight vector cover. No WebGL runtime on the entry screen.
export default function RobotPortrait() {
  return <svg className="robot-cover" viewBox="0 0 560 540" aria-hidden="true">
    <defs>
      <linearGradient id="pearl" x2=".4" y2="1">
        <stop stopColor="#fff"/><stop offset=".54" stopColor="#deecfa"/><stop offset="1" stopColor="#7396af"/>
      </linearGradient>
      <linearGradient id="visor" x2=".45" y2="1">
        <stop stopColor="#264760"/><stop offset=".65" stopColor="#071526"/><stop offset="1" stopColor="#143044"/>
      </linearGradient>
      <radialGradient id="halo"><stop stopColor="#26dbea" stopOpacity=".26"/><stop offset="1" stopColor="#26dbea" stopOpacity="0"/></radialGradient>
    </defs>
    <circle cx="280" cy="260" r="260" fill="url(#halo)"/>
    <g fill="none" stroke="currentColor">
      <circle cx="280" cy="260" r="224" opacity=".22"/>
      <circle cx="280" cy="260" r="210" strokeDasharray="2 11" strokeWidth="5" opacity=".45"/>
      <path d="M60 180h42l22 22h35M398 320h38l22 22h54M91 366h51l38-38" opacity=".65"/>
      <ellipse cx="280" cy="451" rx="179" ry="32" opacity=".4"/>
      <ellipse cx="280" cy="451" rx="144" ry="22" strokeWidth="3"/>
    </g>
    <ellipse cx="280" cy="447" rx="110" ry="15" fill="#020e21" opacity=".6"/>
    <g stroke="#132c42" strokeWidth="5">
      {[-1,1].map(side => <g key={side} transform={`translate(280 0) scale(${side} 1)`}>
        <rect x="54" y="347" width="60" height="96" rx="26" fill="#1e364b"/>
        {[368,388,408].map(y => <path key={y} d={`M60 ${y}h46`} stroke="#0c2032" strokeWidth="8"/>)}
        <rect x="84" y="306" width="34" height="67" rx="17" fill="url(#pearl)" transform="rotate(-10 100 338)"/>
      </g>)}
      <rect x="188" y="275" width="184" height="127" rx="49" fill="url(#pearl)"/>
      <rect x="239" y="332" width="82" height="31" rx="12" fill="#0c2032"/>
      <path d="M256 347h48" stroke="#83fbeb" strokeWidth="7" strokeLinecap="round"/>
      <g transform="rotate(-7 280 210)">
        <path d="M371 154v-57" strokeWidth="12"/><circle cx="371" cy="92" r="16" fill="#a6ee84"/>
        <rect x="126" y="178" width="308" height="85" rx="32" fill="#52748d"/>
        <rect x="145" y="124" width="270" height="180" rx="71" fill="url(#pearl)"/>
        <rect x="162" y="151" width="232" height="128" rx="54" fill="url(#visor)"/>
        <path d="M185 193q10-26 51-27h84" fill="none" stroke="#668ca2" strokeLinecap="round" opacity=".42"/>
        {[228,325].map(x => <g key={x} fill="#50f6ff" stroke="none">
          <rect x={x-19} y="185" width="38" height="62" rx="19" opacity=".16"/>
          <rect x={x-12} y="191" width="24" height="50" rx="12"/>
        </g>)}
      </g>
    </g>
  </svg>;
}
