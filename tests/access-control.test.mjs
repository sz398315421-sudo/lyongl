import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {webcrypto} from 'node:crypto';

const source = await readFile(new URL('../docs/access-control.js', import.meta.url), 'utf8');
const accessPassword = process.env.PORTFOLIO_TEST_PASSWORD;
const revokedPassword = process.env.PORTFOLIO_REVOKED_PASSWORD;
const sessionKey = source.match(/const sessionKey = '([^']+)'/)[1];
function fixture(route, {stored = false, legacyStored = false, storageBlocked = false, crypto = webcrypto} = {}) {
  const events = {}, windowEvents = {}, fields = {};
  const root = {dataset: {}};
  const nodes = {};
  const node = id => nodes[id] ??= {hidden:false,open:id==='access-gate',value:'',textContent:'',attributes:{},
    addEventListener(type, fn) { fields[`${id}:${type}`] = fn; },
    querySelector() { return node('access-submit'); },
    matches() { return this.modal; }, close() { this.open = this.modal = false; },
    showModal() { this.open = this.modal = true; }, focus() {}, select() {},
    setAttribute(k,v) { this.attributes[k]=v; }, removeAttribute(k) { delete this.attributes[k]; }};
  let ready = false;
  const session = new Map();
  if (stored) session.set(sessionKey, 'granted');
  if (legacyStored) for (const version of ['v1', 'v2']) session.set(`yongle:portfolio-access:${version}`, 'granted');
  const location = new URL(route, 'https://lyongl.xyz');
  const document = {documentElement:root,
    getElementById:id => ready ? node(id) : null,
    addEventListener:(type,fn)=>events[type]=fn,
    dispatchEvent:event=>events[event.type]?.(event)};
  const window = {crypto, addEventListener:(type,fn)=>windowEvents[type]=fn};
  const sessionStorage = {getItem(key) { if(storageBlocked)throw Error(); return session.get(key) ?? null; },
    setItem(key,value) { if(storageBlocked)throw Error(); session.set(key,value); }};
  runInNewContext(source, {document,window,location,sessionStorage,URL,Event,TextEncoder,Uint8Array});
  ready = true; events.DOMContentLoaded();
  return {root,window,location,node,events,windowEvents,
    submit(value) { node('access-password').value=value;return fields['access-form:submit']({preventDefault(){}}); }};
}

test('only exploration and its experiment trees are public', () => {
  for (const route of ['/explore/','/explore','/explore/index.html','/#explore','/index.html#explore','/adas/','/adas/privacy.html',
    '/adas/vehicle-library/','/luyoupu/','/danmugame/','/game-demo2/','/xszw','/xszw/','/xszw/index.html']) {
    const f=fixture(route);assert.equal(f.root.dataset.access,'open',route);assert.equal(f.node('access-gate').hidden,true);
  }
  for (const route of ['/','/#home','/#about','/#work','/#project/hongqi','/about/','/projects/',
    '/projects/hongqi/','/projects/hongqi/#explore','/explore-private/','/explore/private/','/adas-private/','/xszw-private/','/unseen-engine/']) {
    const f=fixture(route);assert.equal(f.root.dataset.access,'locked',route);assert.equal(f.node('access-gate').modal,true);
  }
});

test('wrong or empty passwords stay locked', async () => {
  const f=fixture('/projects/hongqi/');
  for (const value of ['', '1234', 'incorrect-password']) {
    await f.submit(value);assert.equal(f.root.dataset.access,'locked');assert.ok(f.node('access-error').textContent);
    assert.equal(f.node('access-password').disabled || false, false);
  }
});

test('the supplied deployment password unlocks the original deep link', {skip:!accessPassword}, async () => {
  const f=fixture('/projects/hongqi/');let notified=false;f.events['portfolio:unlocked']=()=>notified=true;
  await f.submit(accessPassword);assert.equal(f.root.dataset.access,'open');assert.equal(f.node('access-gate').open,false);
  assert.equal(f.location.pathname,'/projects/hongqi/');assert.equal(notified,true);
  assert.equal(f.node('access-password').value,'');
});

