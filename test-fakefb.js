/* Test için sahte Firebase v8 (auth + database) — window.__DB, window.__UID */
(function(){
var DB=window.__DB=window.__DB||{},L=[],TS={".sv":"timestamp"},kc=0;
function P(p){return String(p||"").split("/").filter(Boolean)}
function get(p){var o=DB;for(var s of P(p)){if(o==null||typeof o!=="object")return null;o=o[s]}return o===undefined?null:o}
function res(v){if(v&&typeof v==="object"){if(v[".sv"])return Date.now();if(Array.isArray(v)){var a={};v.forEach(function(x,i){if(x!=null)a[i]=res(x)});return a}var o={};for(var k in v){var r=res(v[k]);if(r!=null)o[k]=r}return Object.keys(o).length?o:null}return v}
function put(p,v){if(v&&v[".sv"]&&typeof v[".sv"]==="object")v=(+get(p)||0)+v[".sv"].increment;v=res(v);var s=P(p);if(!s.length){window.__DB=DB=v||{};return}var o=DB;for(var i=0;i<s.length-1;i++){if(o[s[i]]==null||typeof o[s[i]]!=="object")o[s[i]]={};o=o[s[i]]}if(v==null)delete o[s[s.length-1]];else o[s[s.length-1]]=v}
function fire(){setTimeout(function(){L.slice().forEach(function(l){l.r._emit(l)})},0)}
function Snap(key,v,ord){this.key=key;this._v=v==null?null:JSON.parse(JSON.stringify(v));this._o=ord}
Snap.prototype.val=function(){return this._v};Snap.prototype.exists=function(){return this._v!=null};
Snap.prototype.child=function(c){var v=this._v;P(c).forEach(function(s){v=v&&typeof v==="object"?v[s]:null});return new Snap(P(c).pop(),v)};
Snap.prototype.numChildren=function(){return this._v&&typeof this._v==="object"?Object.keys(this._v).length:0};
Snap.prototype.forEach=function(f){var v=this._v||{},ks=this._o||Object.keys(v);for(var k of ks){if(f(new Snap(k,v[k])))return true}return false};
Snap.prototype.hasChild=function(c){return this.child(c).exists()};
function Ref(p,q){this._p=P(p).join("/");this._q=q||{};this.key=P(p).pop()||null}
Ref.prototype.child=function(c){return new Ref(this._p+"/"+c)};
Ref.prototype.parent=null;
["orderByChild","orderByKey","orderByValue","equalTo","limitToLast","limitToFirst","startAt","endAt"].forEach(function(m){Ref.prototype[m]=function(a){var q=Object.assign({},this._q);q[m]=a===undefined?true:a;return new Ref(this._p,q)}});
Ref.prototype._val=function(){var v=get(this._p),q=this._q;if(!q||!Object.keys(q).length||!v||typeof v!=="object")return{v:v};
  var ks=Object.keys(v),c=q.orderByChild,f=function(k){return c?(v[k]&&typeof v[k]==="object"?String(c).split("/").reduce(function(o,s){return o==null?undefined:o[s]},v[k]):undefined):k};
  if(q.equalTo!==undefined)ks=ks.filter(function(k){return f(k)===q.equalTo});
  if(q.startAt!==undefined)ks=ks.filter(function(k){var x=f(k);return x!=null&&x>=q.startAt});
  if(q.endAt!==undefined)ks=ks.filter(function(k){var x=f(k);return x!=null&&x<=q.endAt});
  ks.sort(function(a,b){var x=f(a),y=f(b);return x<y?-1:x>y?1:0});
  if(q.limitToLast)ks=ks.slice(-q.limitToLast);if(q.limitToFirst)ks=ks.slice(0,q.limitToFirst);
  var o={};ks.forEach(function(k){o[k]=v[k]});return{v:ks.length?o:null,o:ks}};
Ref.prototype.once=function(ev,cb){var r=this._val(),s=new Snap(this.key,r.v,r.o);if(cb)cb(s);return Promise.resolve(s)};
Ref.prototype.toString=function(){return "https://f.x/"+this._p};Object.defineProperty(Ref.prototype,"root",{get:function(){return new Ref("")}});
Ref.prototype.on=function(ev,cb,err){var l={r:this,ev:ev,cb:cb,seen:null};L.push(l);this._emit(l,true);return cb};
Ref.prototype._emit=function(l,ilk){var r=this._val(),v=r.v,js=JSON.stringify(v);
  if(l.ev==="value"){if(js!==l.seen){l.seen=js;var s=new Snap(this.key,v,r.o);setTimeout(function(){l.cb(s)},0)}return}
  var old=l.seen?JSON.parse(l.seen):{},cur=v||{};l.seen=js;
  if(l.ev==="child_added")Object.keys(cur).forEach(function(k){if(!(k in (old||{})))setTimeout(function(){l.cb(new Snap(k,cur[k]))},0)});
  if(l.ev==="child_changed")Object.keys(cur).forEach(function(k){if(old&&k in old&&JSON.stringify(old[k])!==JSON.stringify(cur[k]))setTimeout(function(){l.cb(new Snap(k,cur[k]))},0)});
  if(l.ev==="child_removed")Object.keys(old||{}).forEach(function(k){if(!(k in cur))setTimeout(function(){l.cb(new Snap(k,old[k]))},0)})};
Ref.prototype.off=function(){var p=this._p,q=JSON.stringify(this._q);L=L.filter(function(l){return l.r._p!==p||JSON.stringify(l.r._q)!==q})}; /* gerçek kitaplık gibi: yalnız aynı sorgunun dinleyicisi */
Ref.prototype.set=function(v){put(this._p,v);fire();return Promise.resolve()};
Ref.prototype.remove=function(){put(this._p,null);fire();return Promise.resolve()};
Ref.prototype.update=function(o){var b=this._p;Object.keys(o).forEach(function(k){put((b?b+"/":"")+k,o[k])});fire();return Promise.resolve()};
Ref.prototype.push=function(v){var k=("-K"+(Date.now()).toString(36)+(kc++).toString(36).padStart(4,"0")).padEnd(20,"0"),r=new Ref(this._p+"/"+k);var p=v!==undefined?r.set(v):Promise.resolve();r.then=function(a,b){return p.then(function(){return r}).then(a,b)};r.catch=function(b){return p.catch(b)};return r};
Ref.prototype.transaction=function(f){var nv=f(get(this._p));if(nv!==undefined)put(this._p,nv);fire();var s=new Snap(this.key,get(this._p));return Promise.resolve({committed:true,snapshot:s})};
Ref.prototype.onDisconnect=function(){return{set:function(){return Promise.resolve()},remove:function(){return Promise.resolve()},update:function(){return Promise.resolve()},cancel:function(){return Promise.resolve()}}};
Ref.prototype.toString=function(){return "fake:/"+this._p};
var dbObj={ref:function(p){return new Ref(p||"")},goOnline:function(){},goOffline:function(){}};
var U={uid:window.__UID||"U1",email:"test@x",displayName:"Test",getIdToken:function(){return Promise.resolve("tok")},getIdTokenResult:function(){return Promise.resolve({claims:{}})}};
var authObj={currentUser:U,onAuthStateChanged:function(cb){setTimeout(function(){cb(U)},0);return function(){}},signOut:function(){return Promise.resolve()},setPersistence:function(){return Promise.resolve()},
  signInWithEmailAndPassword:function(){return Promise.resolve({user:U})},createUserWithEmailAndPassword:function(){return Promise.resolve({user:U})},sendPasswordResetEmail:function(){return Promise.resolve()},useDeviceLanguage:function(){}};
var fb=window.firebase={initializeApp:function(){return{}},apps:[{}],app:function(){return{}},auth:function(){return authObj},database:function(){return dbObj}};
fb.auth.Auth={Persistence:{LOCAL:"local",SESSION:"session",NONE:"none"}};fb.auth.EmailAuthProvider={credential:function(){return{}}};
fb.database.Reference=Ref;fb.database.ServerValue={TIMESTAMP:TS,increment:function(n){return{".sv":{increment:n}}}};
// .info/connected
})();
