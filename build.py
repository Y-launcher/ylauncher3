#!/usr/bin/env python3
"""Собирает dist/index.html одним файлом: python3 build.py"""
import re,os,sys
d=os.path.dirname(os.path.abspath(__file__))
r=lambda p:open(os.path.join(d,p),encoding='utf-8').read()
h=r('index.html')
h=h.replace("script-src 'self'","script-src 'unsafe-inline'")
h=re.sub(r'<link rel="stylesheet" href="css/styles.css">\n','<style>\n'+r('css/styles.css').replace('\\','\\\\')+'</style>\n',h)
js=''.join(r(m.group(1)) for m in re.finditer(r'<script src="(js/[^"]+)"></script>\n',h))
h=re.sub(r'(<script src="js/[^"]+"></script>\n)+','<script>\n'+js.replace('\\','\\\\')+'</script>\n',h)
os.makedirs(os.path.join(d,'dist'),exist_ok=True)
open(os.path.join(d,'dist','index.html'),'w',encoding='utf-8').write(h)
print('dist/index.html',len(h.encode()),'байт')
