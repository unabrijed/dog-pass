const icons={
  distance:<path d="M3 5v14M21 5v14M6 12h12M9 9l-3 3 3 3m6-6 3 3-3 3"/>,
  pause:<><circle cx="12" cy="12" r="9.5"/><path d="M9 8v8m6-8v8"/></>,
  friend:<><circle cx="8" cy="8" r="3.5"/><path d="M2 20v-2a6 5 0 0 1 12 0v2m1-15a3.5 3.5 0 0 1 0 7m2 1a6 5 0 0 1 5 5v2"/></>,
  aid:<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>,
  home:<path d="M3 11l9-8 9 8v10h-6v-7H9v7H3z"/>,
  Talk:<><path d="M21 11a9 8 0 0 1-9 8H9l-5 3 1-6a8 8 0 0 1-2-5 9 8 0 0 1 18 0Z"/><path d="M8 10v2m4-5v8m4-6v4"/></>,
  Listen:<><path d="M4 10a8 8 0 1 1 14 5c-2 2-2 7-7 7a4 4 0 0 1-4-4m1-8a4 4 0 1 1 7 3m-7-3c4 0 5 4 2 5"/></>,
  Guide:<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>,
  Hello:<><path d="m7 13-3-5a1.5 1.5 0 0 1 2.6-1.5L10 12 6 5a1.5 1.5 0 0 1 2.6-1.5l4 7L9.5 5a1.45 1.45 0 0 1 2.6-1.4L16 10l-2-3.5a1.4 1.4 0 0 1 2.5-1.4l3.5 6a7.2 7.2 0 0 1-10.7 9L3 15q-2-2 1-3l4 2"/><path d="M15 11q-4 2-2 5M2 19l3 3M18 2l3 3"/></>,
  Play:<><circle cx="12" cy="12" r="9.4"/><path d="M10 3a10 10 0 0 1-7 11m11 7a10 10 0 0 1 7-11"/></>,
  Praise:<path d="M12 21 3 12C-2 4 7 0 12 6c5-6 14-2 9 6Z"/>,
  Walk:<><path d="m11 18 4-3q2-1 3 1l2 3q1 2-2 2l-7 1c-3 0-5-3-3-6l3-5"/><path d="M12 12C19 6 17 1 13 2S5 9 4 13q-1 4 3 2Z"/><path d="m5 10 5 4m6 3 2 4"/></>,
  Bye:<><path d="M12 4H4v16h8m4-13 5 5-5 5M9 12h12"/></>,
  Custom:<><path d="M3 10v4m4-8v12m4-15v18m4-13v8m3-5h5m-2.5-2.5v5"/></>,
  power:<path d="M12 2v9m6-6a9 9 0 1 1-12 0"/>,
  volume:<><path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14"/></>,
  mute:<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m-6 0 6-6"/>,
  history:<><path d="M3 11a9 9 0 1 1 2 7m-3-12 1 6 6-2"/><path d="M12 7v6l3 2"/></>,
  settings:<><path d="m10 2-.8 2.5-2 .9-2.5-1.1-2 3.5 1.9 2v4.3L2.7 16l2 3.6 2.5-1.1 2 .9L10 22h4l.8-2.6 2-.9 2.5 1.1 2-3.6-1.9-1.9V9.8l1.9-2-2-3.5-2.5 1.1-2-.9L14 2Z"/><circle cx="12" cy="12" r="3.4"/></>,
  receipt:<path d="M5 3l2 1 2-1 3 1 3-1 2 1 2-1v18l-2-1-2 1-3-1-3 1-2-1-2 1zM9 9h6m-6 4h6m-6 4h2"/>,
  shield:<path d="m12 2 8 3v7q-1 6-8 10-7-4-8-10V5zM12 8v4m0 4v.1"/>,
  right:<path d="m9 6 6 6-6 6"/>,left:<path d="m15 6-6 6 6 6"/>,
  mic:<><rect x="8" y="2" width="8" height="13" rx="4"/><path d="M4.5 10.5a7.5 7.5 0 0 0 15 0M12 18v4M8.5 22h7"/></>,
  stop:<rect x="4" y="4" width="16" height="16" rx="2" fill="currentColor"/>,
  cross:<path d="m6 6 12 12M18 6 6 18"/>,
  forward:<path d="M4 12h16m-7-7 7 7-7 7"/>,
  play:<path d="M6 4v16l13-8z" fill="currentColor"/>,
  repeat:<path d="M4 10q0-5 5-5h11l-3-3m3 3-3 3m3 6q0 5-5 5H4l3-3m-3 3 3 3"/>,
  save:<path d="M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6"/>,
  info:<><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.3"/></>,
  star:<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>,
  trash:<path d="M4 6h16M6 6l1 15h10l1-15M10 6V3h4v3m-4 4v7m4-7v7"/>,
  share:<path d="M4 10v11h16V10M12 3v12M7 8l5-5 5 5"/>,
  copy:<><rect x="9" y="8" width="12" height="14" rx="2"/><path d="M15 5V2H3v14h3"/></>,
  list:<path d="M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11"/>
}
export type IconName=keyof typeof icons
export function Icon({name}:{name:IconName}){
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>
}
export function Emblem(){
  return <svg aria-hidden="true" viewBox="12 9 76 78" fill="currentColor">
    <path d="M16 57V16q0-5 5-2l19 15h20l19-15q5-3 5 2v41Q84 69 65 78l-10 5q-5 2-10 0l-10-5Q16 69 16 57Z"/>
    <path fill="#eeeae1" d="m26 46 13 4v5H29zM74 46l-13 4v5h10zM35 71q15-32 30 0l-15 8z"/>
    <path d="M42 64h16l-8 9z"/>
  </svg>
}
