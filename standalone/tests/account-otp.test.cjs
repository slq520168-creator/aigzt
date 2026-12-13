const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const {DatabaseSync}=require("node:sqlite"),{execFileSync}=require("node:child_process"),{pathToFileURL}=require("node:url"),{tmpdir}=require("node:os"),{randomUUID}=require("node:crypto");
const standalone=path.join(__dirname,"..");
const read=n=>fs.readFileSync(path.join(standalone,n),"utf8");
let worker;
test.before(async()=>{
 const dir=fs.mkdtempSync(path.join(tmpdir(),"aigzt-auth-tests-"));
 try{
  const built=path.join(dir,"worker.mjs");
  execFileSync(process.execPath,[path.join(standalone,"build.mjs"),built]);
  worker=(await import(pathToFileURL(built))).default;
 }finally{fs.rmSync(dir,{force:true,recursive:true})}
});
function section(text,from,to){const a=text.indexOf(from),b=text.indexOf(to,a+from.length);assert.ok(a>=0&&b>a);return text.slice(a,b)}
const example="fixture@example.invalid",password="Local Pass!23",newPassword="New Local Password!42";
function fixture(){
 const db=new DatabaseSync(":memory:");
 db.exec("CREATE TABLE users(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,passhash TEXT NOT NULL,salt TEXT NOT NULL,created_at INTEGER NOT NULL);CREATE TABLE sessions(tokenhash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),expires_at INTEGER NOT NULL,created_at INTEGER NOT NULL);CREATE TABLE signup_limits(day TEXT,iphash TEXT,used INTEGER NOT NULL,PRIMARY KEY(day,iphash));CREATE TABLE aigzt_admin_disabled_users(user_id TEXT PRIMARY KEY);");
 const D1={prepare(sql){return {bind(...argv){
  const execute=()=>({meta:{changes:Number(db.prepare(sql).run(...argv).changes)}});
  return {first:async()=>db.prepare(sql).get(...argv)??null,run:async()=>execute(),execute};
 }}},async batch(items){
  db.exec("BEGIN");
  try{const results=items.map(item=>item.execute());db.exec("COMMIT");return results}
  catch(error){db.exec("ROLLBACK");throw error}
 }};
 const calls=[],challenges=new Map(),grants=new Map(),id=()=>randomUUID();
 const answer=(data,status=200)=>({status,data});
 const mail={async otp(body){
  calls.push(body);
  const {action,email,purpose,code,challenge,grant}=body;
  const fail=error=>answer({ok:false,error},400);
  if(action==="send"){const challenge=id();challenges.set(challenge,{email,purpose});return answer({ok:true,challenge,expires_in:600,resend_after:60})}
  if(action==="verify"){
   const proof=challenges.get(challenge);
   if(!proof||proof.email!==email||proof.purpose!==purpose||code!=="012345")return fail("invalid_or_expired_code");
   challenges.delete(challenge);
   const grant=id().replaceAll("-","")+id().replaceAll("-","");
   grants.set(grant,proof);
   return answer({ok:true,grant});
  }
  if(action==="redeem"){
   const proof=grants.get(grant);
   if(!proof||proof.email!==email||proof.purpose!==purpose)return fail("invalid_or_expired_grant");
   grants.delete(grant);
   return answer({ok:true});
  }
  assert.fail("unexpected OTP service action: "+action);
 }};
 const env={DB:D1,AIGZT_ADMIN_ACCOUNT_CONTROLS:"1",AIGZT_EMAIL_OTP:mail};
 const origin="https://aigzt.example.invalid";
 const call=(endpoint,body,cookie)=>worker.fetch(new Request(origin+"/api/"+endpoint,{
  method:body?"POST":"GET",headers:{origin,"content-type":"application/json","cf-connecting-ip":"192.0.2.4",...(cookie?{cookie}:{})},
  ...(body?{body:JSON.stringify(body)}:{})
 }),env);
 const send=async (mode,email=example)=>{const res=await call("send-code",{email,mode});assert.equal(res.status,200);return (await res.json()).challenge};
 const register=async (email=example)=>call("register",{email,password,code:"012345",challenge:await send("register",email)});
 return {db,env,call,send,register,calls,challenges,grants};
}
const cookie=res=>res.headers.get("set-cookie")?.split(";")[0];
test("AIGZT uses private OTP binding, exact purpose and trusted IP; no account credentials are passed",async()=>{
 const {call,send,calls}=fixture();
 const proof=await send("register"," FIXTURE@example.invalid ");
 await send("recover");
 const r=await call("register",{email:example,password,code:"012345",challenge:proof});
 assert.equal(r.status,201);
 const data=await r.json();
 assert.ok(data.user.id);assert.equal(Object.hasOwn(data,"grant"),false);
 assert.deepEqual(calls.map(x=>[x.action,x.purpose,x.email]),[["send","register",example],["send","recover",example],["verify","register",example],["redeem","register",example]]);
 assert.equal(calls[0].clientIp,"192.0.2.4");
 for(const c of calls)for(const privateField of ["password","legalVersion","name","mode"])assert.equal(Object.hasOwn(c,privateField),false);
});
test("unconfigured or malformed shared service cannot report a successful send",async()=>{
 const {env,call}=fixture();
 const answerMalformed=()=>({status:200,data:{ok:true}});
 delete env.AIGZT_EMAIL_OTP;
 let r=await call("send-code",{email:example,mode:"recover"});assert.equal(r.status,503);
 env.AIGZT_EMAIL_OTP={otp:async()=>answerMalformed()};
 r=await call("send-code",{email:example,mode:"register"});assert.equal(r.status,502);
});
test("registration, login, recovery and session revocation operate atomically on only the AIGZT account",async()=>{
 const {db,env,call,send,register,calls,challenges}=fixture();
 const registerRes=await register();
 assert.equal(registerRes.status,201);
 const user=(await registerRes.json()).user,registerCookie=cookie(registerRes);
 // Existing login is independent of the shared mail service configuration and keeps case-sensitive passwords.
 const liveBinding=env.AIGZT_EMAIL_OTP;
 delete env.AIGZT_EMAIL_OTP;
 const signedIn=await call("login",{email:"FIXTURE@example.invalid",password});
 assert.equal(signedIn.status,200);
 let r=await call("login",{email:example,password:password.toLowerCase()});
 assert.equal(r.status,401);assert.match((await r.json()).error,/邮箱或密码不正确/);
 r=await call("login",{email:"different@example.invalid",password});
 assert.equal(r.status,401);assert.match((await r.json()).error,/邮箱或密码不正确/);
 env.AIGZT_EMAIL_OTP=liveBinding;
 const other=await register("different@example.invalid");assert.equal(other.status,201);
 const originalHash=db.prepare("SELECT passhash FROM users WHERE id=?").get(user.id).passhash;
 const request=(challenge,code="012345")=>call("reset-password",{email:example,password:newPassword,code,challenge});
 const wrongPurpose=await send("register");
 assert.equal((await request(wrongPurpose)).status,400);
 const challenge=await send("recover");
 assert.equal((await request(challenge,"012346")).status,400);
 const expired=await send("recover");challenges.delete(expired);
 assert.equal((await request(expired)).status,400);
 assert.equal(db.prepare("SELECT passhash FROM users WHERE id=?").get(user.id).passhash,originalHash);
 assert.equal((await call("me",null,registerCookie).then(res=>res.json())).user.id,user.id);
 r=await request(challenge);assert.equal(r.status,200);assert.equal(r.headers.get("set-cookie"),null,"password reset does not clear an unrelated browser cookie");
 assert.notEqual(db.prepare("SELECT passhash FROM users WHERE id=?").get(user.id).passhash,originalHash);
 assert.equal((await request(challenge)).status,400);
 assert.equal(calls.filter(c=>c.action==="redeem"&&c.purpose==="recover").length,1);
 assert.equal((await call("me",null,registerCookie).then(res=>res.json())).user,null);
 assert.equal((await call("me",null,cookie(signedIn)).then(res=>res.json())).user,null);
 assert.ok((await call("me",null,cookie(other)).then(res=>res.json())).user);
 assert.equal((await call("login",{email:example,password})).status,401);
 const relogin=await call("login",{email:example,password:newPassword});
 assert.equal(relogin.status,200);assert.equal((await relogin.json()).user.id,user.id);
});
test("D1 failures roll back account creation and recovery instead of partially saving",async()=>{
 const {db,call,send,register}=fixture();
 db.exec("CREATE TRIGGER fail_session BEFORE INSERT ON sessions BEGIN SELECT RAISE(ABORT, 'test fault'); END;");
 assert.equal((await register()).status,500);
 assert.equal(db.prepare("SELECT count(*) n FROM users").get().n,0);
 assert.equal(db.prepare("SELECT count(*) n FROM signup_limits").get().n,0);
 db.exec("DROP TRIGGER fail_session;");
 const initial=await register();assert.equal(initial.status,201);
 db.exec("CREATE TRIGGER fail_revoke BEFORE DELETE ON sessions BEGIN SELECT RAISE(ABORT, 'test fault'); END;");
 const changed=await call("reset-password",{email:example,password:newPassword,code:"012345",challenge:await send("recover")});
 assert.equal(changed.status,500);
 assert.equal((await call("login",{email:example,password})).status,200);
 assert.equal((await call("login",{email:example,password:newPassword})).status,401);
 assert.ok((await call("me",null,cookie(initial)).then(res=>res.json())).user);
});
test("account dialog returns from recovery to login, not registration, and clears the old proof",()=>{
 const form={elements:{code:{value:"123456"},password:{value:"old-value"}}};
 const out=new Map([["authForm",form]]);
 const S={authRegister:false,authRecovery:true,authChallenge:"previous"};
 const scope={S,clearInterval(){},$:id=>{if(!out.has(id))out.set(id,{setAttribute(k,v){this[k]=v}});return out.get(id)},show(){}};
 vm.runInNewContext(section(read("client.js"),"let authCodeTimer","async function account()")+"\ntoggleAuth();",scope);
 assert.equal(S.authRegister,false);assert.equal(S.authRecovery,false);assert.equal(S.authChallenge,"");
 assert.equal(out.get("authTitle").textContent,"登录");assert.equal(form.elements.code.value,"");assert.equal(form.elements.password.value,"");
});
test("verification errors distinguish invalid proofs, throttling, mail failure and account conflicts",async()=>{
 const scope={Response,response:(body,status,headers)=>Response.json(body,{status,headers})};
 vm.runInNewContext(section(read("worker.js"),"function emailCodeFailure","async function verifyEmailCode")+"\nthis.failure=emailCodeFailure;",scope);
 const cases=[["invalid_or_expired_grant",400,/无效或已过期/],["send_too_frequent",429,/频繁/],["email_send_failed",502,/未能发送/],["email_already_registered",409,/账号记录冲突/]];
 for(const [code,status,message] of cases){
  const result=scope.failure({message:code,retryAfter:32},"send");assert.equal(result.status,status);
  assert.match((await result.json()).error,message);
  assert.equal(result.headers.get("retry-after"),status===429?"32":null);
 }
});

