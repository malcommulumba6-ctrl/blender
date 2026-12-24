from PIL import Image, ImageDraw, ImageFont
import os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
F=lambda s,i=False: (lambda f:(f.set_variation_by_axes([600]),f)[1])(ImageFont.truetype(f"{R}/fonts/CormorantGaramond{'-Italic' if i else ''}-VF.ttf",s))
S=[('2','1  The cut','0:00-0:05.7 · extreme close-up','A black page is slashed open: his eyes'),('8.2','2  The samurai','0:05.7-0:09.5 · full, slow push in','He stands among the swords of the beaten'),
('10.3','3  A hundred duels','0:09.5-0:14.3 · fast tracking','Three shadow fighters, one stroke each'),('18.4','4  The climb','0:14.3-0:19.1 · pulls out and up','Alone, toward the temple at the peak'),
('22.3','5  The last master','0:19.1-0:23.6 · wide, camera still','An old man, sweeping'),('25.5','6  The breath','0:23.6-0:26.4 · close, sound fades out','Hand on the hilt. One petal falls'),
('33.4','7  The stop','0:26.4-0:36 · close, then silence','The blade halts. The old man smiles'),('42.4','8  The sword laid down','0:36-0:43.5 · wide','He bows. The petal rests on the blade')]
w,h,g=520,924,36; W=g+4*(w+g); H=150+2*(h+170)
im=Image.new('RGB',(W,H),(242,236,222)); d=ImageDraw.Draw(im)
d.text((g,34),'The Greatest Samurai in China',font=F(68),fill=(25,22,20)); d.text((W-g,62),'Storyboard · 43 s · 9:16',font=F(38,True),fill=(90,80,72),anchor='ra')
for i,(t,a,b,c) in enumerate(S):
    x=g+(i%4)*(w+g); y=140+(i//4)*(h+170)
    im.paste(Image.open(f'{R}/stills/t_{t}.jpg').resize((w,h),Image.LANCZOS),(x,y)); d.rectangle((x,y,x+w-1,y+h-1),outline=(170,158,140))
    d.text((x,y+h+8),a,font=F(38),fill=(25,22,20)); d.text((x,y+h+54),b,font=F(28),fill=(150,40,30)); d.text((x,y+h+90),c,font=F(30,True),fill=(60,54,50))
im.save(f'{R}/storyboard.jpg',quality=92)
