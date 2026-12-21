"""After Hours, an original short cue for the ribbon animation, 48 kHz stereo."""
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io.wavfile import write
sr=48000
N=int(4.82*sr)
rng=np.random.default_rng(2112)
dry=np.zeros((N,2))
aux=np.zeros_like(dry)
def tline(d): return np.arange(round(d*sr))/sr
def env(t,x,y): return np.interp(t,x,y)
def osc(f): return np.sin(np.cumsum(f)*(2*np.pi/sr))
def pitch(m):return 440*2**((m-69)/12)
def play(time,sig,vol,pan=0.,send=.1):
    i=round(time*sr);n=min(len(sig),N-i)
    pan=np.array(pan)
    a=(pan+1)*np.pi/4
    sig=np.column_stack([sig*np.cos(a),sig*np.sin(a)])[:n]*vol
    dry[i:i+n]+=sig
    aux[i:i+n]+=sig*send
def dust(t,lo,hi):
    return sosfilt(butter(2,[lo,hi],btype="bandpass",fs=sr,output='sos'),rng.normal(size=len(t)))
def mallet(time,m,vol,dur=.51,pan=0,soft=1):
    t=tline(dur);f=pitch(m)
    w=2*np.pi*f*t; attack=1-np.exp(-1150*t)
    amp=attack*np.exp(-t*6.6/dur)
    sig=np.sin(w+.65*soft*np.exp(-38*t)*np.sin(2*w))+.28*np.sin(w*2.003)*np.exp(-18*t)+.095*soft*np.sin(5.09*w)*np.exp(-31*t)
    sig+=dust(t,710,5100)*np.exp(-120*t)*.18
    play(time,sig*amp,vol,pan,.34)
def pad(time,m,vol,dur,attack,pan):
    t=tline(dur);w=2*np.pi*pitch(m)*t
    amp=np.minimum(1,t/attack)**1.4*(1-np.maximum(0,(t-attack)/(dur-attack)))**2.3
    sig=np.sin(w+.33*np.sin(2.003*w))*.6+.35*np.sin(w*.998+.7)+.28*np.sin(w*1.004+2.1)
    play(time,sig*amp,vol,pan,.32)
def knock(time,lo,vol,pan=0):
    t=tline(.42)
    sig=osc(lo+lo*2.25*np.exp(-36*t))*(1-np.exp(-1460*t))*np.exp(-t*16.4)
    sig+=dust(t,230,3600)*.19*np.exp(-140*t)
    play(time,sig,vol,pan,.11)
def wind(a,peak,b,lo,hi,vol,pan0,pan1,rise=True):
    t=tline(b-a)
    u=(peak-a)/(b-a)
    p=t/(b-a)
    amp=np.where(p<u,(p/u)**1.55,((1-p)/(1-u))**2.8)
    w=(p if rise else 1-p)**1.6
    sig=dust(t,lo,hi)*w*.39+dust(t,lo*.62,hi*.28)*(1-w)
    sig+=.038*osc((lo+40)*(1+w*2.6))+.019*osc((lo+85)*(1+w*2.6))
    play(a,sig*amp,vol,np.linspace(pan0,pan1,len(t)),.15)
def snap(time,vol,pan):
    for d,p in [(0,1),(.021,.55)]:
        t=tline(.08)
        s=osc(845*p+295*np.exp(-158*t))*np.exp(-t*110)
        s+=dust(t,1600,7050)*np.exp(-t*217)*1.6
        play(time+d,s,vol*p,pan,.17)
# The ribbons sweep in from opposite sides.
mallet(.009,73,.12,.58,-.22)
mallet(.079,80,.086,.6,.23)
wind(0,.354,.53,310,6200,.64,-.95,.18)
wind(.05,.395,.635,165,3190,.95,.95,-.2)
# Collision and a six-note orbit in D major ninth.
knock(.385,73.416,.66)
for k,m in enumerate([38,50,57,61,64,66]):
    pad(.385+.012*k,m,.34 if k==0 else .135,1.17,.052,-.42+.16*k)
for k,m in enumerate([69,73,76,78,81,85]):
    mallet(.416+k*.096,m,.204-.014*k,.78,np.sin(k*1.34-.6)*.64)
    mallet(.707+k*.096,m,.044,.49,-np.sin(k*1.34-.6)*.45)
wind(.51,.83,1.2,470,4400,.28,.72,-.78,False)
wind(.915,1.41,1.65,195,4500,.67,-.83,.32)
# Desk lands, keyboard, cup, wink and pointer.
knock(1.442,82.407,.58)
for k,m in enumerate([40,47,54,57,59,64,68]):
    pad(1.43+.009*k,m,.25 if k==0 else .096,1.31,.084,.5-.16*k)
mallet(1.475,64,.21,.74)
knock(1.602,222,.21,.44)
mallet(1.691,71,.155,.47,.45)
knock(1.796,320,.14,-.38)
mallet(1.811,76,.17,.58,-.39)
snap(1.89,.10,-.2);snap(1.956,.073,.12)
mallet(2.10,80,.17,.38,.18);mallet(2.171,83,.104,.41,.13)
snap(2.337,.34,.08)
knock(2.347,245,.32,.09)
# Elastic rush through the screen resolves into an A add9 chord.
wind(2.31,2.876,3.39,110,3400,1,-.18,.26)
wind(2.43,2.962,3.55,410,9000,.59,.73,-.54)
for i,m in enumerate([57,64,69,73,76,83]):
    tt=tline(.52)
    sig=np.sin(2*np.pi*pitch(m)*tt)*np.minimum(1,tt/.43)**3.1*np.clip((.52-tt)/.095,0,1)
    play(2.475,sig,.056,(-1)**i*.46,.15)
knock(2.965,55,.46)
for k,m in enumerate([45,52,57,61,64,71,76]):
    pad(2.97+.008*k,m,.256 if k==0 else .128,1.57,.054,.35-.11*k)
for i,m in enumerate([69,76,83,85]):
    mallet(2.956+.047*i,m,.21-.035*i,1.14,-.36+.24*i,.48)
for ch in range(2):
    t=tline(1.2)
    ir=dust(t,150,6900)*np.exp(-t*6.9)*np.minimum(t/.023,1)
    ir/=np.sqrt(np.sum(ir**2))
    wet=fftconvolve(aux[:,ch],ir,mode='full')[:N]
    dry[:,ch]+=wet*.67
out=sosfilt(butter(2,38,btype='high',fs=sr,output='sos'),dry,axis=0)
out=np.tanh(out*1.55)
out*=.83/np.max(abs(out))
out*=np.minimum(1,np.flip(np.arange(N))/(sr*.35))[:,None]
print('peak and rms',np.max(abs(out)),np.sqrt(np.mean(out**2)))
write('stinger.wav',sr,np.int16(32766*out))