test("failed logins back off only for the same account and network, without sending mail",async()=>{
 const {call,register,db,calls,env}=fixture();
 db.exec(read("migrations/20261213-login-failure-backoff.sql"));
 assert.equal((await register()).status,201);
 const alt=(address,pass,ip)=>worker.fetch(new Request("https://aigzt.example.invalid/api/login",{
  method:"POST",headers:{origin:"https://aigzt.example.invalid","content-type":"application/json","cf-connecting-ip":ip},
  body:JSON.stringify({email:address,password:pass})
 }),env);
 const mark=calls.length;
 for(let i=0;i<6;i++)assert.equal((await call("login",{email:example,password:"incorrect-password"})).status,401);
 let r=await call("login",{email:example,password});
 assert.equal(r.status,429);assert.ok(Number(r.headers.get("retry-after"))>0);
 assert.equal((await alt(example,password,"192.0.2.5")).status,200);
 assert.equal((await call("login",{email:"different@example.invalid",password})).status,401);
 assert.equal(calls.length,mark);
 assert.equal(db.prepare("SELECT COUNT(*) n FROM login_failure_backoff WHERE fingerprint LIKE '%@%'").get().n,0);
 db.exec("UPDATE login_failure_backoff SET expires_at=1");
 assert.equal((await call("login",{email:example,password})).status,200);
});
