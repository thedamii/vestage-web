const symbols: [RegExp,string][] = [
  [/pav/i,"M2 4h20v16H2zM2 9h20M2 15h20M8 4v5m8 0v6m-8 0v5"],
  [/road/i,"M8 3 3 21M16 3l5 18M12 4v3m0 4v3m0 4v3"],
  [/electric|power/i,"M14 2 4 14h7l-1 8 10-13h-7z"],
  [/fenc/i,"M2 9h20M2 16h20M5 21V5l2-2 2 2v16M15 21V5l2-2 2 2v16"],
  [/drain/i,"M3 4h18v8H3zM7 4v8m5-8v8m5-8v8M3 17q3-3 6 0t6 0 6 0"],
  [/sew/i,"M2 6h9a7 7 0 0 1 7 7v6h-6v-6a1 1 0 0 0-1-1H2zM5 4v10m5 5h10"],
  [/security/i,"M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6"],
  [/light/i,"M5 22V8a5 5 0 0 1 5-5h5v3m-5 5a5 5 0 0 1 10 0zM15 14v3m-4-3-2 2m10-2 2 2"],
  [/gate/i,"M2 21V5h3v16M19 21V5h3v16M5 9q7-8 14 0M5 19h14M12 5v14M9 7v12M15 7v12"],
  [/recreat|sport/i,"M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2v20M5 5q8 7 0 14M19 5q-8 7 0 14"],
  [/green|garden|park/i,"M4 17Q1 6 20 3q1 19-14 15M3 21l12-12"],
  [/view/i,"M2 19l7-12 5 8 3-5 5 9zM19 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0"],
  [/cctv|camera/i,"M2 8l16-5 3 9-14 4zM13 15v5H4m0-3v6M18 5l4-1"],
  [/water/i,"M12 2Q4 11 4 14a8 8 0 1 0 16 0q0-3-8-12zM8 14q0 3 3 4"],
  [/smart|connect/i,"M2 8q10-9 20 0M5 12q7-7 14 0M8 16q4-4 8 0M12 20h.1"],
  [/commercial|shop/i,"M3 10l2-6h14l2 6H3zm2 0v10h14V10M9 20v-6h6v6"],
];
export default function FeatureIcon({name}:{name:string}){
  const path=symbols.find(([pattern])=>pattern.test(name))?.[1] ?? "M3 11l9-8 9 8v10H3zM9 21v-7h6v7";
  return <svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" fill="none" aria-hidden="true"><path d={path}/></svg>;
}
