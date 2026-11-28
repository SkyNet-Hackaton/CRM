#!/usr/bin/env python3
"""Loopback-only static CRM + restricted same-origin Core API proxy."""
import argparse
import json
import re
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent
CORE = 'http://127.0.0.1:8000'
PATTERN = re.compile(r'/v1/crm/requests(?:/[0-9a-fA-F-]{36})?(?:/(status|callback|employee-turns))?')

class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kw): super().__init__(*args,directory=str(ROOT),**kw)
    def error_json(self,code,msg):
        data=json.dumps({'detail':msg},ensure_ascii=False).encode()
        self.send_response(code);self.send_header('Content-Type','application/json; charset=utf-8');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data)
    def proxy(self):
        parsed=urlsplit(self.path); path=parsed.path
        if self.headers.get('Host') not in (f'127.0.0.1:{self.server.server_port}',f'localhost:{self.server.server_port}'): return self.error_json(403,'Invalid host')
        uid=r'[0-9a-fA-F-]{36}'
        allowed=(self.command=='GET' and (path in ('/v1/crm/requests','/v1/crm/stats','/v1/rules') or re.fullmatch(r'/v1/crm/requests/'+uid,path))) or (self.command=='PATCH' and re.fullmatch(r'/v1/crm/requests/'+uid+r'/status',path)) or (self.command=='POST' and (path=='/v1/rules' or re.fullmatch(r'/v1/crm/requests/'+uid+r'/(callback|employee-turns|reviews)',path) or re.fullmatch(r'/v1/rules/'+uid+r'/(activate|retire)',path)))
        if not allowed: return self.error_json(404,'Unsupported API path')
        if parsed.query and not re.fullmatch(r'/v1/rules/'+uid+r'/(activate|retire)',path): return self.error_json(400,'Unsupported query')
        target=path+('?' + parsed.query if parsed.query else '')
        data=None;headers={}
        if self.command!='GET':
            origin=self.headers.get('Origin')
            if origin and origin!=f'http://127.0.0.1:{self.server.server_port}' and origin!=f'http://localhost:{self.server.server_port}': return self.error_json(403,'Invalid origin')
            if self.headers.get_content_type()!='application/json':return self.error_json(415,'JSON required')
            try: size=int(self.headers.get('Content-Length','0'))
            except ValueError:return self.error_json(400,'Invalid Content-Length')
            if not 0<size<=65536:return self.error_json(413,'Invalid request size')
            data=self.rfile.read(size);headers={'Content-Type':'application/json'}
        try:
            with urlopen(Request(CORE+target,data=data,headers=headers,method=self.command),timeout=7) as res: code,body=res.status,res.read()
        except HTTPError as e:code,body=e.code,e.read()
        except (URLError,TimeoutError,OSError):return self.error_json(502,'Core API unavailable')
        self.send_response(code);self.send_header('Content-Type','application/json; charset=utf-8');self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(body)));self.end_headers();self.wfile.write(body)
    def allowed_static(self):
        path=urlsplit(self.path).path
        resolved=Path(self.translate_path(path)).resolve()
        if not resolved.is_relative_to(ROOT):return False
        rel=resolved.relative_to(ROOT)
        return path=='/' or (len(rel.parts)==1 and rel.name in ('index.html','manager.html','contact.png')) or (len(rel.parts)>1 and rel.parts[0] in ('assets','css','fonts','js') and resolved.is_file())
    def do_GET(self):
        if self.path.startswith('/v1/'):return self.proxy()
        if not self.allowed_static():return self.send_error(404)
        super().do_GET()
    def do_HEAD(self):
        if not self.allowed_static():return self.send_error(404)
        super().do_HEAD()
    def do_PATCH(self):return self.proxy()
    def do_POST(self):return self.proxy()
    def list_directory(self,path):return self.send_error(404)

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,default=8080);args=parser.parse_args()
    print(f'CRM: http://127.0.0.1:{args.port}/ · Core: {CORE}',flush=True)
    ThreadingHTTPServer(('127.0.0.1',args.port),Handler).serve_forever()
