const base='https://huggingface.co/csukuangfj/sherpa-onnx-streaming-zipformer-zh-14M-2023-02-23/resolve/204ad334e2e683fd295359930cc16fc0432a23ac/';
const build=(file,size,sha256)=>({path:'mandarin/'+file,url:base+file,size,sha256});
export const mandarinAssets=Object.freeze([
 {
  path:'mandarin/sherpa-onnx-wasm-main-asr.wasm',
  url:'https://cdn.jsdelivr.net/npm/speech-asr@1.1.6/dist/lib/sherpa-onnx-wasm-main-asr.wasm',
  size:11840286,sha256:'36486d8642ffa6c6499d7f8e7c8cd567556ad9d2fd7c2879741037c9c696295a'
 },
 build('encoder-epoch-99-avg-1.int8.onnx',21621684,'1c556ea57cec304e55ec4b72e52c1cc098bb01476ed7d90f3de939fe126487b1'),
 build('decoder-epoch-99-avg-1.int8.onnx',1888682,'22f123bb8cba9b38974b3df18a3f45e7081f4985ebb2e075d9f21f618c468bbf'),
 build('joiner-epoch-99-avg-1.int8.onnx',1795562,'a7cf9d82757bdcf786059454495a9ca95e4bd7347f72473fc08d794475c36169'),
 build('tokens.txt',48697,'8b294db9045d6e5f94647f4c1eec1af4da143a75053c399611444b378ff966ac')
].map(Object.freeze));
