"""Provision the read-only status capability carried inside the encrypted site snapshot."""
import hashlib
import os
from pathlib import Path
import shlex
import subprocess
import tempfile
from urllib.parse import urlsplit


def install_verifier(path, verifier):
    import fcntl
    if not verifier.startswith('$6$') or len(verifier.splitlines()) != 1:
        raise ValueError('实盘读取凭据格式错误')
    with path.with_suffix('.lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        current = path.read_text()
        prefix = 'site-reader:'
        lines = [line for line in current.splitlines() if not line.startswith(prefix)]
        updated = '\n'.join([*lines, prefix + verifier]) + '\n'
        if updated == current:
            return
        stat = path.stat()
        with tempfile.NamedTemporaryFile(dir=path.parent, mode='w', delete=False) as out:
            try:
                out.write(updated)
                out.flush()
                os.fchown(out.fileno(), stat.st_uid, stat.st_gid)
                os.fchmod(out.fileno(), stat.st_mode & 0o777)
                os.replace(out.name, path)
            finally:
                if os.path.exists(out.name):
                    os.unlink(out.name)


def attach_status_access(snapshot, config, passphrase):
    if not config.get('share_live_status'):
        return
    url = urlsplit(config['url'])
    if url.scheme != 'https' or not url.hostname:
        raise ValueError('实盘页需要配置 HTTPS 站点')
    scope = ('niuniu:trade-status:read:v1:' + url.netloc.lower()).encode()
    capability = hashlib.pbkdf2_hmac('sha256', passphrase.encode(), scope, 300000).hex()
    salt = hashlib.sha256(scope).hexdigest()[:16]
    verifier = subprocess.run(['openssl', 'passwd', '-6', '-salt', salt, '-stdin'],
                              input=capability.encode()+b'\n', capture_output=True, check=True).stdout.strip()
    # Send only the verifier through SSH stdin. The server stores it outside the site root.
    import inspect
    script = ('import fcntl, os, sys, tempfile\nfrom pathlib import Path\n'
              + inspect.getsource(install_verifier)
              + "\ninstall_verifier(Path('/etc/niuniu-status-users'),sys.stdin.read().strip())")
    result = subprocess.run(['ssh', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10',
                             config['host'], 'python3 -c '+shlex.quote(script)],
                            input=verifier, capture_output=True, timeout=45)
    if result.returncode:
        raise RuntimeError('站点只读权限同步失败')
    snapshot['live_status_access'] = capability
