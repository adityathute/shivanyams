import { JsonZip } from "./zip.mjs";

let zip=new JsonZip();
let busy=false;
self.onmessage=async ({data})=>{
  if(busy)return;
  busy=true;
  try{
    if(data?.type==="batch"){
      if(!Array.isArray(data.documents)||!data.documents.length||data.documents.length>20)throw new Error("Invalid export batch.");
      for(const item of data.documents){
        await zip.add(item.name,item.document);
        self.postMessage({type:"progress",count:zip.names.size});
      }
      self.postMessage({type:"batch-done",count:zip.names.size});
    }else if(data?.type==="finish"){
      const blob=zip.finish(data.total);
      self.postMessage({type:"ready",blob});
    }else throw new Error("Invalid export command.");
  }catch(error){
    zip=new JsonZip();
    self.postMessage({type:"error",message:error instanceof Error?error.message:"ZIP creation failed."});
  }finally{busy=false;}
};
