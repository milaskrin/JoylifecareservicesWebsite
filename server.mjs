/**
 * Optional Node.js 22+ review server (no external dependencies).
 * Run: REVIEW_ADMIN_PASSWORD='a-strong-secret' node server.mjs
 * Use HTTPS and persistent restricted storage in production.
 */
import http from "node:http";
import {randomUUID, timingSafeEqual, createHash} from "node:crypto";
import {readFileSync, writeFileSync, renameSync, mkdirSync, existsSync, statSync, createReadStream} from "node:fs";
import {resolve, dirname, basename, extname} from "node:path";
import {fileURLToPath} from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const dataDir = resolve(process.env.REVIEW_DATA_DIR || resolve(root, ".review-data"));
const dbPath = resolve(dataDir, "reviews.json");
const password = process.env.REVIEW_ADMIN_PASSWORD || "";
const enabled = password.length >= 16;
const cliOption = name => { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i+1] : undefined; };
const port = Number(cliOption("--port") || process.env.PORT || 8080);
const host = cliOption("--host") || process.env.HOST || "127.0.0.1";
const publicOrigin = process.env.PUBLIC_ORIGIN || "";
const maxBytes = 3_000_000;
const maxPhotoBytes = 2 * 1024 * 1024;
const maxRecords = 500;
const maxDatabaseBytes = 25 * 1024 * 1024;
const baseMime = {".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".webp":"image/webp"};
const services = new Set(["Home Care", "Live-In & Overnight Care", "Hospital to Home", "Social Care & Companionship", "Palliative & End-of-Life Care", "Everyday Living Support", "Other / prefer not to say"]);
let records = [];
if (existsSync(dbPath)) {
  records = JSON.parse(readFileSync(dbPath, "utf8"));
  if (!Array.isArray(records)) throw new Error("Invalid review database — refusing to overwrite.");
}
const commit = next => {
  mkdirSync(dataDir, {recursive:true, mode:0o700});
  const temp = resolve(dataDir, "reviews.tmp");
  const bytes = JSON.stringify(next, null, 2);
  if (Buffer.byteLength(bytes) > maxDatabaseBytes) throw Object.assign(new Error("Review storage is full."), {status:503});
  writeFileSync(temp, bytes, {mode:0o600});
  renameSync(temp, dbPath);
  records = next;
};
const headers = {
  "X-Content-Type-Options":"nosniff",
  "Referrer-Policy":"strict-origin-when-cross-origin",
  "X-Frame-Options":"DENY",
  "Content-Security-Policy":"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self' mailto: https://wa.me",
  "Permissions-Policy":"camera=(), microphone=(), geolocation=()"
};
function send(res, status, content, mime="text/plain; charset=utf-8", extra={}) {
  res.writeHead(status, {...headers, "Content-Type":mime, "Cache-Control":"no-store", ...extra});
  res.end(content);
}
function json(res, status, data) { send(res, status, JSON.stringify(data), "application/json; charset=utf-8"); }
function hash(value) { return createHash("sha256").update(value).digest(); }
function verifyAdmin(req) {
  if (!enabled) return false;
  const auth = req.headers.authorization || "";
  if (!auth.startsWith("Basic ")) return false;
  return timingSafeEqual(hash(auth), hash("Basic " + Buffer.from("admin:" + password).toString("base64")));
}
function allowedOrigin(req) {
  const origin = req.headers.origin;
  if (!origin || origin === "null") return false;
  try {
    return publicOrigin ? new URL(origin).origin === new URL(publicOrigin).origin : new URL(origin).host === req.headers.host;
  } catch { return false; }
}
function publicReview(record) {
  return {name:record.name, location:record.location, rating:record.rating, review:record.review, photo:record.photo};
}
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let total = 0; const chunks = [];
    req.on("data", chunk => {
      total += chunk.length;
      if (total <= maxBytes) chunks.push(chunk);
    });
    req.on("end", () => {
      if (total > maxBytes) {reject(Object.assign(new Error("Request is too large."), {status:413}));return;}
      try {resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));} catch {reject(Object.assign(new Error("Invalid JSON request."),{status:400}));}
    });
    req.on("error", reject);
  });
}
function validatePhoto(photo) {
  if (!photo) return "";
  if (typeof photo !== "string") throw new Error("Invalid photograph.");
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(photo);
  if (!match || match[2].length % 4 !== 0) throw new Error("Only JPG, PNG and WebP photographs are accepted.");
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length > maxPhotoBytes || bytes.length < 12) throw new Error("Photograph exceeds 2 MB or is invalid.");
  const mime = match[1];
  const valid = mime === "jpeg" ? bytes[0]===0xff && bytes[1]===0xd8 && bytes[2]===0xff :
    mime === "png" ? bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) :
    bytes.toString("ascii",0,4)==="RIFF" && bytes.toString("ascii",8,12)==="WEBP";
  if (!valid) throw new Error("Photograph format does not match its contents.");
  return "data:image/" + mime + ";base64," + bytes.toString("base64");
}
function cleanString(value, max, min=0) {
  if (typeof value !== "string") throw new Error("Invalid text field.");
  const result = value.trim();
  if (result.length < min || result.length > max) throw new Error("A text field is missing or too long.");
  return result;
}
function validateReview(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Invalid review.");
  const name = cleanString(body.name,100,1);
  const location = cleanString(body.location || "",100);
  const email = cleanString(body.email,254,3);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");
  const review = cleanString(body.review,1500,10);
  if (!services.has(body.service)) throw new Error("Choose a valid service.");
  if (!Number.isInteger(body.rating) || body.rating < 1 || body.rating > 5) throw new Error("Choose a rating from 1 to 5.");
  if (body.consent !== true) throw new Error("Publication consent is required.");
  return {id:randomUUID(), name, location, email, service:body.service, rating:body.rating, review, photo:validatePhoto(body.photo), consent:true, submittedAt:new Date().toISOString(), status:"pending"};
}
// Simple per-process throttling: supplement with proxy rate limits in production.
const limits = new Map();
function limited(req, route, max, ttl) {
  const now = Date.now();
  if (limits.size > 5000) for (const [key,value] of limits) if (value.until < now) limits.delete(key);
  if (limits.size > 10000) return true;
  const key = route + ":" + req.socket.remoteAddress;
  let value = limits.get(key);
  if (!value || value.until < now) {value={count:0,until:now+ttl};limits.set(key,value);}
  value.count++;
  return value.count > max;
}
const adminHtml = `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Review moderation | Joy Life Care Services</title><link rel="stylesheet" href="/style.css"><script src="/admin.js" defer></script></head><body><main class="container section"><p class="eyebrow"><span></span> Private administration</p><h1 style="font-size:clamp(2.4rem,6vw,4rem)">Review moderation</h1><p style="margin:12px 0 25px">Check authenticity and publication consent. Never approve reviews containing confidential healthcare information or private information about others. Approve to publish, unpublish to hide, or delete to remove permanently.</p><p><a class="text-link" href="/">View website</a></p><p id="admin-status" class="form-status" role="status"></p><div id="admin-reviews" style="display:grid;gap:16px;margin-top:20px"></div></main></body></html>`;
const adminJs = `
"use strict";
const status = document.querySelector("#admin-status");
const container = document.querySelector("#admin-reviews");
async function load(){
  try {
    const res=await fetch("/api/admin/reviews",{cache:"no-store"}); if(!res.ok)throw Error("Could not open reviews.");
    const {reviews}=await res.json();
    container.replaceChildren();
    status.textContent=reviews.length ? reviews.length + " stored review(s)." : "No reviews have been received.";
    for(const r of reviews){
      const card=document.createElement("article");card.className="service-card compact";
      const label=document.createElement("p");label.textContent=r.status.toUpperCase()+" · "+new Date(r.submittedAt).toLocaleString("en-GB");
      const h=document.createElement("h3");h.textContent=r.name+" · "+r.rating+"/5";
      const info=document.createElement("p");info.textContent=[r.email,r.location,r.service,"Consent recorded: yes"].filter(Boolean).join(" | ");
      const copy=document.createElement("p");copy.textContent=r.review;
      card.append(label,h,info,copy);
      if(r.photo){const img=document.createElement("img");img.src=r.photo;img.alt="Submitted photograph";img.style.cssText="width:120px;height:120px;object-fit:cover;border-radius:10px;margin-bottom:16px";card.append(img);}
      const actions=document.createElement("div");actions.className="form-actions";
      for(const [action,text] of [[r.status==="approved"?"unpublish":"approve",r.status==="approved"?"Unpublish":"Approve & publish"],["delete","Delete permanently"]]){
        const b=document.createElement("button");b.className=action==="delete"?"button secondary":"button";b.textContent=text;
        b.onclick=async()=>{if(!confirm(text+" this review?"))return; b.disabled=true;try{const res=await fetch("/api/admin/reviews",{method:"POST",headers:{"Content-Type":"application/json","X-Review-Admin":"1"},body:JSON.stringify({id:r.id,action})});if(!res.ok)throw Error("Moderation action failed.");await load();}catch(e){status.textContent=e.message;b.disabled=false;}};
        actions.append(b);
      }card.append(actions);container.append(card);
    }
  }catch(e){status.textContent=e.message;}
}load();
`;
const server = http.createServer(async (req,res) => {
  try {
    const path = new URL(req.url, "http://localhost").pathname;
    if (path === "/api/reviews" && req.method === "GET") {
      return json(res,200,{acceptingReviews:enabled, reviews:records.filter(r=>r.status==="approved").slice(-100).reverse().map(publicReview)});
    }
    if (path === "/api/reviews" && req.method === "POST") {
      if (!enabled) return json(res,503,{error:"Review submission has not been configured. Please contact us by email."});
      if (!allowedOrigin(req) || !req.headers["content-type"]?.startsWith("application/json")) return json(res,403,{error:"Invalid request origin or format."});
      if (limited(req,"submit",8,3600000)) return json(res,429,{error:"Too many review attempts. Please try again later."});
      if (records.length >= maxRecords) return json(res,503,{error:"Review storage is full. Please contact us directly."});
      let body, record;
      try {body=await parseBody(req);record=validateReview(body);} catch(e){return json(res,e.status||400,{error:e.message});}
      try { commit([...records, record]); } catch(e) { if(e.status===503) return json(res,503,{error:"Review storage is full. Please contact us directly."}); throw e; }
      return json(res,201,{status:"pending"});
    }
    const admin = path === "/admin" || path === "/admin.js" || path === "/api/admin/reviews";
    if (admin) {
      if (!enabled) return send(res,503,"Review administration is not configured.");
      if (!verifyAdmin(req)) {
        if (limited(req,"auth",15,3600000)) return send(res,429,"Too many sign-in attempts.");
        return send(res,401,"Authentication required.","text/plain; charset=utf-8",{"WWW-Authenticate":'Basic realm="Joy Life Care Review Administration", charset="UTF-8"'});
      }
      if (path === "/admin" && req.method === "GET") return send(res,200,adminHtml,baseMime[".html"]);
      if (path === "/admin.js" && req.method === "GET") return send(res,200,adminJs,baseMime[".js"]);
      if (path === "/api/admin/reviews" && req.method === "GET") return json(res,200,{reviews:[...records].reverse()});
      if (path === "/api/admin/reviews" && req.method === "POST") {
        if (!allowedOrigin(req) || req.headers["x-review-admin"]!=="1" || !req.headers["content-type"]?.startsWith("application/json")) return json(res,403,{error:"Invalid moderation request."});
        const {id,action} = await parseBody(req);
        if (!["approve","unpublish","delete"].includes(action) || !records.some(r=>r.id===id)) return json(res,400,{error:"Invalid action or unknown review."});
        commit(action==="delete"?records.filter(r=>r.id!==id):records.map(r=>r.id===id?{...r,status:action==="approve"?"approved":"pending"}:r));
        return json(res,200,{ok:true});
      }
      return send(res,405,"Method not allowed.");
    }
    if (req.method !== "GET" && req.method !== "HEAD") return send(res,405,"Method not allowed.");
    // Strict allowlist prevents exposing review records, server code or configuration.
    let file;
    if (path === "/" || path === "/index.html") file = resolve(root,"index.html");
    else if (["/style.css","/script.js"].includes(path)) file=resolve(root,basename(path));
    else if (/^\/assets\/[a-z0-9-]+\.webp$/.test(path)) file=resolve(root,"assets",basename(path));
    if (!file || !existsSync(file)) return send(res,404,"Not found.");
    const stats=statSync(file);
    res.writeHead(200,{...headers,"Content-Type":baseMime[extname(file)],"Content-Length":stats.size,"Cache-Control":path.startsWith("/assets/")?"public, max-age=86400":"no-cache"});
    if (req.method==="HEAD") res.end(); else createReadStream(file).pipe(res);
  } catch(error) {
    console.error("Request failed:", error.message);
    if (!res.headersSent) json(res,500,{error:"Unable to complete the request. Please contact the company or try again later."});
    else res.end();
  }
});
server.requestTimeout=30000;
server.headersTimeout=15000;
server.listen(port,host,()=>console.log(`Joy Life Care website listening on http://${host}:${port}. Review intake: ${enabled?"enabled":"email fallback (set REVIEW_ADMIN_PASSWORD, minimum 16 characters)"}`));
