// The adapters operate on local tensors only. Models and runtime are loaded by the existing runner.
export function validateLocalChat(value,vision=false){
 if(!value||!Array.isArray(value.messages)||!value.messages.length)throw Error('请提供聊天内容');
 const messages=value.messages.map(row=>{
  if(!['user','assistant','system'].includes(row?.role))throw Error('不支持该消息角色');
  if(typeof row.content!=='string')throw Error('只接收文本消息');
  return {role:row.role,content:row.content};
 });
 if(messages.at(-1).role!=='user'||!messages.at(-1).content.trim())throw Error('请输入本次问题');
 if(value.image!==undefined&&!vision)throw Error('该文本模型不支持图片');
 if(vision&&(!(value.image instanceof Blob)||!/^image\/(png|jpeg|webp)$/.test(value.image.type)||!value.image.size))throw Error('请选择本机图片');
 const maxNewTokens=value.maxNewTokens??256;
 if(!Number.isInteger(maxNewTokens)||maxNewTokens<1)throw Error('输出长度无效');
 return {messages,thinking:value.thinking===true,maxNewTokens,...(vision?{image:value.image}:{})};
}
export function createLocalChatDefinitions({load,report,decodeImage,lowMemoryQwen=false}){
 const qwen='onnx-community/Qwen3-0.6B-ONNX',smol='HuggingFaceTB/SmolVLM-256M-Instruct';
 return {
  qwen3_06b:{
   backends:['wasm'],validate:validateLocalChat,
   async open(device,progress){
    const {pipeline,TextStreamer}=await load('qwen3_06b',progress);
    progress({phase:'model-loading'});
    const engine=await pipeline('text-generation',qwen,{revision:'79346d370dfae34801d26993fda9ae2372900fd0',device,dtype:'q8',...(lowMemoryQwen?{session_options:{enableCpuMemArena:false,enableMemPattern:false,graphOptimizationLevel:'basic',executionMode:'sequential'}}:{progress_callback:report(progress)})});
    return {async run({messages,thinking,maxNewTokens},emit){
     emit({phase:'text-inference'});
     const prompt=engine.tokenizer.apply_chat_template(messages,{tokenize:false,add_generation_prompt:true,enable_thinking:thinking});
     let text='';
     const streamer=new TextStreamer(engine.tokenizer,{skip_prompt:true,skip_special_tokens:true,callback_function:s=>{text+=s;emit({phase:'delta',text:s})}});
     const output=await engine(prompt,{max_new_tokens:maxNewTokens,return_full_text:false,do_sample:false,streamer});
     const result=String(output?.[0]?.generated_text||text).trim();
     if(!result)throw Error('本机模型没有返回文字');
     return {text:result,device};
    }};
   }
  },
  smolvlm256:{
   backends:['wasm'],validate:v=>validateLocalChat(v,true),
   async open(device,progress){
    const {AutoProcessor,AutoModelForVision2Seq,RawImage,TextStreamer}=await load('smolvlm256',progress);
    const options={revision:'d039ab0d4b9311b617e8ffec1d06c8464364aeb3',progress_callback:report(progress)};
    const processor=await AutoProcessor.from_pretrained(smol,options);
    const model=await AutoModelForVision2Seq.from_pretrained(smol,{...options,device,dtype:'q8'});
    return {async run({messages,image,maxNewTokens},emit){
     emit({phase:"vision-inference"});
     const pixels=await decodeImage(RawImage,image);
     const chat=messages.map((m,i)=>({role:m.role,content:[...(i===messages.length-1?[{type:'image'}]:[]),{type:'text',text:m.content}]}));
     const prompt=processor.apply_chat_template(chat,{add_generation_prompt:true});
     const inputs=await processor(prompt,[pixels],{do_image_splitting:false});
     let text='';
     const streamer=new TextStreamer(processor.tokenizer,{skip_prompt:true,skip_special_tokens:true,callback_function:s=>{text+=s;emit({phase:'delta',text:s})}});
     await model.generate({...inputs,max_new_tokens:maxNewTokens,do_sample:false,streamer});
     if(!text.trim())throw Error('本机视觉模型没有返回文字');
     return {text:text.trim(),device};
    }};
   }
  }
 };
}