test('session unlock survives reload', () => {
  assert.equal(fixture('/about/',{stored:true}).root.dataset.access,'open');
});

test('the previous password session no longer grants access', () => {
  assert.equal(fixture('/about/',{legacyStored:true}).root.dataset.access,'locked');
});

test('the revoked password no longer unlocks private pages', {skip:!revokedPassword}, async () => {
  const f=fixture('/projects/');await f.submit(revokedPassword);
  assert.equal(f.root.dataset.access,'locked');
  assert.match(f.node('access-error').textContent,/不正确/);
});

test('storage denial still permits this document to unlock', {skip:!accessPassword}, async () => {
  const f=fixture('/',{storageBlocked:true});await f.submit(accessPassword);assert.equal(f.root.dataset.access,'open');
  assert.equal(f.window.portfolioAccess.canView('/projects/'),true);
});

test('missing or failed cryptography stays locked and restores the form controls', async () => {
  for (const crypto of [undefined, {subtle:{importKey:async()=>{throw new Error('unavailable');}}}]) {
    const f=fixture('/',{crypto:crypto || null});await f.submit('test-password');
    assert.equal(f.root.dataset.access,'locked');
    assert.match(f.node('access-error').textContent,/暂不可用/);
    assert.equal(f.node('access-password').disabled,false);
    assert.equal(f.node('access-submit').disabled,false);
  }
});

test('repeated submits do not start concurrent password derivations', async () => {
  let release, calls=0;
  const f=fixture('/',{crypto:{subtle:{importKey:()=>new Promise(resolve=>{calls++;release=resolve;}),deriveBits:async()=>new ArrayBuffer(32)}}});
  const pending=f.submit('test-password');await f.submit('test-password');
  assert.equal(calls,1);assert.equal(f.node('access-submit').disabled,true);
  release({});await pending;assert.equal(f.node('access-submit').disabled,false);
});

test('deployed verifier does not contain the supplied plaintext password', {skip:!accessPassword}, () => {
  assert.ok(!source.includes(accessPassword));
});

test('switching from public hashes back to private routes locks again without granting access', () => {
  const f=fixture('/#explore');f.location.hash='#about';f.windowEvents.hashchange();
  assert.equal(f.root.dataset.access,'locked');
  f.location.hash='#explore';f.windowEvents.hashchange();assert.equal(f.root.dataset.access,'open');
  assert.equal(f.window.portfolioAccess.canView('/about/'),false);
});

test('courtyard frame responds when the parent unlocks the shared tab session', () => {
  const f=fixture('/unseen-engine/');f.windowEvents.storage({key:sessionKey,newValue:'granted'});
  assert.equal(f.root.dataset.access,'open');assert.equal(f.node('access-gate').open,false);
});

test('every portfolio document locks before other scripts; public products are untouched', async () => {
  const root=new URL('../docs/',import.meta.url);
  const projects=await readdir(new URL('projects/',root),{withFileTypes:true});
  for (const route of ['index.html','about/index.html','explore/index.html','projects/index.html','unseen-engine/index.html',
    ...projects.filter(p=>p.isDirectory()).map(p=>`projects/${p.name}/index.html`)]) {
    const html=await readFile(new URL(route,root),'utf8');
    assert.match(html,/<html[^>]+data-access="locked"/);
    assert.equal((html.match(/id="access-gate"/g)||[]).length,1,route);
    assert.ok(html.indexOf('/access-control.js?')<html.indexOf('</head>'));
  }
  for (const route of ['adas/index.html','adas/privacy.html','luyoupu/index.html','danmugame/index.html','game-demo2/index.html','xszw/index.html']) {
    assert.doesNotMatch(await readFile(new URL(route,root),'utf8'),/access-control|access-gate/);
  }
});
