import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../analytics.js',import.meta.url),'utf8');
function run({origin='https://basehc.github.io',path='/',nav={},choice=null,fail=false}={}) { const calls=[]; runInNewContext(source,{location:{origin,pathname:path},navigator:nav,window:{},localStorage:{getItem(key){assert.equal(key,'basehc.analytics.v1');if(fail)throw Error('blocked');return choice;}},fetch:(...args)=>{calls.push(args);return Promise.resolve();}});return calls; }
const calls=run(); assert.equal(calls.length,1); assert.equal(calls[0][0],'https://basehc-readership.yinhengchuang.workers.dev/collect/home'); assert.equal(calls[0][1].method,'POST'); assert.equal(calls[0][1].credentials,'omit'); assert.equal(calls[0][1].referrerPolicy,'no-referrer');
assert.equal(run({path:'/notes/'})[0][0],'https://basehc-readership.yinhengchuang.workers.dev/collect/other');
for (const x of [{choice:'no'},{nav:{globalPrivacyControl:true}},{nav:{doNotTrack:'1'}},{nav:{doNotTrack:'yes'}},{nav:{webdriver:true}},{fail:true},{origin:'http://localhost'},{path:'/hidden/'}]) assert.equal(run(x).length,0);
console.log('analytics privacy checks passed');