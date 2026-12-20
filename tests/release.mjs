// Read-only smoke checks. Run after starting a preview server.
import assert from "node:assert/strict";
import test from "node:test";

const base=process.env.TEST_ORIGIN||"http://localhost:3000";
async function read(path){
  const response=await fetch(new URL(path,base),{signal:AbortSignal.timeout(45000)});
  assert.equal(response.status,200,path);
  return response.text();
}
for(const path of ["/","/contact","/estates","/about","/services","/team","/blog"]){
  test(path,async()=>{
    const html=await read(path);
    assert.match(html,/<h1[ >]/);
    assert.match(html,/rel="canonical"/);
    assert.match(html,/property="og:title"/);
    assert.doesNotMatch(html,/instant-shell-url-data|We couldn’t load this page/);
    if(path==="/contact") {
      assert.match(html,/name="kind"/);
      assert.match(html,/Site inspection/);
    }
    if(path==="/blog") assert.doesNotMatch(html,/href="\/blog\/hello-world"/);
  });
}
test("sitemap and published content",async()=>{
  assert.match(await read("/robots.txt"),/Sitemap: .*sitemap.xml/);
  const xml=await read("/sitemap.xml");
  assert.match(xml,/\/estates<\/loc>/);
  for(const path of ["estates","blog","campaigns"]){
    const entry=xml.match(new RegExp("<loc>[^<]+(/"+path+"/[^<]+)</loc>"));
    if(!entry) continue;
    const html=await read(entry[1]);
    assert.match(html,/<h1[ >]/);
    assert.match(html,/application\/ld\+json/);
    if(path==="campaigns") assert.match(html,/name="email"/);
    if(path==="blog") assert.match(html,/Reading progress/);
  }
});

test("preview image paths, acquisition and shared estate layout",async()=>{
  const home=await read("/");
  assert.doesNotMatch(home,/<img[^>]*\/_next\/image\?url=https%3A%2F%2Fcms\.vestagelimited\.com/i);
  assert.doesNotMatch(home.match(/<section id="inspections".*?<\/section>/s)?.[0] || "",/<li[^>]*>.*?<h3><a/s);
  const links=new Set(Array.from(home.matchAll(/href="(\/estates\/[a-z0-9-]+)"/g),m=>m[1]));
  assert.ok(links.size);
  for(const path of links){
    const page=await read(path);
    assert.match(page,/<aside[^>]+aria-label="Estate price and enquiries"/,path);
    assert.match(page,/<main id="main-content"/,path);
  }
});

test("the production header includes visually hidden status styles",async()=>{
  const html=await read("/");
  assert.match(html,/<header[^>]*>[\s\S]*?class="sr-only"/);
  const sheets=[...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*>/g)]
    .map(([tag])=>tag.match(/href="([^"]+)"/)?.[1])
    .filter(url=>url?.startsWith("/_next/"));
  const css=(await Promise.all(sheets.map(read))).join("\n")+html;
  const rules=[...css.matchAll(/\.sr-only\s*\{([^}]+)\}/g)].map(match=>match[1]).join(";");
  assert.match(rules,/position:\s*absolute/);
  assert.match(rules,/clip-path:\s*inset\(50%\)/);
});

test("blog and estates show the same agent action without exposing digits",async()=>{
  const destinations=[];
  for(const path of ["/blog","/estates"]){
    const html=await read(path);
    const action=html.match(/<a[^>]*href="(tel:[+0-9]+)"[^>]*>Call an agent<\/a>/);
    assert.ok(action,path);
    destinations.push(action[1]);
  }
  assert.equal(destinations[0],destinations[1]);
});
