"""Render six 12-second chapters with the local catalog and licensed Inter font.
Requires Chromium, Python Playwright and FFmpeg with libx264."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,html,json,os,subprocess,tempfile
from concurrent.futures import ThreadPoolExecutor
items=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {modules} from './src/data.js';import {workflows} from './src/workflows.js';import {chaptersFor} from './src/tours.js';
console.log(JSON.stringify(modules.map((m,i)=>[m[0],m[1],chaptersFor(m,workflows[i])])));
"""]))
skin="""<style>
@font-face{font-family:Inter;src:url(data:font/woff2;base64,FONTDATA)}
*{box-sizing:border-box}body{margin:0;color:#112c47;font-family:Inter;background:radial-gradient(ellipse at 98% 0,#cde7ec,transparent 65%),#f0f6fa}
header{display:flex;align-items:center;gap:17px;background:#0b243f;color:white;padding:21px 46px;font-size:23px;font-weight:600}
header small{margin-left:auto;letter-spacing:.12em;color:#a9e1e2;font-size:14px}
svg{stroke:#ff984e;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
main{display:grid;grid-template-columns:60% 40%;padding:42px 46px 0;align-items:center}
aside{background:white;border-radius:24px;padding:19px 25px;box-shadow:0 10px 30px #123a5510}
section{padding-right:34px}h1{font-size:40px;line-height:1.09;letter-spacing:-.045em;margin:17px 0}
p{font-size:23px;line-height:1.34;margin:0;color:#355576}b{color:#ad4100;font-size:15px;letter-spacing:.15em}
article{display:flex;align-items:center;gap:14px;padding:9px 12px;font-size:17px;color:#456077;border-radius:10px}
i{font-style:normal;display:grid;place-content:center;background:#e8eff6;border-radius:50%;height:28px;width:28px;font-size:14px}
.current{background:#0e3d58;color:white;font-weight:650}.current i{background:#ffac6c;color:#10263d}
.done i{color:#006668;background:#d3f3ec}footer{position:fixed;bottom:0;height:8px;background:#e46516}
</style>""".replace('FONTDATA',base64.b64encode(Path('public/media/inter.woff2').read_bytes()).decode())
icons=Path('dist/icons.svg').read_text().replace('<svg ','<svg style="display:none" ',1)
def encode(folder,i):
 out=Path('public/media')/f'overview-{i}.mp4'
 subprocess.run(['ffmpeg','-v','error','-y','-framerate','1/6','-i',f'{folder}/{i}-%d.png','-vf','fps=2,format=yuv420p','-t','72','-c:v','libx264','-threads','2','-crf','23','-preset','veryfast','-movflags','+faststart',str(out)],check=True)
 assert float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(out)]))==72
 print(out,out.stat().st_size,flush=True)
with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw, ThreadPoolExecutor(2) as pool:
 b=pw.chromium.launch(executable_path=os.getenv("BROWSER"),args=["--no-sandbox"])
 p=b.new_page(viewport=dict(width=960,height=540))
 jobs=[]
 for i,(name,icon,chapters) in enumerate(items):
  for j,(a,c) in enumerate(chapters):
   steps=''.join(f'<article class="{"current" if k==j else "done" if k<j else ""}"><i>{k+1}</i>{label}</article>' for k,label in enumerate(['Purpose','Starting point','Review','Next action','Measure','Verify']))
   for n in range(2):
    detail=html.escape(c.split('|')[0])
    p.set_content(f'{skin}{icons}<header><svg width="34" height="34"><use href="#{icon}"/></svg>{name}<small>RXLOGIX &nbsp; / &nbsp; EXAMPLE WORKFLOW</small></header><main><section><b>CHAPTER 0{j+1} &nbsp; / &nbsp; 06</b><h1>{html.escape(a.split("|")[0])}</h1><p style="visibility:{"visible" if n else "hidden"}">{detail}</p></section><aside>{steps}</aside></main><footer style="width:{(j*2+n+1)*100/12}%"></footer>')
    p.evaluate('document.fonts.ready')
    assert p.locator('main').bounding_box()['height']<=385,(i,j)
    p.screenshot(path=f'{folder}/{i}-{2*j+n}.png')
  jobs.append(pool.submit(encode,folder,i))
 for job in jobs:job.result()
