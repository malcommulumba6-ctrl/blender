import cv2,numpy as np,sys
a=cv2.imread('art/steel_1.png').astype('float32'); g=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY)
top=np.array([(68,694),(150,634),(240,588),(400,506),(560,425),(720,344),(880,263)],'float32'); bot=np.array([(68,696),(160,690),(250,672),(400,615),(560,527),(720,446),(900,350)],'float32')
def along(P,n):
    s=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; q=np.linspace(0,s[-1],n); return np.stack([np.interp(q,s,P[:,0]),np.interp(q,s,P[:,1])],1)
W,H=1500,132; u=np.linspace(.0,.60,W); T=along(top,1000); B=along(bot,1000); ti=(u*999).astype(int); k=np.linspace(.05,.95,H)[:,None]
X=(T[ti,0][None]*(1-k)+B[ti,0][None]*k).astype('float32'); Y=(T[ti,1][None]*(1-k)+B[ti,1][None]*k).astype('float32'); s=cv2.remap(g,X,Y,cv2.INTER_CUBIC)
s=(s-np.percentile(s,1))/(np.percentile(s,99.3)-np.percentile(s,1)); s=np.clip(s,0,1)**.92; cv2.imwrite('/home/user/blender/samurai-ink/v2/img/steel.png',(s*255).astype('uint8')); cv2.imwrite('steel_v.png',(s*255).astype('uint8'))
