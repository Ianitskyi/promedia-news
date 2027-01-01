import numpy as np,wave
R=48000;D=17.0;N=int(R*D);a=np.zeros((N,2));rng=np.random.default_rng(7)
f=lambda m:440*2**((m-69)/12)
def put(x,t,g,p=0.):
    i=int(t*R);x=x[:max(0,N-i)];a[i:i+len(x),0]+=x*g*(1-p*.5);a[i:i+len(x),1]+=x*g*(1+p*.5)
def pad(ms,t,d,g):
    n=int((d+1.2)*R);tt=np.arange(n)/R;env=np.clip(tt/.5,0,1)*np.clip((d+1.2-tt)/1.2,0,1)
    for j,m in enumerate(ms):
        for k,dt in enumerate((-.06,.05)):
            w=sum(np.sin(2*np.pi*f(m+dt)*h*tt+j)/h**1.9 for h in(1,2,3,4));put(w*env,t,g,(-1)**(j+k)*.5)
def mal(m,t,g,p=0):
    tt=np.arange(int(.9*R))/R;put((np.sin(2*np.pi*f(m)*tt)*np.exp(-tt*6)+.25*np.sin(2*np.pi*f(m)*3.93*tt)*np.exp(-tt*22))*np.clip(tt*400,0,1),t,g,p)
def bell(m,t,g):
    tt=np.arange(int(2.6*R))/R;put((np.sin(2*np.pi*f(m)*tt)+.4*np.sin(2*np.pi*f(m)*2.76*tt)*np.exp(-tt*3))*np.exp(-tt*1.8),t,g)
def kick(t,g):
    tt=np.arange(int(.35*R))/R;put(np.sin(2*np.pi*(48*tt+9*(1-np.exp(-tt*28))/1))*np.exp(-tt*11),t,g)
def hat(t,g):
    tt=np.arange(int(.06*R))/R;n=rng.standard_normal(len(tt));put(np.diff(n,prepend=0)*np.exp(-tt*75),t,g,.3)
def bass(m,t,d,g):
    tt=np.arange(int(d*R))/R;put((np.sin(2*np.pi*f(m)*tt)+.3*np.sin(4*np.pi*f(m)*tt))*np.clip(tt*60,0,1)*np.clip((d-tt)*12,0,1)*np.exp(-tt*.7),t,g)
B=1.75/2;st=2.4-.45
pad([52,59,64,68],0,1.8,.022)
pr=[([52,59,64,68],40),([57,61,64,69],45),([54,61,64,69],42),([59,63,66,71],47),([52,59,64,68],40)]
pr+= [([57,61,64,69],45)]
for k,(c,b) in enumerate(pr):
    t=st+k*2*B
    pad(c,t,2*B,.02+.002*k);bass(b,t,2*B,.11)
    for j in range(8):
        if j in(0,2,3,4,6):mal(c[[0,2,3,1,2,3,1,2][j]]+12,t+j*B/4,.075+.008*k,(-1)**j*.5)
        hat(t+j*B/4,.008+(.006 if j%2 else 0))
    kick(t,.3);kick(t+B,.24)
e=12.6
pad([52,59,64,68,71],e,3.2,.032);bass(40,e,3.,.15);kick(e,.34)
for j,m in enumerate((76,80,83,88)):bell(m,e+.0+j*.13,.045)
d=int(.19*R)
for g in(.28,.16,.09):
    w=np.zeros_like(a);w[d:]=a[:-d,::-1]*g;a+=w;d=int(d*1.37)
a*=np.clip((D-np.arange(N)/R)/1.0,0,1)[:,None];a=np.tanh(a/np.abs(a).max()*1.15)*.8
with wave.open('m.wav','wb') as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(R);w.writeframes((a*32767).astype('<i2').tobytes())
