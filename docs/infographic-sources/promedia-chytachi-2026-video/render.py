import sys,subprocess
from playwright.sync_api import sync_playwright
f=sys.argv[1];W,H={'v':(1080,1920),'p':(1080,1350),'h':(1920,1080)}[f]
x=subprocess.Popen(f'ffmpeg -v error -y -f image2pipe -framerate 30 -c:v mjpeg -i - -i m.wav -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -color_range tv -vf scale=out_range=tv -c:a aac -b:a 192k -shortest -movflags +faststart tmp-{f}.mp4'.split(),stdin=subprocess.PIPE)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome');g=b.new_page(viewport={'width':W,'height':H});g.goto(f'file:///home/claude/work/film/film.html?f={f}');g.wait_for_function('window.READY')
    for i in range(510):g.evaluate(f'seek({i/30})');x.stdin.write(g.screenshot(type='jpeg',quality=92))
x.stdin.close();assert x.wait()==0
import os;os.rename(f'tmp-{f}.mp4',f'out-{f}.mp4')
