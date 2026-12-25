import base64
import pathlib
import re


def inline_assets(source):
    """Embed the module-relative images for standalone and classic scripts."""
    def replace(match):
        path = pathlib.Path(__file__).resolve().parents[1] / 'assets' / match[1]
        mime = 'image/jpeg' if path.suffix == '.jpg' else 'image/png'
        data = base64.b64encode(path.read_bytes()).decode('ascii')
        return f"'data:{mime};base64,{data}'"

    return re.sub(r"new URL\('\.\./assets/([\w.-]+)', import\.meta\.url\)\.href", replace, source)
