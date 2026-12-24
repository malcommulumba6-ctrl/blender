# img.py id[:seed] ...  → img/<id>_<seed>.png  (SDXL base + Lightning 8-step LoRA, CPU bf16)
import torch,sys,time,os
torch.set_num_threads(4)
from diffusers import StableDiffusionXLPipeline,AutoencoderKL,EulerDiscreteScheduler
from huggingface_hub import snapshot_download as d, hf_hub_download as h
from shots2 import ST
S=[('graves','a vast field of hundreds of swords stuck upright in the ground like gravestones, no people, thick fog, dead tree, crows'),
('swing','a samurai in a straw hat leaping through the air, swinging a katana overhead, tattered cloak flying, violent motion, ink splatter, side view'),
('kneel','side view of a man in a tattered cloak on his knees, bowing with his forehead and hands on the ground, straw hat lying beside him, misty courtyard'),
('sword','a katana sword blade planted in the snow, thin steel blade, round guard, wrapped handle on top, plum blossom branch above, sunrise, mist')]
from PIL import Image
NEG=None
L=dict(local_files_only=True)
import glob
snap=lambda r:glob.glob(f"hf/hub/models--{r.replace('/','--')}/snapshots/*")[0]
b=snap('stabilityai/stable-diffusion-xl-base-1.0')
vae=AutoencoderKL.from_pretrained(snap('madebyollin/sdxl-vae-fp16-fix'),torch_dtype=torch.float32)
p=StableDiffusionXLPipeline.from_pretrained(b,vae=vae,torch_dtype=torch.bfloat16,variant='fp16',use_safetensors=True)
p.vae.to(torch.float32); p.vae.enable_tiling(); p.vae.enable_slicing()
p.scheduler=EulerDiscreteScheduler.from_config(p.scheduler.config,timestep_spacing='trailing')
p.load_lora_weights(h('ByteDance/SDXL-Lightning','sdxl_lightning_8step_lora.safetensors',**L)); p.fuse_lora()
p.load_ip_adapter(snap('h94/IP-Adapter'),subfolder='sdxl_models',weight_name='ip-adapter_sdxl_vit-h.safetensors',image_encoder_folder='models/image_encoder',local_files_only=True)
p.set_ip_adapter_scale({'up':{'block_0':[0.0,float(os.environ.get('IP','1.0')),0.0]}})
R=[Image.open(f'ref/{k}.png').resize((224,532)).crop((0,a,224,a+224)) for k,a in (('02',120),('10',200),('12',150),('20',60),('22',200),('00',120))]
with torch.inference_mode(): EMB=p.prepare_ip_adapter_image_embeds([R],None,'cpu',1,False)
p.image_encoder=None; import gc; gc.collect()
p.set_progress_bar_config(disable=True)
os.makedirs('art',exist_ok=True); D=dict(S); print('LOADED',flush=True)
for a in sys.argv[1:]:
    i,_,s=a.partition(':'); s=int(s or 1); k=i; f=f'art/{k}_r{s}.png'
    if os.path.exists(f): continue
    t=time.time(); g=torch.Generator().manual_seed(s*777+list(D).index(k))
    with torch.inference_mode():
        lat=p(prompt=D[k]+', '+ST,negative_prompt=NEG,num_inference_steps=8,guidance_scale=float(os.environ.get("G","1.0")),width=768,height=1344,generator=g,output_type='latent',ip_adapter_image_embeds=EMB).images
        x=p.vae.decode(lat.float()/p.vae.config.scaling_factor,return_dict=False)[0]
    p.image_processor.postprocess(x)[0].save(f); print(k,s,round(time.time()-t),'s',flush=True)
print('IMG-DONE',flush=True)
