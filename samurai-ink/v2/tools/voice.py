import torch,soundfile as sf,time,os,sys
torch.set_num_threads(int(os.environ.get('TH','4')))
from qwen_tts import Qwen3TTSModel
from huggingface_hub import snapshot_download as d
from lines import L
m=Qwen3TTSModel.from_pretrained(d('Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice',local_files_only=True),device_map='cpu',dtype=torch.bfloat16,attn_implementation='sdpa')
os.makedirs('vo',exist_ok=True); ids=sys.argv[2].split(',') if len(sys.argv)>2 else [x[0] for x in L]
for sd in map(int,sys.argv[1].split(',')):
    for i,t,ins in L:
        f=f'vo/{i}_{sd}.wav'
        if i not in ids or os.path.exists(f): continue
        torch.manual_seed(sd*31+ord(i)); w,sr=m.generate_custom_voice(text=t,language='English',speaker='Uncle_Fu',instruct=ins); sf.write(f,w[0],sr); print(i,sd,round(len(w[0])/sr,2),flush=True)
print('VO-DONE',flush=True)
