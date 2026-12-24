import torch,sys,os,glob,numpy as np
from PIL import Image,ImageFilter
from transformers import AutoImageProcessor,AutoModelForDepthEstimation
torch.set_num_threads(int(os.environ.get('TH','2')))
r='depth-anything/Depth-Anything-V2-Small-hf'; P=AutoImageProcessor.from_pretrained(r); M=AutoModelForDepthEstimation.from_pretrained(r).eval()
O='/home/user/blender/samurai-ink/v2/'
for a_ in sys.argv[1:]:
    n,f=a_.split('=')
    im=Image.open(f).convert('RGB'); im=im.crop((0,0,768,{'empty':1316,'graves':1312,'court':1306,'kneel':1310}.get(n,1344))).resize((768,1344),Image.LANCZOS); a=np.asarray(im,np.float32)/255; L=a@np.array([.3,.59,.11],np.float32); sat=(a[...,0]-a[...,2])/(a[...,0]+.05); base=np.median(sat[L>np.percentile(L,45)])
    w,b=np.percentile(L,98.5),np.percentile(L,.6); l=np.clip((L-b)/(w-b),0,1); l=l**1.32; l=l*l*(3-2*l)*.45+l*.55; gl=np.clip((sat-max(base,.26)-.10)/.24,0,1)*np.clip((L-.22)/.25,0,1)      # paper → white, deepest ink → black, gold light → its own channel
    import cv2; gl=cv2.GaussianBlur(gl.astype('float32'),(0,0),1.6); gl=np.where(gl<.12,0,gl); g=Image.fromarray((l*255).astype('uint8')); G=Image.fromarray((gl*255).astype('uint8'))
    for cx,cy,rr in {'moon':[(.767,.137,.178)],'legend':[(.40,.15,.187)],'empty':[(.48,.228,.092)],'peak':[(.51,.212,.122)],'sword':[(.755,.375,.105)]}.get(n,[]):
        yy,xx=np.mgrid[0:1344,0:768]; dd=np.hypot(xx-cx*768,yy-cy*1344)/(rr*768); L0=np.clip((L-b)/(w-b),0,1); di=np.clip((1.02-dd)/.04,0,1); ink=np.clip((.46-L0)/.12,0,1)      # branches crossing the moon stay ink
        q=L0[(dd<.95)&(L0>.46)]; cr=np.clip((L0-np.percentile(q,3))/(np.percentile(q,90)-np.percentile(q,3)+.04),0,1); cr=cv2.GaussianBlur(cr.astype('float32'),(0,0),1.2); face=(.80+.20*cr)*(1-.10*np.clip(dd,0,1)**4)
        night=.40+.60*np.exp(-np.clip(dd-1,0,9)/({'moon':1.5,'legend':1.3,'empty':3.4,'peak':2.4,'sword':60,'tree':60}[n])); l=l*night; l=l*(1-di*(1-ink))+face*di*(1-ink); gl=np.maximum(gl*(1-di),di*(1-ink)*(.72+.28*cr)); gl=np.maximum(gl,(1-di)*.34*np.exp(-np.clip(dd-1,0,9)/.42)*np.clip(l*1.3,0,1))
    if n in('sword','tree','kneel'): yy=np.mgrid[0:1344,0:768][0]/1344; gl=np.maximum(gl,np.clip(1-yy/.72,0,1)**.8*np.clip((l-.30)/.45,0,1)*(.60 if n!='kneel' else .34))      # dawn
    g=Image.fromarray((l*255).astype('uint8')); G=Image.fromarray((np.clip(gl,0,1)*255).astype('uint8'))
    B=g.resize((1080,1890),Image.LANCZOS); Image.merge('RGB',(B,G.resize((1080,1890),Image.BICUBIC),B)).save(O+f'img/{n}.jpg',quality=93,subsampling=0)
    with torch.inference_mode(): d=M(**P(images=g.convert('RGB'),return_tensors='pt')).predicted_depth[0].numpy()
    d=(d-np.percentile(d,1))/(np.percentile(d,99)-np.percentile(d,1)); D=Image.fromarray((np.clip(d,0,1)*255).astype('uint8')).resize((384,672),Image.BICUBIC)
    D=D.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(5)); D.save(O+f'depth/{n}.png'); print(n,'ok')
