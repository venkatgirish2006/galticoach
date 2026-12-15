"""Run the workbook and stream selected official GATE PDFs on this computer."""
import argparse
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
import subprocess
import tempfile
import threading
import webbrowser
from urllib.parse import urlsplit, parse_qs

ROOT = Path(__file__).resolve().parent
PAPERS = json.loads((ROOT / 'server/exam-files.json').read_text())
LOCKS = {key: threading.Lock() for key in PAPERS}

class StudyServer(ThreadingHTTPServer):
    # Many independent browser modules arrive together on the first page load.
    request_queue_size = 128


class Workbook(SimpleHTTPRequestHandler):
    def __init__(self, *args, cache, **kwargs):
        self.cache = cache
        super().__init__(*args, directory=str(ROOT / 'dist'), **kwargs)

    def do_GET(self):
        self.dispatch(False)

    def do_HEAD(self):
        self.dispatch(True)

    def dispatch(self, head):
        url = urlsplit(self.path)
        if url.path == '/api/paper-service':
            body = b'{"available":true}'
            self.send_response(200)
            self.send_header('Content-Type','application/json')
            self.send_header('Content-Length',str(len(body)))
            self.end_headers()
            if not head: self.wfile.write(body)
            return
        if url.path.startswith('/exam-file/'):
            if url.path not in PAPERS:
                self.send_error(404)
                return
            self.serve_pdf(url,head)
            return
        (super().do_HEAD if head else super().do_GET)()

    def serve_pdf(self,url,head):
        name = 'GATE-'+'-'.join(url.path.split('/')[2:])+'.pdf'
        saved = (ROOT / 'papers').joinpath(*url.path.split('/')[2:]).with_suffix('.pdf')
        local = saved if saved.is_file() else self.cache/name
        with LOCKS[url.path]:
            if not local.exists():
                temp = local.with_suffix('.part')
                proc = subprocess.run(['curl','-fsSL','--proto','=https','--max-time','90','--retry','1','--max-filesize','80000000','-o',str(temp),PAPERS[url.path]],capture_output=True)
                if proc.returncode == 0:
                    with temp.open('rb') as f: valid = f.read(5) == b'%PDF-'
                    if valid: temp.replace(local)
                if not local.exists():
                    temp.unlink(missing_ok=True)
                    self.send_error(502,'Official PDF unavailable. Use the original IIT link.')
                    return
        size = local.stat().st_size
        start, end, status = 0, size-1, 200
        segment = self.headers.get('Range')
        if segment:
            m = re.fullmatch(r'bytes=(\d*)-(\d*)',segment)
            if m and (m[1] or m[2]):
                start,end = (int(m[1]),min(int(m[2]) if m[2] else size-1,size-1)) if m[1] else (max(0,size-int(m[2])),size-1)
                status = 206
            if not m or start>end or start>=size:
                self.send_response(416); self.send_header('Content-Range',f'bytes */{size}'); self.end_headers(); return
        self.send_response(status)
        self.send_header('Content-Type','application/pdf')
        self.send_header('Content-Length',str(end-start+1))
        self.send_header('Accept-Ranges','bytes')
        self.send_header('Cache-Control','private, max-age=86400')
        disposition = 'attachment' if parse_qs(url.query).get('download') == ['1'] else 'inline'
        self.send_header('Content-Disposition',f'{disposition}; filename="{name}"')
        if status==206: self.send_header('Content-Range',f'bytes {start}-{end}/{size}')
        self.end_headers()
        if head: return
        with local.open('rb') as stream:
            stream.seek(start)
            remaining = end-start+1
            try:
                while remaining:
                    chunk = stream.read(min(65536,remaining))
                    if not chunk: break
                    self.wfile.write(chunk)
                    remaining -= len(chunk)
            except (BrokenPipeError, ConnectionResetError):
                pass

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--port',type=int,default=8000)
    parser.add_argument('--open', action='store_true', help='Open the workbook in your default browser.')
    args=parser.parse_args()
    with tempfile.TemporaryDirectory(prefix='galticoach-papers-') as temp:
        handler=functools.partial(Workbook,cache=Path(temp))
        with StudyServer(('127.0.0.1',args.port),handler) as server:
            print(f'GaltiCoach at http://127.0.0.1:{server.server_port}',flush=True)
            if args.open: webbrowser.open(f'http://127.0.0.1:{server.server_port}')
            try: server.serve_forever()
            except KeyboardInterrupt: pass
